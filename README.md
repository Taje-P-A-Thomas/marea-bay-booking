# Marea Bay — multilingual hotel & tour booking (concept)

![CI](https://github.com/Taje-P-A-Thomas/marea-bay-booking/actions/workflows/ci.yml/badge.svg)

**Marea Bay** is a fictional boutique hotel on Jamaica's north-east coast. This is a concept booking site built by **Taje Thomas** to show a real booking engine with custom code: live availability, a guarded booking flow and full English, Spanish and French support, prices in five currencies. No real payment is taken: guests pay at the hotel, or, once connected, pay up front through PayPal's test sandbox.

**Live demo:** https://marea-bay-booking.vercel.app

## What it shows

- **Live availability from the database.** Room calendars show rooms left and the nightly price for every date; tour pages show seats left per departure. Both refresh every 15 seconds while the page is open.
- **No double booking.** Each booking runs in a PostgreSQL transaction with an advisory lock per room type (or tour departure). Tested with five simultaneous requests for the last villa: exactly one succeeds, the rest get a clear "just sold" message.
- **Real pricing rules.** High season (mid-December to mid-April) +25%, Friday and Saturday nights +15%, 10% taxes, with a night-by-night breakdown.
- **A three-step booking flow** (trip → guest details → review) with animated steps, server-side validation and a booking reference.
- **Optional PayPal (sandbox) checkout.** When a PayPal sandbox client ID is set, the Review step offers "Pay now with PayPal (test sandbox)" beside "Pay at the hotel". The PayPal buttons create and capture the order in the browser for the exact booking total in USD. The server then asks PayPal itself whether that order is completed for exactly the booking total in USD before it saves the booking as paid; an order PayPal doesn't know, or one for another amount or currency, is refused, and one order pays for one booking only. If the server can't ask PayPal (no `PAYPAL_CLIENT_SECRET` set, or PayPal not answering), the booking is still saved, but as "payment not yet verified" rather than paid. Confirmation and My booking show "Paid with PayPal (sandbox)", "PayPal payment not verified yet" or "Pay at the hotel", and cancelling a paid booking explains the refund that would be issued.
- **Manage booking.** Look up a booking by reference and email, and cancel it (free until the day before arrival).
- **English, Spanish and French.** Every page lives under `/en`, `/es` or `/fr`; the first visit picks the first language in the browser's list that the site speaks, the switch remembers the choice and keeps a booking in progress (step, details and any payment) when you switch mid-booking, dates and money are formatted for each language, and counts read correctly in each ("1 room left", "Solo queda 1", "Plus qu’une").
- **Prices in your currency.** Prices are set and paid in US dollars, and a currency picker shows them in US, Jamaican or Canadian dollars, euros or pounds. The first visit guesses from the browser's region (en-JM shows JMD, fr-CA shows CAD), conversions use dated reference rates and are marked "≈", and checkout always says the real US-dollar amount.
- **Your own clock.** Tour departures are in Jamaica time, and the booking panel also shows the time on the visitor's own clock when it differs.
- **Tonight at a glance.** The home page shows how many rooms are free tonight, live, with one tap to book any of them for tonight.
- **Trips with your stay.** The stay results suggest the guided experiences, and each one opens on your arrival date with live seat counts.
- **The whole hotel.** Amenities, an illustrated coast map with nearby places, and a "Good to know" section with check-in times, cancellation and how prices are worked out, all in three languages.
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

## Checks

`npm test` runs the unit tests (pricing, dates, availability, validation, EN/ES/FR text, currencies, time conversion, language redirect, booking API routes, PayPal request building and server-side PayPal verification) with an in-memory stand-in for the database; `npm run lint`, `npm run format:check` and `npm run typecheck` check the code.
GitHub Actions runs all four plus `npm run build` on every push to main and every pull request.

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
