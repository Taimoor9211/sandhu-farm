import { z } from "zod";
import { ROLES, User } from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ensurePinAvailable } from "../utils/pins.js";

export const schemas = {
  create: z.object({
    name: z.string().trim().min(2),
    email: z.string().trim().toLowerCase().email(),
    phone: z.string().trim().optional(),
    role: z.enum(ROLES),
    pin: z.string().regex(/^\d{4}$/, "Use 4 digits"),
    password: z.string().min(8, "Use at least 8 characters"),
  }),
  update: z.object({
    name: z.string().trim().min(2).optional(),
    phone: z.string().trim().optional(),
    role: z.enum(ROLES).optional(),
    active: z.boolean().optional(),
    pin: z.string().regex(/^\d{4}$/, "Use 4 digits").optional(),
    password: z.string().min(8, "Use at least 8 characters").optional(),
  }),
};

export const list = asyncHandler(async (_req, res) => {
  const users = await User.find().sort({ createdAt: 1 });
  res.json({ items: users.map((u) => u.toPublic()) });
});

export const create = asyncHandler(async (req, res) => {
  const { password, pin, ...rest } = req.body;
  await ensurePinAvailable(pin);
  const user = new User(rest);
  if (password) await user.setPassword(password);
  await user.setPin(pin);
  await user.save();
  res.status(201).json(user.toPublic());
});

/** The farm always keeps at least one active owner. */
async function keepsAnOwner(user, next) {
  const stillOwner = (next.role ?? user.role) === "owner" && (next.active ?? user.active);
  if (user.role !== "owner" || stillOwner) return;
  const others = await User.countDocuments({ _id: { $ne: user._id }, role: "owner", active: true });
  if (!others) throw ApiError.badRequest("The farm needs at least one active owner");
}

export const update = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound();
  const { password, pin, ...rest } = req.body;
  await keepsAnOwner(user, rest);
  user.set(rest);
  if (password) await user.setPassword(password);
  if (pin) {
    await ensurePinAvailable(pin, user._id);
    await user.setPin(pin);
  }
  await user.save();
  res.json(user.toPublic());
});

export const remove = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound();
  if (String(user._id) === String(req.user._id)) throw ApiError.badRequest("You cannot remove your own account");
  await keepsAnOwner(user, { active: false });
  await user.deleteOne();
  res.status(204).end();
});
