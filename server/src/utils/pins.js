import { User } from "../models/User.js";
import { ApiError } from "./ApiError.js";

export async function ensurePinAvailable(pin, exceptId, farmId) {
  const filter = { hasPin: true, ...(farmId && { farmId }) };
  if (exceptId) filter._id = { $ne: exceptId };
  const users = await User.find(filter).select("+pinHash");
  for (const user of users) {
    if (await user.checkPin(pin)) throw ApiError.conflict("That PIN is already used by another person");
  }
}

