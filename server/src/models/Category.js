import mongoose from "mongoose";
import { tenantPlugin } from "../utils/tenant.js";

/**
 * An expense category with an optional measurement unit and budget.
 * `kind: "salary"` identifies the category used for payroll entries.
 */
const schema = new mongoose.Schema(
  {
    farmId: { type: mongoose.Schema.Types.ObjectId, required: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    icon: { type: String, default: "wallet" },
    color: { type: String, default: "fern" },
    unit: { type: String, trim: true, default: "" },
    budget: { type: Number, min: 0, default: 0 },
    description: { type: String, trim: true, maxlength: 300 },
    kind: { type: String, enum: ["expense", "salary"], default: "expense" },
    archived: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);
schema.plugin(tenantPlugin);
schema.index({ farmId: 1, name: 1 }, { unique: true, collation: { locale: "en", strength: 2 } });

export const Category = mongoose.model("Category", schema);
