import mongoose from "mongoose";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

export const notFound = (req, _res, next) => next(ApiError.notFound(`No route for ${req.method} ${req.originalUrl}`));

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let status = err.status ?? 500;
  let message = err.message;
  let details = err.details;
  if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = "Please check the highlighted fields";
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid ${err.path}`;
  } else if (err.code === 11000) {
    status = 409;
    message = `That ${Object.keys(err.keyPattern ?? {})[0] ?? "value"} is already in use`;
    details = [{ field: Object.keys(err.keyPattern ?? {})[0], message: "duplicate" }];
  } else if (err.type === "entity.parse.failed") {
    status = 400;
    message = "The request body is not valid JSON";
  }
  if (status >= 500) {
    console.error(err);
    if (env.isProd) message = "Something went wrong on our side";
  }
  res.status(status).json({ error: message, ...(details && { details }) });
}
