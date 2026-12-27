export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
  static badRequest = (m = "Bad request", d) => new ApiError(400, m, d);
  static unauthorized = (m = "Please sign in") => new ApiError(401, m);
  static forbidden = (m = "You are not allowed to do that") => new ApiError(403, m);
  static notFound = (m = "Not found") => new ApiError(404, m);
  static tooMany = (m = "Too many tries", d) => new ApiError(429, m, d);
  static conflict = (m = "Already exists") => new ApiError(409, m);
}
