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
- `npm run seed:demo -- owner@example.com` adds three months of example entries to that owner's empty farm
