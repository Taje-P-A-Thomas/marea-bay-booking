import 'server-only'
import type { PoolClient } from 'pg'
import { once, tx } from './pg'
import { rooms, tours } from './catalog'
import { addDays, todayAtHotel, toDate } from './dates'

// Every table is created on first use with idempotent statements, inside one transaction that holds
// an advisory lock, so two cold starts can't race each other. Nothing here drops or rewrites data.
const SCHEMA = `
  create table if not exists bookings (
    id serial primary key,
    ref text not null unique,
    kind text not null check (kind in ('room','tour')),
    item text not null,
    check_in date, check_out date,
    tour_date date, tour_time text,
    guests int not null check (guests between 1 and 12),
    name text not null,
    email text not null,
    lang text not null default 'en',
    total int not null default 0,
    status text not null default 'confirmed' check (status in ('confirmed','cancelled')),
    demo boolean not null default false,
    created_at timestamptz not null default now()
  );
  create index if not exists bookings_room_idx on bookings (item, check_in, check_out) where kind = 'room' and status = 'confirmed';
  create index if not exists bookings_tour_idx on bookings (item, tour_date, tour_time) where kind = 'tour' and status = 'confirmed';
  -- Optional PayPal (sandbox) payment. Older rows keep the defaults: pay at the hotel.
  alter table bookings add column if not exists paid boolean not null default false;
  alter table bookings add column if not exists paypal_order_id text;
  create unique index if not exists bookings_paypal_idx on bookings (paypal_order_id) where paypal_order_id is not null;
  -- 'verified' once PayPal confirmed the payment on the server; 'unverified' means a PayPal
  -- order id was given but not confirmed yet, so the booking is not counted as paid.
  alter table bookings add column if not exists payment_status text;

  -- Guest and owner accounts. Passwords are scrypt hashes with a per-user salt; sessions keep only
  -- the SHA-256 of the token the browser holds.
  create table if not exists users (
    id serial primary key,
    email text not null unique,
    name text not null,
    password_hash text not null,
    role text not null default 'guest' check (role in ('guest','owner')),
    demo boolean not null default false,
    created_at timestamptz not null default now()
  );
  create table if not exists sessions (
    token_hash text primary key,
    user_id int not null references users(id) on delete cascade,
    expires_at timestamptz not null,
    created_at timestamptz not null default now()
  );
  create index if not exists sessions_user_idx on sessions (user_id);
  create table if not exists auth_attempts (
    id bigserial primary key,
    bucket text not null,
    ip_hash text not null,
    at timestamptz not null default now()
  );
  create index if not exists auth_attempts_idx on auth_attempts (bucket, ip_hash, at);

  -- Which account a booking belongs to (bookings made signed out have none until a guest adds
  -- them with the reference and email), and who changed it last.
  alter table bookings add column if not exists user_id int references users(id) on delete set null;
  alter table bookings add column if not exists updated_at timestamptz;
  alter table bookings add column if not exists cancelled_by text;
  create index if not exists bookings_user_idx on bookings (user_id) where user_id is not null;
  create index if not exists bookings_created_idx on bookings (created_at desc) where not demo;

  -- Rooms the owner takes out of sale (repairs, a private event): they count as booked.
  create table if not exists room_blocks (
    id serial primary key,
    item text not null,
    start_date date not null,
    end_date date not null,
    units int not null check (units >= 1),
    reason text not null default '',
    demo boolean not null default false,
    created_by int references users(id) on delete set null,
    created_at timestamptz not null default now(),
    check (end_date > start_date)
  );
  create index if not exists room_blocks_idx on room_blocks (item, start_date, end_date);
`

// Small deterministic random generator for demo occupancy.
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

async function seedDemo(c: PoolClient, from: string, to: string) {
  const rand = rng(toDate(from).getTime() / 86400000)
  const values: unknown[] = []
  const rows: string[] = []
  const push = (r: unknown[]) => {
    const base = values.length
    rows.push(`(${r.map((_, i) => `$${base + i + 1}`).join(',')})`)
    values.push(...r)
  }
  for (const room of rooms) {
    // Fill each unit with back-to-back stays and gaps, leaving roughly 35–55% free.
    for (let u = 0; u < room.units; u++) {
      let d = from
      while (d < to) {
        const gap = Math.floor(rand() * 4)
        d = addDays(d, gap)
        const len = 1 + Math.floor(rand() * 4)
        const out = addDays(d, len)
        if (d >= to) break
        if (rand() < 0.62)
          push([
            'DEMO-' + Math.floor(rand() * 1e9).toString(36),
            'room',
            room.slug,
            d,
            out,
            null,
            null,
            Math.min(room.guests, 2),
            'Demo guest',
            'demo@example.com',
            'en',
            0,
            'confirmed',
            true,
          ])
        d = out
      }
    }
  }
  for (const tour of tours) {
    for (let d = from; d < to; d = addDays(d, 1)) {
      if (!tour.days.includes(toDate(d).getUTCDay())) continue
      for (const t of tour.times) {
        const taken = Math.floor(rand() * (tour.seats * 0.9))
        if (taken > 0)
          push([
            'DEMO-' + Math.floor(rand() * 1e9).toString(36),
            'tour',
            tour.slug,
            null,
            null,
            d,
            t,
            taken,
            'Demo group',
            'demo@example.com',
            'en',
            0,
            'confirmed',
            true,
          ])
      }
    }
  }
  // Insert in chunks to stay under the parameter limit.
  const per = 14
  const chunk = 400
  for (let i = 0; i < rows.length; i += chunk) {
    const part = rows.slice(i, i + chunk)
    const vals = values.slice(i * per, (i + part.length) * per)
    const sqlRows = part.map((_, j) => `(${Array.from({ length: per }, (_, k) => `$${j * per + k + 1}`).join(',')})`)
    await c.query(
      `insert into bookings (ref, kind, item, check_in, check_out, tour_date, tour_time, guests, name, email, lang, total, status, demo) values ${sqlRows.join(',')} on conflict (ref) do nothing`,
      vals,
    )
  }
}

// Two sample blocks (a villa deck repair, a suite photo shoot) so the owner's list isn't empty.
async function seedBlocks(c: PoolClient, today: string) {
  const { rows } = await c.query(`select count(*)::int as n from room_blocks where demo and end_date > $1`, [today])
  if (rows[0].n > 0) return
  await c.query(
    `insert into room_blocks (item, start_date, end_date, units, reason, demo) values
       ('two-bedroom-villa', $1, $2, 1, 'Deck repairs (sample)', true),
       ('cliffside-suite', $3, $4, 1, 'Photo shoot (sample)', true)`,
    [addDays(today, 9), addDays(today, 12), addDays(today, 20), addDays(today, 22)],
  )
}

export function ready() {
  return once(() =>
    tx(async (c) => {
      await c.query(`select pg_advisory_xact_lock(hashtext('marea-bay-schema'))`)
      await c.query(SCHEMA)
      // Keep demo occupancy rolling forward so the calendar always looks lived-in.
      const today = todayAtHotel()
      const { rows } = await c.query(
        `select coalesce(max(check_in), $1::date - 1)::text as last from bookings where demo and kind = 'room'`,
        [today],
      )
      const last = (rows[0].last as string).slice(0, 10)
      if (last < addDays(today, 90)) await seedDemo(c, last < today ? today : addDays(last, 1), addDays(today, 180))
      await seedBlocks(c, today)
    }),
  )
}
