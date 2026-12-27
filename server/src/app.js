import compression from "compression";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { env } from "./config/env.js";
import { connectDb } from "./db.js";
import { errorHandler, notFound } from "./middleware/error.middleware.js";
import { apiLimiter } from "./middleware/rateLimit.middleware.js";
import routes from "./routes/index.js";

/** The built app (client/dist), when it exists: then this one server gives both the app and its API. */
const CLIENT = fileURLToPath(new URL("../../client/dist", import.meta.url));

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  // the app's own page sets its theme with a small inline script, so the default content policy is left off
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors({ origin: env.clientOrigins, credentials: true }));
  app.use(compression());
  app.use("/api/settings/restore", express.json({ limit: "15mb" }));
  app.use(express.json({ limit: "2mb" }));
  if (!env.isTest) app.use(morgan(env.isProd ? "combined" : "dev"));
  app.use("/api", apiLimiter);
  // make sure the database is connected before any route runs (also covers serverless cold starts)
  app.use("/api", async (_req, _res, next) => {
    try {
      await connectDb();
      next();
    } catch (err) {
      next(Object.assign(err, { status: 503, message: "The database is not reachable right now" }));
    }
  });
  app.use("/api", routes);
  app.use("/api", notFound);

  if (!env.isTest && existsSync(CLIENT)) {
    // hashed build files never change; the page and the service worker are always checked again
    app.use("/assets", express.static(`${CLIENT}/assets`, { immutable: true, maxAge: "1y" }));
    app.use(express.static(CLIENT, { maxAge: 0 }));
    app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(`${CLIENT}/index.html`));
  }
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
