import { z } from "zod";
import { Category } from "../models/Category.js";
import { Expense } from "../models/Expense.js";
import { Worker } from "../models/Worker.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { DAY, MONTH, today } from "../utils/dates.js";
import { assertOpen } from "../utils/monthLock.js";

const fields = {
  name: z.string().trim().min(2, "Enter the name").max(80),
  phone: z.string().trim().max(30).optional(),
  cnic: z.string().trim().max(20).optional(),
  role: z.string().trim().max(40).optional(),
  salary: z.coerce.number().min(0).optional(),
  joined: z.string().regex(DAY).optional().or(z.literal("")),
  active: z.boolean().optional(),
  note: z.string().trim().max(300).optional(),
};
export const schemas = {
  // offline phones choose the id themselves, so later entries can point at a record not yet sent
  create: z.object({ _id: z.string().regex(/^[a-f\d]{24}$/i).optional(), ...fields }),
  update: z.object(fields).partial(),
  payroll: z.object({ month: z.string().regex(MONTH).optional() }),
  pay: z.object({
    month: z.string().regex(MONTH),
    type: z.enum(["salary", "advance", "bonus"]).default("salary"),
    amount: z.coerce.number().positive("Enter the amount"),
    date: z.string().regex(DAY).optional(),
    method: z.enum(["cash", "bank", "jazzcash", "easypaisa", "cheque"]).default("cash"),
    note: z.string().trim().max(200).optional(),
  }),
};

export const list = asyncHandler(async (req, res) => {
  const filter = req.query.active === "all" ? {} : { active: true };
  res.json({ items: await Worker.find(filter).sort({ active: -1, name: 1 }).lean() });
});
export const create = asyncHandler(async (req, res) => res.status(201).json(await Worker.create(req.body)));
export const update = asyncHandler(async (req, res) => {
  const w = await Worker.findById(req.params.id);
  if (!w) throw ApiError.notFound();
  w.set(req.body);
  await w.save();
  res.json(w);
});
/** Someone with salary history is marked inactive instead, so old months still add up. */
export const remove = asyncHandler(async (req, res) => {
  const w = await Worker.findById(req.params.id);
  if (!w) throw ApiError.notFound();
  if (await Expense.exists({ worker: w._id })) {
    w.active = false;
    await w.save();
    return res.json({ deactivated: true });
  }
  await w.deleteOne();
  res.status(204).end();
});

/** The salaries khaata, made on first use if it was removed somehow. */
export async function salaryCategory() {
  return (await Category.findOne({ kind: "salary" })) ?? Category.create({ name: "Salaries", icon: "users", color: "plum", kind: "salary" });
}

/**
 * One month's payroll: each worker's salary, what was already given that month (salary, advances,
 * bonuses) and what is still left to give.
 */
export const payroll = asyncHandler(async (req, res) => {
  const month = req.query.month ?? today().slice(0, 7);
  const [workers, paid] = await Promise.all([
    Worker.find({ $or: [{ active: true }, { _id: { $in: await Expense.distinct("worker", { salaryMonth: month }) } }] }).sort({ name: 1 }).lean(),
    Expense.aggregate([{ $match: { salaryMonth: month, worker: { $ne: null } } }, { $group: { _id: { worker: "$worker", type: "$salaryType" }, total: { $sum: "$amount" } } }]),
  ]);
  const got = (w, type) => paid.find((p) => String(p._id.worker) === String(w._id) && p._id.type === type)?.total ?? 0;
  const rows = workers.map((w) => {
    const salary = got(w, "salary");
    const advance = got(w, "advance");
    const bonus = got(w, "bonus");
    // advances count towards the month's salary; a bonus is on top
    const left = Math.max(0, (w.salary ?? 0) - salary - advance);
    return { worker: w, due: w.salary ?? 0, salary, advance, bonus, given: salary + advance + bonus, left, status: left === 0 && (w.salary ?? 0) > 0 ? "paid" : salary + advance > 0 ? "partial" : "unpaid" };
  });
  const sum = (k) => rows.reduce((s, r) => s + r[k], 0);
  res.json({ month, rows, totals: { due: sum("due"), given: sum("given"), left: sum("left"), advance: sum("advance"), bonus: sum("bonus") } });
});

/** Gives a worker their salary, an advance or a bonus: written as an entry in the salaries khaata. */
export const pay = asyncHandler(async (req, res) => {
  const w = await Worker.findById(req.params.id);
  if (!w) throw ApiError.notFound();
  const { month, type, amount, method, note } = req.body;
  const date = req.body.date ?? today();
  await assertOpen(date);
  const cat = await salaryCategory();
  const label = { salary: "Salary", advance: "Advance", bonus: "Bonus" }[type];
  const doc = await Expense.create({ category: cat._id, item: `${label} · ${month}`, amount, paid: amount, date, party: w.name, method, note, worker: w._id, salaryMonth: month, salaryType: type, by: req.user.name });
  res.status(201).json(doc);
});

/** A worker's whole history of payments. */
export const history = asyncHandler(async (req, res) => {
  const w = await Worker.findById(req.params.id).lean();
  if (!w) throw ApiError.notFound();
  const items = await Expense.find({ worker: w._id }).sort({ date: -1, createdAt: -1 }).lean();
  res.json({ worker: w, items, total: items.reduce((s, e) => s + e.amount, 0) });
});
