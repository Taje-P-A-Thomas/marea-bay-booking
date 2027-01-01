# Marea Bay — multilingual hotel & tour booking (concept)

![CI](https://github.com/Taje-P-A-Thomas/marea-bay-booking/actions/workflows/ci.yml/badge.svg)

**Marea Bay** is a fictional boutique hotel on Jamaica's north-east coast. This is a concept booking site built to show a real booking engine with custom code: live availability, a guarded booking flow and full English, Spanish and French support, prices in five currencies. No real payment is taken: guests pay at the hotel, or, once connected, pay up front through PayPal's test sandbox. Designed and Developed by Tajé Pierre André Thomas.

**Live demo:** https://marea-bay-booking.vercel.app

## Screenshots

From the live web version, December 2026.

| Home                                                                          | Your stay                                                                                |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| ![Home with the search bar and rooms free tonight](docs/screenshots/home.jpg) | ![Your stay: live availability and full prices for the dates](docs/screenshots/stay.jpg) |
| Home with the search bar and rooms free tonight                               | Your stay: live availability and full prices for the dates                               |

| Owner view                                                                                                      | Sign in                                                                          |
| --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| ![Owner view (read-only demo): today's arrivals and departures, guests masked](docs/screenshots/owner-view.jpg) | ![Your account: sign in, demo guest or demo owner](docs/screenshots/sign-in.jpg) |
| Owner view (read-only demo): today's arrivals and departures, guests masked                                     | Your account: sign in, demo guest or demo owner                                  |

## What it shows

- **Live availability from the database.** Room calendars show rooms left and the nightly price for every date; tour pages show seats left per departure. Both refresh every 15 seconds while the page is open.
- **No double booking.** Each booking runs in a PostgreSQL transaction with an advisory lock per room type (or tour departure). Tested with five simultaneous requests for the last villa: exactly one succeeds, the rest get a clear "just sold" message.
- **Real pricing rules.** High season (mid-December to mid-April) +25%, Friday and Saturday nights +15%, 10% taxes, with a night-by-night breakdown.
- **A three-step booking flow** (trip → guest details → review) with animated steps, server-side validation and a booking reference.
- **Optional PayPal (sandbox) checkout.** When a PayPal sandbox client ID is set, the Review step offers "Pay now with PayPal (test sandbox)" beside "Pay at the hotel". The PayPal buttons create and capture the order in the browser for the exact booking total in USD. The server then asks PayPal itself whether that order is completed for exactly the booking total in USD before it saves the booking as paid; an order PayPal doesn't know, or one for another amount or currency, is refused, and one order pays for one booking only. If the server can't ask PayPal (no `PAYPAL_CLIENT_SECRET` set, or PayPal not answering), the booking is still saved, but as "payment not yet verified" rather than paid. Confirmation and My booking show "Paid with PayPal (sandbox)", "PayPal payment not verified yet" or "Pay at the hotel", and cancelling a paid booking explains the refund that would be issued.
- **Manage booking.** Look up a booking by reference and email, and cancel it (free until the day before arrival). No account needed.
- **Guest accounts and "My bookings".** Optional sign-up and sign-in (email and password). Bookings made while signed in join the account; one made signed out can be added with its reference and email. Guests see and cancel only their own bookings: every query is scoped to the signed-in account on the server. The booking form fills in the account's name and email.
- **Hotel owner view** (`/en/owner`, behind sign-in). A front-desk **Today** sheet (arrivals, departures, rooms occupied and guests in house, the day's trips), **Occupancy** per night for 14 nights per room type (booked, blocked, free, %), the **Bookings** list (search by reference, name or email, filter by status and type, 25 a page) with **change** (new dates, departure or party size, re-checked and re-priced on the server; a PayPal-paid booking keeps its price) and **cancel**, **CSV export** (formula-safe), and **Blocked rooms**: take rooms out of sale for repairs or an event, only from rooms that are still free, and they count as taken in every calendar and booking check.
- **One-tap demo accounts.** "Try the demo guest account" opens a shared guest with a stay and a trip already booked (it keeps its 3 newest, and always books under its own sample name and email). "Open the demo owner view" shows the whole owner view read-only, with guests' names and emails masked.
- **Secure sign-in.** Passwords are scrypt hashes with a per-user salt, checked in constant time; sessions are random 32-byte tokens of which only the SHA-256 is stored, 30 days (demo 1 day), sent as `Authorization: Bearer`. Sign-in is limited to 10 tries per network per 10 minutes, sign-up to 5, stored in Postgres with the address hashed. If the database is unreachable, the account pages say so and booking by reference keeps working.
- **English, Spanish and French.** Every page lives under `/en`, `/es` or `/fr`; the first visit picks the first language in the browser's list that the site speaks, the switch remembers the choice and keeps a booking in progress (step, details and any payment) when you switch mid-booking, dates and money are formatted for each language, and counts read correctly in each ("1 room left", "Solo queda 1", "Plus qu’une").
- **Prices in your currency.** Prices are set and paid in US dollars, and a currency picker shows them in US, Jamaican or Canadian dollars, euros or pounds. The first visit guesses from the browser's region (en-JM shows JMD, fr-CA shows CAD), conversions use dated reference rates and are marked "≈", and checkout always says the real US-dollar amount.
- **Your own clock.** Tour departures are in Jamaica time, and the booking panel also shows the time on the visitor's own clock when it differs.
- **Tonight at a glance.** The home page shows how many rooms are free tonight, live, with one tap to book any of them for tonight.
- **Trips with your stay.** The stay results suggest the guided experiences, and each one opens on your arrival date with live seat counts.
- **The whole hotel.** Amenities, an illustrated coast map with nearby places, and a "Good to know" section with check-in times, cancellation and how prices are worked out, all in three languages.
- **Colour with a job.** One warm sunset orange (`#c2410c`, 5.2:1 with white) marks the main action on every page; green means confirmed, amber means "last rooms" or needs a look, red is only for errors and cancelling, and calm teal and sand carry the rest. Buttons that aren't ready yet turn a readable neutral instead of fading.
- **Accessible and fast.** Buttons and small text pass WCAG AA contrast, calendar days and the language switch read properly to screen readers, headings are in order, and sections below the first screen skip rendering until you scroll near them (Lighthouse: 93–95 mobile, 100 accessibility on every page).
- **Illustrated, not stock.** Each room and tour has its own animated SVG seascape, drawn in code.
- **Lived-in demo data.** On first start the app creates its table and fills the coming months with sample bookings (and keeps topping them up), so the calendars look like a working hotel.

## Stack

Next.js 16 (App Router, Proxy for language routing) · React 19 · TypeScript · Tailwind CSS 4 · Motion · PostgreSQL on Neon (node-postgres) · Vercel

## Architecture

```
Visitor ─> /en, /es or /fr pages (server-rendered)
            ├─ client components poll /api/availability/* every 15 s
            ├─ booking flow ─> POST /api/bookings (+ Bearer token when signed in)
            │                    └─ BEGIN; pg_advisory_xact_lock(room type); bookings + blocks per night; INSERT; COMMIT
            ├─ /account ─> /api/auth, /api/me/bookings          (guest: own rows only)
            └─ /owner   ─> /api/owner, /api/owner/{bookings,blocks,export}   (owner role; demo owner read-only)
Next.js route handlers (Vercel Functions) ─> PostgreSQL (Neon) via node-postgres, tables created on first use
```

### Data model

| Table           | What it holds                                                                                                                                                                                |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bookings`      | Every room stay and trip: reference, dates or departure, guests, server-computed total, status, PayPal (sandbox) payment, `user_id` of the account it belongs to, sample rows flagged `demo` |
| `users`         | Guest and owner accounts: email, name, scrypt password hash, role (`guest` or `owner`), `demo` for the two shared demo accounts                                                              |
| `sessions`      | SHA-256 of each session token, its account and expiry                                                                                                                                        |
| `auth_attempts` | Rate-limit log for sign-in, sign-up and adding a booking (hashed network address, kept a day)                                                                                                |
| `room_blocks`   | Rooms out of sale: room type, first night, check-out day, how many, reason                                                                                                                   |

The server code is split by job: `lib/pg.ts` (pool and transactions), `lib/schema.ts` (tables and sample data), `lib/inventory.ts` (what's taken per night), `lib/db.ts` (availability and new bookings), `lib/auth.ts` + `lib/passwords.ts` (accounts), `lib/guestBookings.ts` (My bookings), `lib/owner.ts` and `lib/ownerChanges.ts` (owner view), `lib/http.ts` (shared answers: 401, 403, 429, 503 "offline").

### API

| Route                                          | Who                     | What                                                                     |
| ---------------------------------------------- | ----------------------- | ------------------------------------------------------------------------ |
| `GET /api/availability/{room,stay,tour}`       | anyone                  | Rooms or seats left                                                      |
| `POST /api/bookings`                           | anyone                  | Book a room or trip (joins the account when signed in)                   |
| `POST /api/bookings/lookup`, `/cancel`         | anyone with ref + email | Find or cancel a booking                                                 |
| `GET /api/auth` · `POST /api/auth`             | anyone                  | Who's signed in · `signup`, `signin`, `demo` (guest or owner), `signout` |
| `GET /api/me/bookings` · `POST`                | signed in               | My bookings · add one by ref + email                                     |
| `POST /api/me/bookings/cancel`                 | signed in               | Cancel one of my bookings                                                |
| `GET /api/owner?view=day\|occupancy\|bookings` | owner, demo owner       | Day sheet, occupancy, bookings list                                      |
| `POST /api/owner/bookings`                     | owner                   | `cancel` or `modify` a booking                                           |
| `GET /api/owner/blocks` · `POST` · `DELETE`    | owner (demo reads)      | List, add, remove blocked rooms                                          |
| `GET /api/owner/export`                        | owner, demo owner       | Bookings CSV                                                             |

## Run it

```bash
cp .env.example .env.local   # add a Postgres DATABASE_URL (and OWNER_EMAILS for a real owner account)
npm install
npm run dev                  # http://localhost:3000 → /en
```

Environment variables: `DATABASE_URL` (Postgres; without it the site still renders and the API answers 503 "offline"), `OWNER_EMAILS` (optional, comma-separated: these addresses become the hotel owner when they sign up or sign in), and the optional PayPal sandbox keys below.

## Checks

`npm test` runs the unit tests (pricing, dates, availability, validation, EN/ES/FR text, currencies, time conversion, language redirect, booking API routes, PayPal request building and server-side PayPal verification, password hashing, CSV, the "offline" answers) with an in-memory stand-in for the database, plus server tests against a real PostgreSQL when `TEST_DATABASE_URL` is set (accounts, sessions, rate limits, own-rows-only bookings, the demo accounts, owner roles, blocks, moving and cancelling bookings, the day sheet and masked demo view, CSV). Without `TEST_DATABASE_URL` those are skipped, not failed:

```bash
createdb marea_bay_test
TEST_DATABASE_URL=postgres://postgres:pg@localhost:5432/marea_bay_test npm test
```

`npm run lint`, `npm run format:check` and `npm run typecheck` check the code. GitHub Actions runs all four plus `npm run build` on every push to main and every pull request, with a PostgreSQL 16 service so the server tests run there too.

## PayPal sandbox (optional)

Without `NEXT_PUBLIC_PAYPAL_CLIENT_ID` the site books exactly as before (pay at the hotel) and the Review step shows a small note that card payments use PayPal's test sandbox once it's connected. To switch it on:

1. Sign in at [developer.paypal.com](https://developer.paypal.com) and open **Apps & Credentials**.
2. Make sure the **Sandbox** toggle is selected, then **Create App** (type: Merchant).
3. Copy the app's **Client ID** and **Secret**.
4. In the Vercel project: **Settings → Environment Variables**, add `NEXT_PUBLIC_PAYPAL_CLIENT_ID` with that Client ID, and `PAYPAL_CLIENT_SECRET` with the secret (server only, never shown in the page). The server uses them to confirm each payment with PayPal. Leave `PAYPAL_ENV` unset for the sandbox; set it to `live` only with live credentials.
5. **Redeploy** (the client ID is built into the page, so a new deployment is needed).
6. Test with a **sandbox personal account**: in the PayPal developer dashboard under **Testing Tools → Sandbox Accounts**, use the personal (buyer) account's email and password in the PayPal window. No real money moves.

Notes: payment is created and captured in the browser and then verified on the server (`lib/paypalVerify.ts`) before a booking counts as paid. Bookings saved as "payment not yet verified" have `payment_status = 'unverified'` in the `bookings` table and are logged in the Vercel runtime logs, so the owner can check them in PayPal. Refunds on cancellation are described, not sent.

## Licence

All rights reserved. Copyright (c) 2026 Tajé Pierre André Thomas. The code is published so people can read it; copying, modifying, distributing or using it needs his written permission. See [LICENSE](LICENSE).
