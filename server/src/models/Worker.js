import mongoose from "mongoose";
import { tenantPlugin } from "../utils/tenant.js";

/** Someone the farm pays every month: munshi, chowkidar, tractor driver, labour. */
const schema = new mongoose.Schema(
  {
    farmId: { type: mongoose.Schema.Types.ObjectId, required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, trim: true },
    cnic: { type: String, trim: true },
    role: { type: String, trim: true, default: "Labour" },
    salary: { type: Number, min: 0, default: 0 },
    joined: { type: String },
    active: { type: Boolean, default: true },
    note: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true },
);
schema.plugin(tenantPlugin);
schema.index({ farmId: 1, active: 1, name: 1 });

export const Worker = mongoose.model("Worker", schema);
