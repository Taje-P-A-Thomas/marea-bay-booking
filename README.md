# Marea Bay — bilingual hotel & tour booking (concept)

**Marea Bay** is a fictional boutique hotel on Jamaica's north-east coast. This is a concept booking site built by **Taje Thomas** to show a real booking engine with custom code: live availability, a guarded booking flow and full English/Spanish support. No payment is taken.

## What it shows

- **Live availability from the database.** Room calendars show rooms left and the nightly price for every date; tour pages show seats left per departure. Both refresh every 15 seconds while the page is open.
- **No double booking.** Each booking runs in a PostgreSQL transaction with an advisory lock per room type (or tour departure). Tested with five simultaneous requests for the last villa: exactly one succeeds, the rest get a clear "just sold" message.
- **Real pricing rules.** High season (mid-December to mid-April) +25%, Friday and Saturday nights +15%, 10% taxes, with a night-by-night breakdown.
- **A three-step booking flow** (trip → guest details → review) with animated steps, server-side validation and a booking reference.
- **Manage booking.** Look up a booking by reference and email, and cancel it (free until the day before arrival).
- **English and Spanish.** Every page lives under `/en` or `/es`; the first visit picks the language from the browser, the switch remembers the choice, and dates and money are formatted for each language.
- **Tonight at a glance.** The home page shows how many rooms are free tonight, live, with one tap to book any of them for tonight.
- **Trips with your stay.** The stay results suggest the guided experiences, and each one opens on your arrival date with live seat counts.
- **The whole hotel.** Amenities, an illustrated coast map with nearby places, and a "Good to know" section with check-in times, cancellation and how prices are worked out, all in both languages.
- **Accessible and fast.** Buttons and small text pass WCAG AA contrast, calendar days and the language switch read properly to screen readers, headings are in order, and sections below the first screen skip rendering until you scroll near them (Lighthouse: 93–95 mobile, 100 accessibility on every page).
- **Illustrated, not stock.** Each room and tour has its own animated SVG seascape, drawn in code.
- **Lived-in demo data.** On first start the app creates its table and fills the coming months with sample bookings (and keeps topping them up), so the calendars look like a working hotel.

## Stack

Next.js 16 (App Router, Proxy for language routing) · React 19 · TypeScript · Tailwind CSS 4 · Motion · PostgreSQL on Neon (node-postgres) · Vercel

## Architecture

```
Visitor ─> /en or /es pages (server-rendered)
            ├─ client components poll /api/availability/* every 15 s
            └─ booking flow ─> POST /api/bookings
                                 └─ BEGIN; pg_advisory_xact_lock(room type); check every night; INSERT; COMMIT
API routes ─> PostgreSQL (Neon): bookings table, partial indexes for live lookups
```

## Run it

```bash
cp .env.example .env.local   # add a Postgres DATABASE_URL
npm install
npm run dev                  # http://localhost:3000 → /en
```
