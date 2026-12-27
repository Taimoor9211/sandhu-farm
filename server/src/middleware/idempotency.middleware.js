import { IdempotencyKey } from "../models/IdempotencyKey.js";

const WRITES = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/** A request with an Idempotency-Key header is done once; sending it again gets the first answer back. */
export async function idempotency(req, res, next) {
  const key = req.get("Idempotency-Key");
  if (!key || !WRITES.has(req.method) || key.length > 80) return next();
  try {
    const seen = await IdempotencyKey.findOne({ key }).lean();
    if (seen) return res.status(seen.status).set("Idempotent-Replay", "true").json(seen.body);
  } catch {
    return next();
  }
  const json = res.json.bind(res);
  res.json = (body) => {
    // only answers that settled the matter are kept; a failure of ours (5xx) may be tried again
    if (res.statusCode < 500) IdempotencyKey.create({ key, status: res.statusCode, body }).catch(() => {});
    return json(body);
  };
  next();
}
