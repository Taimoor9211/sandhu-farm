import mongoose from "mongoose";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { env } from "./config/env.js";
import { Category } from "./models/Category.js";
import { Expense } from "./models/Expense.js";
import { IdempotencyKey } from "./models/IdempotencyKey.js";
import { MonthClose } from "./models/MonthClose.js";
import { Setting } from "./models/Setting.js";
import { User } from "./models/User.js";
import { Worker } from "./models/Worker.js";

mongoose.set("strictQuery", true);

let connecting;
let localServer;
let initializing;

const tenantModels = [User, Category, Expense, Worker, Setting, MonthClose, IdempotencyKey];
const oldUniqueIndexes = [
  [Category, "name_1"],
  [Setting, "key_1"],
  [MonthClose, "month_1"],
  [IdempotencyKey, "key_1"],
];

async function initializeTenantData() {
  if (initializing) return initializing;
  initializing = (async () => {
    await Promise.all(tenantModels.map((model) => model.init()));
    const legacyOwner = await User.findOne({ role: "owner" }).sort({ createdAt: 1 });
    const legacyFarmId = legacyOwner?.farmId ?? legacyOwner?._id;
    if (legacyFarmId) {
      await Promise.all(tenantModels.map((model) => model.updateMany({ farmId: { $exists: false } }, { $set: { farmId: legacyFarmId } })));
    }
    for (const [model, name] of oldUniqueIndexes) {
      const indexes = await model.collection.indexes();
      if (indexes.some((index) => index.name === name)) {
        try {
          await model.collection.dropIndex(name);
        } catch (err) {
          if (err.code !== 27 && err.codeName !== "IndexNotFound") throw err;
        }
      }
    }
    await Promise.all(tenantModels.map((model) => model.createIndexes()));
  })().catch((err) => {
    initializing = undefined;
    throw err;
  });
  return initializing;
}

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
  if (mongoose.connection.readyState === 1) return initializeTenantData().then(() => mongoose.connection);
  connecting ??= (async () => mongoose.connect(uri || (await localUri()), { serverSelectionTimeoutMS: 10_000, maxPoolSize: 10 }))()
    .then(async (m) => {
      await initializeTenantData();
      return m.connection;
    })
    .catch((err) => {
      connecting = undefined;
      throw err;
    });
  return connecting;
}

export const disconnectDb = async () => {
  connecting = undefined;
  initializing = undefined;
  await mongoose.disconnect();
  await localServer?.stop({ doCleanup: false });
  localServer = undefined;
};
