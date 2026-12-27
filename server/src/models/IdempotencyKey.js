import mongoose from "mongoose";

/**
 * The answer given to a request that carried an Idempotency-Key, kept for two days. A phone that was offline sends
 * the same request again when it is back; if the server already did it, this returns the same answer instead of doing it twice.
 */
const schema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  status: { type: Number, required: true },
  body: mongoose.Schema.Types.Mixed,
  createdAt: { type: Date, default: Date.now, expires: 172800 },
});
export const IdempotencyKey = mongoose.model("IdempotencyKey", schema);
