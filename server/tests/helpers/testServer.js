import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import request from "supertest";
import { createApp } from "../../src/app.js";
import { connectDb, disconnectDb } from "../../src/db.js";
import { User } from "../../src/models/User.js";

let mongod;
export const app = createApp();
export const api = () => request(app);

export async function startDb() {
  mongod = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.MONGODB_URI = mongod.getUri("sandhu_test");
  await connectDb(process.env.MONGODB_URI);
}
export async function resetDb() {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
}
export async function stopDb() {
  await disconnectDb();
  await mongod?.stop();
}

/** Runs the first-run setup and returns the owner's auth header. */
export async function setupOwner() {
  const res = await api().post("/api/auth/setup").send({ name: "Taimoor Sandhu", email: "owner@farm.pk", password: "password123", pin: "4821" });
  return { Authorization: `Bearer ${res.body.token}` };
}

export async function setupLegacyOwner() {
  const user = new User({ farmId: new mongoose.Types.ObjectId(), name: "Taimoor Sandhu", email: "owner@farm.pk", role: "owner" });
  await user.setPassword("password123");
  await user.save();
  return user;
}
