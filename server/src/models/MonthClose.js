import mongoose from "mongoose";
import { tenantPlugin } from "../utils/tenant.js";

/** A month that has been checked and closed: its totals are kept as they were, and its entries can no longer change. */
const schema = new mongoose.Schema(
  {
    farmId: { type: mongoose.Schema.Types.ObjectId, required: true },
    month: { type: String, required: true, match: /^\d{4}-\d{2}$/ },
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
schema.plugin(tenantPlugin);
schema.index({ farmId: 1, month: 1 }, { unique: true });

export const MonthClose = mongoose.model("MonthClose", schema);
