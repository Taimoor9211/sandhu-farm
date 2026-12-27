/* Days are "YYYY-MM-DD" and months "YYYY-MM", in local time. */

const pad = (n) => String(n).padStart(2, "0");
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => dayKey();
export const thisMonth = () => today().slice(0, 7);
export const parseDay = (k) => new Date(`${k}T12:00:00`);

export function shiftMonth(month, by) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + by, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}
export const monthName = (month, style = "long") => parseDay(`${month}-01`).toLocaleDateString("en-GB", { month: style, year: "numeric" });
export const monthShort = (month) => parseDay(`${month}-01`).toLocaleDateString("en-GB", { month: "short" });
export const dayText = (k) => (k ? parseDay(k).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "");
export const dayShort = (k) => (k ? parseDay(k).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "");
export const weekday = (k) => parseDay(k).toLocaleDateString("en-GB", { weekday: "long" });

/** "Today", "Yesterday" or the date. */
export function relDay(k) {
  if (k === today()) return "Today";
  const y = new Date();
  y.setDate(y.getDate() - 1);
  if (k === dayKey(y)) return "Yesterday";
  return dayText(k);
}
export const daysInMonth = (month) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m, 0).getDate();
};
