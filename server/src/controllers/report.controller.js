import { z } from "zod";
import { Expense } from "../models/Expense.js";
import { MonthClose } from "../models/MonthClose.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { MONTH, monthRange, shiftMonth, today } from "../utils/dates.js";

export const schemas = {
  month: z.object({ month: z.string().regex(MONTH).optional() }),
  close: z.object({ month: z.string().regex(MONTH), note: z.string().trim().max(500).optional() }),
};

async function monthReport(month) {
  const match = { date: monthRange(month) };
  const [byCategory, byMethod, byDay, totals, prev, salaries, dueAll] = await Promise.all([
    Expense.aggregate([
      { $match: match },
      { $group: { _id: "$category", total: { $sum: "$amount" }, qty: { $sum: { $ifNull: ["$qty", 0] } }, count: { $sum: 1 } } },
      { $lookup: { from: "categories", localField: "_id", foreignField: "_id", as: "cat" } },
      { $unwind: "$cat" },
      { $project: { _id: 0, category: "$_id", name: "$cat.name", urdu: "$cat.urdu", icon: "$cat.icon", color: "$cat.color", unit: "$cat.unit", budget: "$cat.budget", total: 1, qty: 1, count: 1 } },
      { $sort: { total: -1 } },
    ]),
    Expense.aggregate([{ $match: match }, { $group: { _id: "$method", total: { $sum: "$amount" }, count: { $sum: 1 } } }, { $sort: { total: -1 } }]),
    Expense.aggregate([{ $match: match }, { $group: { _id: "$date", total: { $sum: "$amount" }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    Expense.aggregate([{ $match: match }, { $group: { _id: null, total: { $sum: "$amount" }, paid: { $sum: "$paid" }, count: { $sum: 1 } } }]),
    Expense.aggregate([{ $match: { date: monthRange(shiftMonth(month, -1)) } }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
    Expense.aggregate([{ $match: { salaryMonth: month, worker: { $ne: null } } }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
    Expense.aggregate([{ $group: { _id: null, due: { $sum: { $max: [0, { $subtract: ["$amount", "$paid"] }] } } } }]),
  ]);
  const t = totals[0] ?? { total: 0, paid: 0, count: 0 };
  return {
    month,
    total: t.total,
    paid: t.paid,
    count: t.count,
    due: Math.max(0, t.total - t.paid),
    dueAll: dueAll[0]?.due ?? 0,
    prevTotal: prev[0]?.total ?? 0,
    salaries: salaries[0]?.total ?? 0,
    byCategory,
    byMethod: byMethod.map((m) => ({ method: m._id, total: m.total, count: m.count })),
    byDay: byDay.map((d) => ({ date: d._id, total: d.total, count: d.count })),
  };
}

/** Everything the month-end hisaab needs, for one month. */
export const month = asyncHandler(async (req, res) => {
  const m = req.query.month ?? today().slice(0, 7);
  const [report, closed] = await Promise.all([monthReport(m), MonthClose.findOne({ month: m }).lean()]);
  res.json({ ...report, closed });
});

/** The dashboard: today, this month against last, outstanding udhaar, 6 months of totals and the latest entries. */
export const dashboard = asyncHandler(async (_req, res) => {
  const day = today();
  const m = day.slice(0, 7);
  const first = shiftMonth(m, -5);
  const [report, todayAgg, months, recent] = await Promise.all([
    monthReport(m),
    Expense.aggregate([{ $match: { date: day } }, { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } }]),
    Expense.aggregate([{ $match: { date: { $gte: `${first}-01` } } }, { $group: { _id: { $substrCP: ["$date", 0, 7] }, total: { $sum: "$amount" } } }]),
    Expense.find().sort({ date: -1, createdAt: -1 }).limit(8).populate({ path: "category", select: "name icon color unit" }).lean(),
  ]);
  const series = Array.from({ length: 6 }, (_, i) => {
    const mm = shiftMonth(first, i);
    return { month: mm, total: months.find((x) => x._id === mm)?.total ?? 0 };
  });
  res.json({ today: day, todayTotal: todayAgg[0]?.total ?? 0, todayCount: todayAgg[0]?.count ?? 0, report, series, recent });
});

export const listCloses = asyncHandler(async (_req, res) => res.json({ items: await MonthClose.find().sort({ month: -1 }).lean() }));

/** Closes a month: its totals are kept as a snapshot and its entries are locked. The current month cannot be closed early. */
export const close = asyncHandler(async (req, res) => {
  const { month: m, note } = req.body;
  if (m > today().slice(0, 7)) throw ApiError.badRequest("A month in the future cannot be closed");
  if (await MonthClose.exists({ month: m })) throw ApiError.conflict(`${m} is already closed`);
  const r = await monthReport(m);
  const doc = await MonthClose.create({
    month: m,
    total: r.total,
    count: r.count,
    salaries: r.salaries,
    due: r.due,
    byCategory: r.byCategory.map((c) => ({ category: c.category, name: c.name, total: c.total, qty: c.qty, unit: c.unit })),
    note,
    by: req.user.name,
  });
  res.status(201).json(doc);
});

/** Reopens a closed month (owner only) so its entries can be corrected. */
export const reopen = asyncHandler(async (req, res) => {
  const doc = await MonthClose.findOneAndDelete({ month: req.params.month });
  if (!doc) throw ApiError.notFound("That month is not closed");
  res.status(204).end();
});
