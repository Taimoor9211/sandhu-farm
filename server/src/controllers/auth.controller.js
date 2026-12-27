import { z } from "zod";
import { Category } from "../models/Category.js";
import { Setting } from "../models/Setting.js";
import { User } from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { DEFAULT_CATEGORIES } from "../utils/defaults.js";
import { ensurePinAvailable } from "../utils/pins.js";
import { expiryOf, signToken } from "../utils/tokens.js";

export const schemas = {
  login: z.object({
    email: z.string().trim().toLowerCase().email("Enter a valid email"),
    password: z.string().min(1, "Enter your password"),
  }),
  setup: z.object({
    name: z.string().trim().min(2, "Enter your name"),
    email: z.string().trim().toLowerCase().email("Enter a valid email"),
    password: z.string().min(8, "Use at least 8 characters"),
    pin: z.string().regex(/^\d{4}$/, "Use 4 digits"),
    farmName: z.string().trim().min(2).max(80).optional(),
  }),
  pinSetup: z.object({
    email: z.string().trim().toLowerCase().email("Enter a valid email"),
    password: z.string().min(1, "Enter your password"),
    pin: z.string().regex(/^\d{4}$/, "Use 4 digits"),
  }),
  profile: z.object({
    name: z.string().trim().min(2, "Enter your name").max(80).optional(),
    phone: z.union([z.string().trim().max(40), z.null()]).optional(),
    avatar: z.union([z.string().max(500_000).regex(/^data:image\/(?:png|jpeg|webp);base64,(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/), z.null()]).optional(),
  }).refine((profile) => Object.keys(profile).length > 0, "Add at least one profile detail"),
  setPin: z.object({ pin: z.string().regex(/^\d{4}$/, "Use 4 digits") }),
  unlock: z.object({ pin: z.string().regex(/^\d{4}$/, "Use 4 digits") }),
};

/** A sign-in: the token, when it stops working (10 hours from now) and who it is. */
const session = (user) => {
  const token = signToken(user);
  return { token, expiresAt: expiryOf(token), user: user.toPublic() };
};

/** Whether this is a brand-new install that still needs its owner. */
export const status = asyncHandler(async (_req, res) => {
  const [activeUsers, ownersWithoutPin] = await Promise.all([User.countDocuments({ active: true }), User.countDocuments({ active: true, role: "owner", hasPin: false })]);
  res.json({ needsSetup: activeUsers === 0, needsPinSetup: ownersWithoutPin > 0 });
});

/** Signs in an active person with their farm email and password. */
export const login = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select("+passwordHash +avatar");
  if (!user || !user.active || !(await user.checkPassword(req.body.password))) throw ApiError.unauthorized("That email or password is not right");
  user.lastLoginAt = new Date();
  await user.save();
  res.json(session(user));
});

/** First run only: makes the owner, the farm's details and the starting khaate. Refused once anyone exists. */
export const setup = asyncHandler(async (req, res) => {
  if ((await User.countDocuments()) > 0) throw ApiError.notFound();
  const { name, email, password, pin, farmName } = req.body;
  const user = new User({ name, email, role: "owner" });
  await user.setPassword(password);
  await user.setPin(pin);
  await user.save();
  await Setting.updateOne({ key: "farm" }, { $set: { farmName: farmName || "Sandhu Farm", ownerName: name } }, { upsert: true });
  if ((await Category.countDocuments()) === 0) await Category.insertMany(DEFAULT_CATEGORIES.map((c, order) => ({ ...c, order })));
  res.status(201).json(session(user));
});

/** One-time PIN enrollment for an existing farm whose owner has not set a PIN yet. */
export const pinSetup = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select("+passwordHash +pinHash +avatar");
  if (!user || !user.active || user.role !== "owner" || user.hasPin || !(await user.checkPassword(req.body.password))) throw ApiError.unauthorized("That owner email or password is not right");
  await ensurePinAvailable(req.body.pin, user._id);
  await user.setPin(req.body.pin);
  user.lastLoginAt = new Date();
  await user.save();
  res.json(session(user));
});

export const me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("+avatar");
  res.json(user.toPublic());
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("+avatar");
  if (!user) throw ApiError.notFound();
  if (req.body.name !== undefined) user.name = req.body.name;
  if (req.body.phone !== undefined) user.phone = req.body.phone || undefined;
  if (req.body.avatar !== undefined) user.avatar = req.body.avatar ?? undefined;
  await user.save();
  res.json(user.toPublic());
});

/**
 * Sets or changes the signed-in person's PIN. The active session was already authenticated by PIN.
 */
export const setPin = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("+pinHash +avatar");
  await ensurePinAvailable(req.body.pin, user._id);
  await user.setPin(req.body.pin);
  await user.save();
  res.json(user.toPublic());
});

const PIN_TRIES = 5;

/**
 * Opens the lock screen with the PIN. It does not lengthen the sign-in: the 10 hours still run from sign-in.
 * Five wrong PINs in a row end the session, and the PIN is needed again.
 */
export const unlock = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("+pinHash +pinFails");
  if (!user.hasPin) throw ApiError.badRequest("No PIN is set for this account");
  if (await user.checkPin(req.body.pin)) {
    user.pinFails = 0;
    await user.save();
    return res.json({ ok: true });
  }
  user.pinFails = (user.pinFails ?? 0) + 1;
  const left = PIN_TRIES - user.pinFails;
  if (left <= 0) user.pinFails = 0;
  await user.save();
  if (left <= 0) throw ApiError.unauthorized("Too many wrong PINs. Sign in with your email and password.");
  throw ApiError.badRequest(`That PIN is not right. ${left} ${left === 1 ? "try" : "tries"} left.`, [{ field: "pin", message: String(left) }]);
});
