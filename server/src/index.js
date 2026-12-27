import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { disconnectDb } from "./db.js";

const server = createApp().listen(env.port, () => console.log(`Sandhu Farm API on http://localhost:${env.port}/api (${env.nodeEnv})`));

// close the local database cleanly so its files are never left half written
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => server.close(() => disconnectDb().finally(() => process.exit(0))));
}
