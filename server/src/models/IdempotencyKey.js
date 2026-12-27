import mongoose from "mongoose";
import { tenantPlugin } from "../utils/tenant.js";

/**
 * The answer given to a request that carried an Idempotency-Key, kept for two days. A phone that was offline sends
 * the same request again when it is back; if the server already did it, this returns the same answer instead of doing it twice.
 */
const schema = new mongoose.Schema(
  {
    farmId: { type: mongoose.Schema.Types.ObjectId, required: true },
    key: { type: String, required: true },
    status: { type: Number, required: true },
    body: mongoose.Schema.Types.Mixed,
    createdAt: { type: Date, default: Date.now, expires: 172800 },
  },
);
schema.plugin(tenantPlugin);
schema.index({ farmId: 1, key: 1 }, { unique: true });
export const IdempotencyKey = mongoose.model("IdempotencyKey", schema);
