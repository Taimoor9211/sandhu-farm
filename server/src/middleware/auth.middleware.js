import { User } from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { inTenant } from "../utils/tenant.js";
import { verifyToken } from "../utils/tokens.js";

/** Requires `Authorization: Bearer <token>` and loads the signed-in person as `req.user`. */
export const authenticate = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw ApiError.unauthorized();
  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw ApiError.unauthorized("Your session has expired, please sign in again");
  }
  const user = await User.findById(payload.sub);
  if (!user || !user.active) throw ApiError.unauthorized("This account is not active");
  if (!user.farmId) throw ApiError.unauthorized("This account is not attached to a farm");
  req.user = user;
  return inTenant(user.farmId, () => next());
});

/**
 * What each role may do:
 *   owner    everything, including people and reopening a closed month
 *   manager  add and change entries, categories and workers, close a month
 *   viewer   only looks
 */
export const allow = (...roles) => (req, _res, next) => (roles.includes(req.user.role) ? next() : next(ApiError.forbidden()));
export const canWrite = allow("owner", "manager");
export const ownerOnly = allow("owner");
