import mongoose from "mongoose";
import { tenantPlugin } from "../utils/tenant.js";

/** The farm's own details. There is only ever one of these. */
const schema = new mongoose.Schema(
  {
    farmId: { type: mongoose.Schema.Types.ObjectId, required: true },
    key: { type: String, default: "farm" },
    farmName: { type: String, default: "Sandhu Farm" },
    ownerName: String,
    phone: String,
    address: String,
    currency: { type: String, default: "Rs" },
  },
  { timestamps: true },
);
schema.plugin(tenantPlugin);
schema.index({ farmId: 1, key: 1 }, { unique: true });

export const Setting = mongoose.model("Setting", schema);
