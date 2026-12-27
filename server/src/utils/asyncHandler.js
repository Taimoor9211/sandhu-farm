/** Lets route handlers be async and throw; Express 5 forwards rejections, this keeps older call sites working too. */
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
