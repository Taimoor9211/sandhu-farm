import mongoose from "mongoose";
import { z } from "zod";
import { Category } from "../models/Category.js";
import { Expense, METHODS } from "../models/Expense.js";
import { Worker } from "../models/Worker.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { DAY, MONTH, today } from "../utils/dates.js";
import { assertOpen } from "../utils/monthLock.js";

const id = z.string().regex(/^[a-f\d]{24}$/i, "Pick one");
const money = z.coerce.number().min(0);
const optMoney = z.preprocess((v) => (v === "" || v === null ? undefined : v), money.optional());

const fields = {
  category: id,
  item: z.string().trim().max(120).optional(),
  qty: optMoney,
  unit: z.string().trim().max(20).optional(),
  rate: optMoney,
  amount: money.refine((n) => n > 0, "Enter the amount"),
  date: z.string().regex(DAY, "Pick a date"),
  party: z.string().trim().max(80).optional(),
  method: z.enum(METHODS).optional(),
  paid: optMoney,
  note: z.string().trim().max(500).optional(),
  worker: id.optional().or(z.literal("").transform(() => undefined)),
  salaryMonth: z.string().regex(MONTH).optional().or(z.literal("").transform(() => undefined)),
  salaryType: z.enum(["salary", "advance", "bonus"]).optional(),
};
export const schemas = {
  // offline phones choose the id themselves, so later entries can point at a record not yet sent
  create: z.object({ _id: z.string().regex(/^[a-f\d]{24}$/i).optional(), ...fields }),
  update: z.object(fields).partial(),
  pay: z.object({ amount: money.refine((n) => n > 0, "Enter the amount"), date: z.string().regex(DAY).optional(), method: z.enum(METHODS.filter((m) => m !== "credit")).optional(), note: z.string().trim().max(200).optional() }),
  list: z.object({
    q: z.string().optional(),
    category: id.optional(),
    worker: id.optional(),
    party: z.string().optional(),
    method: z.enum(METHODS).optional(),
    from: z.string().regex(DAY).optional(),
    to: z.string().regex(DAY).optional(),
    month: z.string().regex(MONTH).optional(),
    due: z.enum(["true"]).optional(),
    sort: z.enum(["date", "-date", "amount", "-amount"]).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(1000).optional(),
  }),
};

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const POPULATE = [
  { path: "category", select: "name urdu icon color unit kind" },
  { path: "worker", select: "name role" },
];

function filterOf(q) {
  const f = {};
  if (q.category) f.category = new mongoose.Types.ObjectId(q.category);
  if (q.worker) f.worker = new mongoose.Types.ObjectId(q.worker);
  if (q.party) f.party = q.party;
  if (q.method) f.method = q.method;
  if (q.month) f.date = { $gte: `${q.month}-01`, $lte: `${q.month}-31` };
  if (q.from || q.to) f.date = { ...f.date, ...(q.from && { $gte: q.from }), ...(q.to && { $lte: q.to }) };
  if (q.due) f.$expr = { $gt: ["$amount", "$paid"] };
  if (q.q) {
    const re = new RegExp(escape(q.q), "i");
    f.$or = [{ item: re }, { party: re }, { note: re }];
  }
  return f;
}

/** Entries, newest first, with the sum of everything that matches (not only this page). */
export const list = asyncHandler(async (req, res) => {
  const q = req.query;
  const filter = filterOf(q);
  const size = q.limit ?? 100;
  const page = q.page ?? 1;
  const sort = { date: -1, createdAt: -1 };
  if (q.sort) {
    const key = q.sort.replace("-", "");
    Object.keys(sort).forEach((k) => delete sort[k]);
    sort[key] = q.sort.startsWith("-") ? -1 : 1;
    sort.createdAt = -1;
  }
  const [items, agg] = await Promise.all([
    Expense.find(filter).sort(sort).skip((page - 1) * size).limit(size).populate(POPULATE),
    Expense.aggregate([{ $match: filter }, { $group: { _id: null, total: { $sum: "$amount" }, paid: { $sum: "$paid" }, qty: { $sum: { $ifNull: ["$qty", 0] } }, count: { $sum: 1 } } }]),
  ]);
  const sum = agg[0] ?? { total: 0, paid: 0, qty: 0, count: 0 };
  res.json({ items, total: sum.count, sum: { total: sum.total, paid: sum.paid, due: Math.max(0, sum.total - sum.paid), qty: sum.qty }, page, pages: Math.ceil(sum.count / size) });
});

export const get = asyncHandler(async (req, res) => {
  const doc = await Expense.findById(req.params.id).populate(POPULATE);
  if (!doc) throw ApiError.notFound();
  res.json(doc);
});

