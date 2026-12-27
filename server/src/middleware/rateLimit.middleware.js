import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";

const make = (windowMs, limit, message) =>
  rateLimit({ windowMs, limit: env.isTest ? 10_000 : limit, standardHeaders: "draft-7", legacyHeaders: false, message: { error: message } });

export const apiLimiter = make(60_000, 600, "Too many requests, slow down");
export const loginLimiter = make(15 * 60_000, 30, "Too many sign-in attempts, try again in a few minutes");
