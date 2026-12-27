import { z } from "zod";
import { Setting } from "../models/Setting.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const schema = z.object({
  farmName: z.string().trim().min(2).max(80).optional(),
  ownerName: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(40).optional(),
  address: z.string().trim().max(200).optional(),
  currency: z.string().trim().min(1).max(6).optional(),
});

const load = async () => (await Setting.findOne({ key: "farm" }).lean()) ?? { farmName: "Sandhu Farm", currency: "Rs" };

export const get = asyncHandler(async (_req, res) => res.json(await load()));

export const put = asyncHandler(async (req, res) => {
  await Setting.updateOne({ key: "farm" }, { $set: req.body }, { upsert: true });
  res.json(await load());
});