/** Fills in what follows from the rest: the amount from qty × rate, the unit from the khaata, what has been paid. */
async function normalise(body, existing) {
  const merged = { ...(existing?.toObject() ?? {}), ...body };
  const cat = await Category.findById(merged.category).lean();
  if (!cat) throw ApiError.badRequest("Pick a khaata", [{ field: "category", message: "Pick a khaata" }]);
  if (body.unit === undefined && !existing) body.unit = cat.unit || undefined;
  if (cat.kind === "salary") {
    if (!merged.worker) throw ApiError.badRequest("Pick the worker", [{ field: "worker", message: "Pick the worker" }]);
    if (!(await Worker.exists({ _id: merged.worker }))) throw ApiError.badRequest("That worker does not exist");
    body.salaryType ??= merged.salaryType ?? "salary";
    body.salaryMonth ??= merged.salaryMonth ?? merged.date.slice(0, 7);
    if (!merged.party) body.party = (await Worker.findById(merged.worker).lean()).name;
  }
  const method = merged.method ?? "cash";
  const amount = body.amount ?? merged.amount;
  const paidSoFar = (existing?.payments ?? []).reduce((s, p) => s + p.amount, 0);
  if (body.paid === undefined) {
    // cash, bank and the rest are paid in full; udhaar starts with whatever was handed over on the day
    if (!existing || body.amount !== undefined || body.method !== undefined) body.paid = method === "credit" ? Math.min(amount, paidSoFar) : amount;
  }
  if (body.paid !== undefined && body.paid > amount) throw ApiError.badRequest("Paid cannot be more than the amount", [{ field: "paid", message: "More than the amount" }]);
  if (method === "credit" && !merged.party) throw ApiError.badRequest("Write whose udhaar this is", [{ field: "party", message: "Who is owed?" }]);
  return body;
}

export const create = asyncHandler(async (req, res) => {
  const body = { ...req.body };
  await assertOpen(body.date);
  await normalise(body);
  const doc = await Expense.create({ ...body, by: req.user.name });
  res.status(201).json(await doc.populate(POPULATE));
});

export const update = asyncHandler(async (req, res) => {
  const doc = await Expense.findById(req.params.id);
  if (!doc) throw ApiError.notFound();
  const body = { ...req.body };
  await assertOpen(doc.date, body.date);
  await normalise(body, doc);
  doc.set(body);
  await doc.save();
  res.json(await doc.populate(POPULATE));
});

export const remove = asyncHandler(async (req, res) => {
  const doc = await Expense.findById(req.params.id);
  if (!doc) throw ApiError.notFound();
  await assertOpen(doc.date);
  await doc.deleteOne();
  res.status(204).end();
});

/** Pays off some or all of an udhaar entry. */
export const pay = asyncHandler(async (req, res) => {
  const doc = await Expense.findById(req.params.id);
  if (!doc) throw ApiError.notFound();
  const due = doc.amount - doc.paid;
  if (due <= 0) throw ApiError.badRequest("This entry is already paid in full");
  if (req.body.amount > due + 0.001) throw ApiError.badRequest(`Only ${due} is left to pay`, [{ field: "amount", message: `Only ${due} is left` }]);
  doc.payments.push({ date: req.body.date ?? today(), amount: req.body.amount, method: req.body.method ?? "cash", note: req.body.note, by: req.user.name });
  doc.paid = Math.min(doc.amount, doc.paid + req.body.amount);
  await doc.save();
  res.json(await doc.populate(POPULATE));
});

/**
 * Pays a party's udhaar oldest-first across all their entries: what a farmer does when he settles
 * with the khal wala at the end of the month.
 */
export const settleParty = asyncHandler(async (req, res) => {
  const party = String(req.params.party);
  let left = req.body.amount;
  const open = await Expense.find({ party, $expr: { $gt: ["$amount", "$paid"] } }).sort({ date: 1, createdAt: 1 });
  const due = open.reduce((s, e) => s + e.amount - e.paid, 0);
  if (!open.length) throw ApiError.badRequest(`${party} has nothing left to pay`);
  if (left > due + 0.001) throw ApiError.badRequest(`Only ${due} is owed to ${party}`, [{ field: "amount", message: `Only ${due} is owed` }]);
  for (const e of open) {
    if (left <= 0) break;
    const part = Math.min(left, e.amount - e.paid);
    e.payments.push({ date: req.body.date ?? today(), amount: part, method: req.body.method ?? "cash", note: req.body.note, by: req.user.name });
    e.paid += part;
    left -= part;
    await e.save();
  }
  res.json({ ok: true, paid: req.body.amount, left: due - req.body.amount });
});

/** Everyone the farm has bought from or paid, with what it cost and what is still owed to them. */
export const parties = asyncHandler(async (_req, res) => {
  const items = await Expense.aggregate([
    { $match: { party: { $nin: [null, ""] } } },
    { $lookup: { from: "categories", localField: "category", foreignField: "_id", as: "cat" } },
    {
      $group: {
        _id: "$party",
        total: { $sum: "$amount" },
        paid: { $sum: "$paid" },
        count: { $sum: 1 },
        last: { $max: "$date" },
        categories: { $addToSet: { $arrayElemAt: ["$cat.name", 0] } },
      },
    },
    { $addFields: { due: { $max: [0, { $subtract: ["$total", "$paid"] }] } } },
    { $sort: { due: -1, total: -1 } },
  ]);
  res.json({ items: items.map(({ _id, ...p }) => ({ name: _id, ...p })) });
});

/** Words used before, so the form can offer them again: parties and item names. */
export const suggestions = asyncHandler(async (req, res) => {
  const filter = req.query.category && /^[a-f\d]{24}$/i.test(req.query.category) ? { category: req.query.category } : {};
  const [parties, items] = await Promise.all([Expense.distinct("party", filter), Expense.distinct("item", filter)]);
  res.json({ parties: parties.filter(Boolean).sort(), items: items.filter(Boolean).sort() });
});
