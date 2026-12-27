import mongoose from "mongoose";
import { tenantPlugin } from "../utils/tenant.js";
import { DAY, MONTH } from "../utils/dates.js";

export const METHODS = ["cash", "bank", "jazzcash", "easypaisa", "cheque", "credit"];

const payment = new mongoose.Schema(
  {
    date: { type: String, match: DAY, required: true },
    amount: { type: Number, min: 0, required: true },
    method: { type: String, enum: METHODS.filter((m) => m !== "credit"), default: "cash" },
    note: String,
    by: String,
  },
  { _id: true, timestamps: false },
);

/**
 * One kharcha entry in a khaata. `amount` is what it cost; `paid` is how much of that has been handed
 * over. Bought on udhaar (`method: "credit"`) it starts at 0 paid and later payments are added to
 * `payments`, so the party's balance is amount − paid.
 * Salary entries also name the `worker`, the month they are for and whether it was salary, advance or bonus.
 */
const schema = new mongoose.Schema(
  {
    farmId: { type: mongoose.Schema.Types.ObjectId, required: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true, index: true },
    item: { type: String, trim: true, maxlength: 120 },
    qty: { type: Number, min: 0 },
    unit: { type: String, trim: true },
    rate: { type: Number, min: 0 },
    amount: { type: Number, required: true, min: 0 },
    date: { type: String, required: true, match: DAY, index: true },
    party: { type: String, trim: true, maxlength: 80, index: true },
    method: { type: String, enum: METHODS, default: "cash" },
    paid: { type: Number, min: 0, default: 0 },
    payments: { type: [payment], default: [] },
    note: { type: String, trim: true, maxlength: 500 },
    worker: { type: mongoose.Schema.Types.ObjectId, ref: "Worker", index: true },
    salaryMonth: { type: String, match: MONTH },
    salaryType: { type: String, enum: ["salary", "advance", "bonus"] },
    by: String,
  },
  { timestamps: true },
);
schema.plugin(tenantPlugin);
schema.index({ farmId: 1, category: 1, date: -1 });

schema.virtual("due").get(function () {
  return Math.max(0, (this.amount ?? 0) - (this.paid ?? 0));
});
schema.set("toJSON", { virtuals: true });

export const Expense = mongoose.model("Expense", schema);
