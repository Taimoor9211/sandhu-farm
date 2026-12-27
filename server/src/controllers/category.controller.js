import mongoose from "mongoose";
import { z } from "zod";
import { Category } from "../models/Category.js";
import { Expense } from "../models/Expense.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { DAY, monthRange, shiftMonth, today } from "../utils/dates.js";

const fields = {
  name: z.string().trim().min(1, "Give the khaata a name").max(60),
  urdu: z.string().trim().max(60).optional(),
  icon: z.string().trim().max(30).optional(),
  color: z.string().trim().max(20).optional(),
  unit: z.string().trim().max(20).optional(),
  budget: z.coerce.number().min(0).optional(),
  description: z.string().trim().max(300).optional(),
  archived: z.boolean().optional(),
  order: z.number().optional(),
};
export const schemas = {
  // offline phones choose the id themselves, so later entries can point at a record not yet sent
  create: z.object({ _id: z.string().regex(/^[a-f\d]{24}$/i).optional(), ...fields }),
  update: z.object(fields).partial(),
  summary: z.object({ from: z.string().regex(DAY).optional(), to: z.string().regex(DAY).optional() }),
};

/** Every khaata with its running totals: this month, all time, how many entries and the last one. */
export const list = asyncHandler(async (req, res) => {
  const month = today().slice(0, 7);
  const filter = req.query.archived === "true" ? {} : { archived: { $ne: true } };
  const [cats, stats] = await Promise.all([
    Category.find(filter).sort({ order: 1, name: 1 }).lean(),
    Expense.aggregate([
      {
        $group: {
          _id: "$category",
          total: { $sum: "$amount" },
          qty: { $sum: { $ifNull: ["$qty", 0] } },
          due: { $sum: { $max: [0, { $subtract: ["$amount", "$paid"] }] } },
          count: { $sum: 1 },
          last: { $max: "$date" },
          month: { $sum: { $cond: [{ $eq: [{ $substrCP: ["$date", 0, 7] }, month] }, "$amount", 0] } },
          monthQty: { $sum: { $cond: [{ $eq: [{ $substrCP: ["$date", 0, 7] }, month] }, { $ifNull: ["$qty", 0] }, 0] } },
        },
      },
    ]),
  ]);
  const byId = new Map(stats.map((s) => [String(s._id), s]));
  const empty = { total: 0, qty: 0, due: 0, count: 0, last: null, month: 0, monthQty: 0 };
  res.json({ items: cats.map((c) => ({ ...c, stats: { ...empty, ...byId.get(String(c._id)), _id: undefined } })) });
});

export const get = asyncHandler(async (req, res) => {
  const cat = await Category.findById(req.params.id).lean();
  if (!cat) throw ApiError.notFound("That khaata does not exist");
  res.json(cat);
});

export const create = asyncHandler(async (req, res) => {
  const order = (await Category.countDocuments()) + 1;
  res.status(201).json(await Category.create({ order, ...req.body }));
});

export const update = asyncHandler(async (req, res) => {
  const cat = await Category.findById(req.params.id);
  if (!cat) throw ApiError.notFound();
  cat.set(req.body);
  await cat.save();
  res.json(cat);
});

/** A khaata with entries is archived instead, so its history is never lost. */
export const remove = asyncHandler(async (req, res) => {
  const cat = await Category.findById(req.params.id);
  if (!cat) throw ApiError.notFound();
  if (cat.kind === "salary") throw ApiError.badRequest("The salaries khaata is needed for payroll and cannot be removed");
  const used = await Expense.exists({ category: cat._id });
  if (used) {
    cat.archived = true;
    await cat.save();
    return res.json({ archived: true });
  }
  await cat.deleteOne();
  res.status(204).end();
});

/**
 * Everything about one khaata over a period (all time when no dates are given): the totals, how much was
 * bought and at what rates, each of the last 12 months, the parties it was bought from and the gaps between
 * purchases ("next bori after how many days").
 */
export const summary = asyncHandler(async (req, res) => {
  const cat = await Category.findById(req.params.id).lean();
  if (!cat) throw ApiError.notFound("That khaata does not exist");
  const { from, to } = req.query;
  const match = { category: new mongoose.Types.ObjectId(String(cat._id)) };
  if (from || to) match.date = { ...(from && { $gte: from }), ...(to && { $lte: to }) };

  const thisMonth = today().slice(0, 7);
  const firstMonth = shiftMonth(thisMonth, -11);

  const [totals] = await Expense.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        total: { $sum: "$amount" },
        paid: { $sum: "$paid" },
        qty: { $sum: { $ifNull: ["$qty", 0] } },
        qtyAmount: { $sum: { $cond: [{ $gt: ["$qty", 0] }, "$amount", 0] } },
        count: { $sum: 1 },
        first: { $min: "$date" },
        last: { $max: "$date" },
        minRate: { $min: "$rate" },
        maxRate: { $max: "$rate" },
      },
    },
  ]);
  const [months, parties, dates, monthNow] = await Promise.all([
    Expense.aggregate([
      { $match: { category: match.category, date: { $gte: `${firstMonth}-01` } } },
      { $group: { _id: { $substrCP: ["$date", 0, 7] }, total: { $sum: "$amount" }, qty: { $sum: { $ifNull: ["$qty", 0] } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Expense.aggregate([
      { $match: { ...match, party: { $nin: [null, ""] } } },
      { $group: { _id: "$party", total: { $sum: "$amount" }, due: { $sum: { $max: [0, { $subtract: ["$amount", "$paid"] }] } }, count: { $sum: 1 }, last: { $max: "$date" } } },
      { $sort: { total: -1 } },
      { $limit: 8 },
    ]),
    Expense.distinct("date", match),
    Expense.aggregate([{ $match: { category: match.category, date: monthRange(thisMonth) } }, { $group: { _id: null, total: { $sum: "$amount" }, qty: { $sum: { $ifNull: ["$qty", 0] } } } }]),
  ]);

  // the 12 months in order, with the empty ones filled in
  const series = Array.from({ length: 12 }, (_, i) => {
    const m = shiftMonth(firstMonth, i);
    const hit = months.find((x) => x._id === m);
    return { month: m, total: hit?.total ?? 0, qty: hit?.qty ?? 0, count: hit?.count ?? 0 };
  });
  // average days between one purchase day and the next
  const sorted = [...dates].sort();
  const gaps = sorted.slice(1).map((d, i) => (Date.parse(d) - Date.parse(sorted[i])) / 86_400_000);
  const avgGap = gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : null;
  const t = totals ?? { total: 0, paid: 0, qty: 0, qtyAmount: 0, count: 0, first: null, last: null, minRate: null, maxRate: null };
  res.json({
    category: cat,
    totals: { ...t, _id: undefined, due: Math.max(0, t.total - t.paid), avgRate: t.qty ? t.qtyAmount / t.qty : null, avgGap, sinceLast: t.last ? Math.round((Date.parse(today()) - Date.parse(t.last)) / 86_400_000) : null },
    thisMonth: { total: monthNow[0]?.total ?? 0, qty: monthNow[0]?.qty ?? 0 },
    series,
    parties,
  });
});
