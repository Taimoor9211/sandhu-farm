import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const signToken = (user) => jwt.sign({ sub: String(user._id), role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpires });
export const verifyToken = (token) => jwt.verify(token, env.jwtSecret);
/** When a token stops working, in milliseconds since 1970. */
export const expiryOf = (token) => jwt.decode(token).exp * 1000;
