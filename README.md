# Sandhu Farm · Expense Management (MERN)

Farm expense management with custom **categories**, daily expenses using quantity × rate,
**supplier balances**, and **worker payroll** (salary, advance, and bonus).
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

The first time it asks you to **create your farm account** (owner name, farm name, email, password and a lock PIN).
A new farm starts empty; create categories before adding expenses.
On an existing install, **Create account** makes a separate farm workspace; each workspace has isolated users, settings and records.
Email addresses are unique across this deployment.

With no MongoDB address in `server/.env`, a local MongoDB starts by itself and keeps its files in `server/.data`.
To use MongoDB Atlas instead, fill `MONGODB_URI` (or the USER / PASSWORD / HOST pieces) in `server/.env`.

## Screens

| Screen | What it does |
| --- | --- |
| Dashboard | Daily and monthly totals, outstanding balances, payroll, interactive Day/Month/Year spending chart, category-spend donut, and quick expense entry |
| Categories | Category cards with custom icons, colors, units, and budgets |
| Category details | Lifetime, monthly, yearly, and date-range totals; average rate and interval; suppliers; interactive Day/Month/Year spending chart; full entry history and CSV export |
| Expenses | Daily entries with month, category, payment, and search filters; CSV export |
| Payables | Outstanding balances by supplier; payments apply to the oldest entries first |
| Workers & payroll | Monthly salaries, advances, bonuses, and payment status |
| Settings | Profile, farm details, users and roles, lock PIN, auto-lock, offline sync, archived categories, backups and data reset |

## Backups and reset

The farm owner can download a full JSON backup or an export for a selected day or month in Settings › Offline & Data.
Full backups include categories, entries, workers, month-closes and farm details, but never sign-in accounts. Keep the
downloaded file somewhere safe; backups are downloaded on demand and are not stored automatically by the app.
Restore accepts a full backup from the same farm and replaces its business records and farm details while preserving
all sign-in accounts. Reset permanently removes categories, entries, workers, payroll records and month-closes while
preserving the farm profile and sign-in accounts. Sync or discard offline entries on every device before restoring or resetting.

## Sign-in, lock screen and offline

- **Sign-in:** use the farm account's email and password after signing out or when the 10-hour session expires
  (`JWT_EXPIRES=10h` in `server/.env`). The farm owner can set or reset a person's password in Settings › People.
- **Lock screen:** after password sign-in the app can lock with a 4-digit PIN. The PIN only unlocks an active session; it cannot sign in after logout. It locks itself after 5 minutes of no use
  (1 / 5 / 15 / 30 / never, in Settings), or from the account menu with *Lock now*. Five wrong PINs end the session.
- **Offline:** every screen keeps a copy of what it last showed. Entries, payments, salaries, categories, and workers added
  without internet are saved on the phone (orange "Saved on this phone" card, pill at the bottom) and sent to the server
  by themselves when the internet is back. Each one carries an Idempotency-Key, so nothing is ever written twice.
  A still-active signed-in session and its lock PIN can continue working offline; signing in after logout needs internet.
- **Install on a phone:** open the app in Chrome and choose *Add to Home screen*. Opening the app itself without internet
  needs the built app served over **HTTPS** (e.g. a Vercel deploy with MongoDB Atlas) or on `localhost`;
  a phone opening the computer's `http://192.168.x.x:5050` gets everything except opening the app with no connection.
- **Mobile first:** bottom tab bar with a quick-add button, card lists instead of tables, 16px fields (no iOS zoom),
  safe-area spacing for notched phones.

## Tests

```
cd server && npm test
```
