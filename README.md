# Sandhu Farm · Expense Management (MERN)

Farm / dera ka poora hisaab: custom **khaate** (categories), rozana kharcha with quantity × rate,
**udhaar** per party, and **workers & salary** (advance / bonus).
Built the same way as Spice Route POS: `client/` (React 19 + Vite + Tailwind 4), `server/` (Express 5 + MongoDB),
`api/` for a single Vercel deploy.

## Run it on this computer

Double-click **`start-sandhu-farm.bat`**: it builds the app and starts it with the API on **http://localhost:5050**
(the server gives both the app and `/api`).

While changing the code, use two terminals instead:

```
cd server && npm install && npm run dev      # API on http://localhost:5050/api
cd client && npm install && npm run dev      # app on http://localhost:5174 (no offline mode in dev)
```

The first time it asks you to **create your farm account** (owner name, farm name, email, password and a lock PIN);
the usual khaate (Khal & Wanda, Chara, Diesel, Khaad, Beej, Dawai, Bijli, Repair, Salaries, Mutafarrik) are made for you.
On an existing install, **Create account** makes a separate farm workspace; each workspace has isolated users, settings and records.
Email addresses are unique across this deployment.

With no MongoDB address in `server/.env`, a local MongoDB starts by itself and keeps its files in `server/.data`.
To use MongoDB Atlas instead, fill `MONGODB_URI` (or the USER / PASSWORD / HOST pieces) in `server/.env`.

Want example data to look around? After setup: `cd server && npm run seed:demo -- owner@example.com` (only on that owner's empty farm).

## Screens

| Screen | What it does |
| --- | --- |
| Dashboard | Today, this month vs last, udhaar left, salaries, 6-month chart, quick add per khaata |
| Khaate | Every category as a card; **make your own** with icon, colour, unit (bori, litre, kg…) and budget |
| Khaata page | Click a khaata: all-time / month / year / date-range totals, total bori bought, average rate, "bought every N days", parties, 12-month chart and **every entry ever** + CSV |
| Rozana kharcha | All entries day by day; filter by month, khaata, payment, search; CSV export |
| Udhaar | Who is owed how much; pay a party and the oldest entries are cleared first |
| Workers & salary | Workers with monthly salary; give salary, advance (peshgi) or bonus; who is paid / partly / not paid |
| Settings | My profile and picture, farm details, people (owner / manager / viewer), lock PIN and auto-lock time, offline sync, archived khaate |

## Sign-in, lock screen and offline

- **Sign-in:** use the farm account's email and password after signing out or when the 10-hour session expires
  (`JWT_EXPIRES=10h` in `server/.env`). The farm owner can set or reset a person's password in Settings › People.
- **Lock screen:** after password sign-in the app can lock with a 4-digit PIN. The PIN only unlocks an active session; it cannot sign in after logout. It locks itself after 5 minutes of no use
  (1 / 5 / 15 / 30 / never, in Settings), or from the account menu with *Lock now*. Five wrong PINs end the session.
- **Offline:** every screen keeps a copy of what it last showed. Entries, payments, salaries, khaate and workers added
  without internet are saved on the phone (orange "Saved on this phone" card, pill at the bottom) and sent to the server
  by themselves when the internet is back. Each one carries an Idempotency-Key, so nothing is ever written twice.
  A still-active signed-in session and its lock PIN can continue working offline; signing in after logout needs internet.
- **Install on a phone:** open the app in Chrome and choose *Add to Home screen*. Opening the app itself without internet
  needs the built app served over **HTTPS** (e.g. a Vercel deploy with MongoDB Atlas) or on `localhost`;
  a phone opening the computer's `http://192.168.x.x:5050` gets everything except opening the app with no connection.
- **Mobile first:** bottom tab bar with a big **+** for adding kharcha, card lists instead of tables, 16px fields (no iOS zoom),
  safe-area spacing for notched phones.

## Tests

```
cd server && npm test
```
