/* Days are kept as "YYYY-MM-DD" strings and months as "YYYY-MM": what the farm calls a day never moves with time zones. */

export const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const MONTH = /^\d{4}-\d{2}$/;

/** Today in Pakistan time, as "YYYY-MM-DD". */
export function today(tz = process.env.TZ_NAME || "Asia/Karachi") {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}
export const monthOf = (day) => day.slice(0, 7);

/** "2026-12" → "2026-11". */
export function shiftMonth(month, by) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}
/** The first and last day of a month, for range queries on the day strings. */
export const monthRange = (month) => ({ $gte: `${month}-01`, $lte: `${month}-31` });
