import mongoose from "mongoose";

/** A month that has been checked and closed: its totals are kept as they were, and its entries can no longer change. */
const schema = new mongoose.Schema(
  {
    month: { type: String, required: true, unique: true, match: /^\d{4}-\d{2}$/ },
    total: Number,
    count: Number,
    salaries: Number,
    due: Number,
    byCategory: [{ _id: false, category: mongoose.Schema.Types.ObjectId, name: String, total: Number, qty: Number, unit: String }],
    note: String,
    by: String,
  },
  { timestamps: true },
);

export const MonthClose = mongoose.model("MonthClose", schema);
