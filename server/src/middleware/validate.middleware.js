import { ApiError } from "../utils/ApiError.js";

/** Validates body/query/params against zod schemas: validate({ body: schema }). Replaces them with the parsed values. */
export const validate = (schemas) => (req, _res, next) => {
  for (const part of ["params", "query", "body"]) {
    if (!schemas[part]) continue;
    const parsed = schemas[part].safeParse(req[part]);
    if (!parsed.success) {
      return next(ApiError.badRequest("Please check the highlighted fields", parsed.error.issues.map((i) => ({ field: i.path.join("."), message: i.message }))));
    }
    if (part === "query") Object.defineProperty(req, "query", { value: parsed.data, writable: true });
    else req[part] = parsed.data;
  }
  next();
};
