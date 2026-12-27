import mongoose from "mongoose";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { env } from "./config/env.js";

mongoose.set("strictQuery", true);

let connecting;
let localServer;

/**
 * In development with no MongoDB address, a real MongoDB is started on this computer and its files are
 * kept in server/.data, so entries survive a restart. Production always needs MONGODB_URI (or the Atlas pieces).
 */
async function localUri() {
  if (env.isProd) throw new Error("Set MONGODB_URI (or MONGODB_USER + MONGODB_PASSWORD + MONGODB_HOST) in production.");
  const { MongoMemoryServer } = await import("mongodb-memory-server");
  const dbPath = fileURLToPath(new URL("../.data", import.meta.url));
  mkdirSync(dbPath, { recursive: true });
  localServer = await MongoMemoryServer.create({ instance: { dbPath, storageEngine: "wiredTiger", port: 27027 } });
  console.log(`No MONGODB_URI set: using the local database in ${dbPath}`);
  return localServer.getUri("sandhu_farm");
}

/** One shared connection, reused across requests (and across serverless invocations). */
export function connectDb(uri = env.mongoUri) {
  if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose.connection);
  connecting ??= (async () => mongoose.connect(uri || (await localUri()), { serverSelectionTimeoutMS: 10_000, maxPoolSize: 10 }))()
    .then((m) => m.connection)
    .catch((err) => {
      connecting = undefined;
      throw err;
    });
  return connecting;
}

export const disconnectDb = async () => {
  connecting = undefined;
  await mongoose.disconnect();
  await localServer?.stop({ doCleanup: false });
  localServer = undefined;
};
