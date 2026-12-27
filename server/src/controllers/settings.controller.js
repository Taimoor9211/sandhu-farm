import mongoose from "mongoose";
import { z } from "zod";
import { Category } from "../models/Category.js";
import { Expense, METHODS } from "../models/Expense.js";
import { IdempotencyKey } from "../models/IdempotencyKey.js";
import { MonthClose } from "../models/MonthClose.js";
import { Setting } from "../models/Setting.js";
import { Worker } from "../models/Worker.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { DAY, MONTH } from "../utils/dates.js";

export const schema = z.object({
  farmName: z.string().trim().min(2).max(80).optional(),
  ownerName: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(40).optional(),
  address: z.string().trim().max(200).optional(),
  currency: z.string().trim().min(1).max(6).optional(),
});

const load = async () => (await Setting.findOne({ key: "farm" }).lean()) ?? { farmName: "Sandhu Farm", currency: "Rs" };

const objectId = z.string().regex(/^[a-f\d]{24}$/i);
const timestamp = z.string().datetime().optional();
const record = { _id: objectId, farmId: objectId, createdAt: timestamp, updatedAt: timestamp };
const categoryRecord = z.object({
  ...record,
  name: z.string().min(1).max(60),
  icon: z.string().max(30).optional(),
  color: z.string().max(20).optional(),
  unit: z.string().max(20).optional(),
  budget: z.number().min(0).optional(),
  description: z.string().max(300).optional(),
  kind: z.enum(["expense", "salary"]).optional(),
  archived: z.boolean().optional(),
  order: z.number().optional(),
});
const workerRecord = z.object({
  ...record,
  name: z.string().min(2).max(80),
  phone: z.string().max(30).optional(),
  cnic: z.string().max(20).optional(),
  role: z.string().max(40).optional(),
  salary: z.number().min(0).optional(),
  joined: z.string().optional(),
  active: z.boolean().optional(),
  note: z.string().max(300).optional(),
});
const paymentRecord = z.object({
  _id: objectId.optional(),
  date: z.string().regex(DAY),
  amount: z.number().min(0),
  method: z.enum(METHODS.filter((method) => method !== "credit")),
  note: z.string().optional(),
  by: z.string().optional(),
});
const expenseRecord = z.object({
  ...record,
  category: objectId,
  item: z.string().max(120).optional(),
  qty: z.number().min(0).optional(),
  unit: z.string().max(20).optional(),
  rate: z.number().min(0).optional(),
  amount: z.number().min(0),
  date: z.string().regex(DAY),
  party: z.string().max(80).optional(),
  method: z.enum(METHODS).optional(),
  paid: z.number().min(0).optional(),
  payments: z.array(paymentRecord).optional(),
  note: z.string().max(500).optional(),
  worker: objectId.optional(),
  salaryMonth: z.string().regex(MONTH).optional(),
  salaryType: z.enum(["salary", "advance", "bonus"]).optional(),
  by: z.string().optional(),
});
const monthCloseRecord = z.object({
  ...record,
  month: z.string().regex(MONTH),
  total: z.number().optional(),
  count: z.number().optional(),
  salaries: z.number().optional(),
  due: z.number().optional(),
  byCategory: z.array(z.object({ category: objectId, name: z.string(), total: z.number(), qty: z.number(), unit: z.string().optional() })).optional(),
  note: z.string().optional(),
  by: z.string().optional(),
});
const settingRecord = z.object({
  ...record,
  key: z.literal("farm"),
  farmName: z.string(),
  ownerName: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  currency: z.string(),
});
const backupRecords = z.object({
  categories: z.array(categoryRecord).max(20_000),
  expenses: z.array(expenseRecord).max(100_000),
  workers: z.array(workerRecord).max(20_000),
  monthCloses: z.array(monthCloseRecord).max(2_000),
  settings: settingRecord.nullable(),
});

export const schemas = {
  backupQuery: z.discriminatedUnion("period", [
    z.object({ period: z.literal("full") }),
    z.object({ period: z.literal("day"), date: z.string().regex(DAY) }),
    z.object({ period: z.literal("month"), month: z.string().regex(MONTH) }),
  ]),
  reset: z.object({ confirm: z.literal("RESET FARM DATA") }),
  restore: z.object({
    application: z.literal("sandhu-farm"),
    formatVersion: z.literal(1),
    backupType: z.literal("full"),
    farmId: objectId,
    data: backupRecords,
  }),
};

