# Sandhu Farm · server

Express 5 + MongoDB (Mongoose) API for the Sandhu Farm expense system.

```
npm install
npm run dev        # http://localhost:5050/api
npm test
```

With no MongoDB address in `.env`, development starts a local MongoDB whose files live in `server/.data`.
For MongoDB Atlas fill in `MONGODB_URI` (or the user / password / host pieces) in `.env`.

Scripts:

- `npm run admin:create -- "Full Name" email password` creates or resets an owner

The owner-only `GET /api/settings/backup?period=full` endpoint downloads a restore-ready farm backup.
Use `period=day&date=YYYY-MM-DD` or `period=month&month=YYYY-MM` for reference exports.
`POST /api/settings/restore` accepts a full backup from the same farm; `POST /api/settings/reset`
requires `{ "confirm": "RESET FARM DATA" }` and clears business records without removing users or farm settings.

`GET /api/reports/chart?mode=day|month|year&date=YYYY-MM-DD` returns farm-wide spending buckets.
An optional `category=<ObjectId>` filters the same buckets for a category chart.