export const get = asyncHandler(async (_req, res) => res.json(await load()));

export const put = asyncHandler(async (req, res) => {
  await Setting.updateOne({ key: "farm" }, { $set: req.body }, { upsert: true });
  res.json(await load());
});

export const backup = asyncHandler(async (req, res) => {
  const { period, date, month } = req.query;
  const expenseFilter = period === "day" ? { date } : period === "month" ? { date: { $gte: `${month}-01`, $lte: `${month}-31` } } : {};
  const closeFilter = period === "day" ? { month: date.slice(0, 7) } : period === "month" ? { month } : {};
  const [categories, expenses, workers, monthCloses, settings] = await Promise.all([
    Category.find().select("-urdu").sort({ order: 1, name: 1 }).lean(),
    Expense.find(expenseFilter).sort({ date: 1, createdAt: 1 }).lean(),
    Worker.find().sort({ name: 1 }).lean(),
    MonthClose.find(closeFilter).sort({ month: 1 }).lean(),
    Setting.findOne({ key: "farm" }).lean(),
  ]);
  const range = period === "day" ? { date } : period === "month" ? { month } : undefined;
  res.set("Cache-Control", "no-store");
  res.json({
    application: "sandhu-farm",
    formatVersion: 1,
    backupType: period === "full" ? "full" : "period-export",
    exportedAt: new Date().toISOString(),
    farmId: String(req.user.farmId),
    ...(range && { range }),
    data: { categories, expenses, workers, monthCloses, settings },
  });
});

export const reset = asyncHandler(async (req, res) => {
  const removed = {};
  await mongoose.connection.transaction(async (session) => {
    for (const [name, model] of [
      ["categories", Category],
      ["expenses", Expense],
      ["workers", Worker],
      ["monthCloses", MonthClose],
      ["idempotencyKeys", IdempotencyKey],
    ]) {
      const result = await model.deleteMany({}).session(session);
      removed[name] = result.deletedCount;
    }
  });
  res.json({ reset: true, removed });
});

export const restore = asyncHandler(async (req, res) => {
  const { farmId, data } = req.body;
  if (farmId.toLowerCase() !== String(req.user.farmId).toLowerCase()) {
    throw ApiError.badRequest("This backup belongs to a different farm.");
  }

  const categoryIds = new Set(data.categories.map(({ _id }) => _id.toLowerCase()));
  const workerIds = new Set(data.workers.map(({ _id }) => _id.toLowerCase()));
  if (data.expenses.some((entry) => !categoryIds.has(entry.category.toLowerCase()) || (entry.worker && !workerIds.has(entry.worker.toLowerCase())))) {
    throw ApiError.badRequest("The backup contains entries linked to missing categories or workers.");
  }
  if (data.monthCloses.some((close) => close.byCategory?.some(({ category }) => !categoryIds.has(category.toLowerCase())))) {
    throw ApiError.badRequest("The backup contains month-closes linked to missing categories.");
  }

  const farm = req.user.farmId;
  const attachFarm = (records) => records.map((item) => ({ ...item, farmId: farm }));
  await mongoose.connection.transaction(async (session) => {
    for (const model of [Category, Expense, Worker, MonthClose, IdempotencyKey, Setting]) {
      await model.deleteMany({}).session(session);
    }
    for (const [model, records] of [
      [Category, attachFarm(data.categories)],
      [Worker, attachFarm(data.workers)],
      [Expense, attachFarm(data.expenses)],
      [MonthClose, attachFarm(data.monthCloses)],
    ]) {
      if (records.length) await model.insertMany(records, { session, ordered: true });
    }
    if (data.settings) await Setting.create([{ ...data.settings, farmId: farm }], { session });
  });
  res.json({
    restored: true,
    restoredCounts: {
      categories: data.categories.length,
      expenses: data.expenses.length,
      workers: data.workers.length,
      monthCloses: data.monthCloses.length,
    },
  });
});
