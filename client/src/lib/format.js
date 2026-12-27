export const fmt = (n) => Math.round(n ?? 0).toLocaleString("en-PK");

let currency = "Rs";
export const setCurrency = (c) => {
  currency = c || "Rs";
};
export const rs = (n) => `${currency} ${fmt(n)}`;

export function compact(n) {
  const a = Math.abs(n);
  if (a >= 1e7) return `${(n / 1e7).toFixed(2).replace(/\.?0+$/, "")} Cr`;
  if (a >= 1e5) return `${(n / 1e5).toFixed(2).replace(/\.?0+$/, "")} Lac`;
  if (a >= 1e3) return `${(n / 1e3).toFixed(1).replace(/\.0$/, "")}k`;
  return String(Math.round(n));
}
/** A headline amount that fits a stat card: "Rs 2.45 Lac". */
export const rsShort = (n) => `${n < 0 ? "−" : ""}${currency} ${compact(Math.abs(n ?? 0))}`;

export const qtyText = (qty, unit) => (qty ? `${Number(qty.toFixed(2)).toLocaleString("en-PK")}${unit ? ` ${unit}` : ""}` : "");

export const pctChange = (current, previous) => (previous ? ((current - previous) / previous) * 100 : null);

export const METHOD_LABEL = { cash: "Cash", bank: "Bank", jazzcash: "JazzCash", easypaisa: "Easypaisa", cheque: "Cheque", credit: "Udhaar" };
export const ROLE_LABEL = { owner: "Owner", manager: "Manager", viewer: "Viewer" };

/** "1 entry", "12 entries". */
export const entries = (n) => `${n ?? 0} ${n === 1 ? "entry" : "entries"}`;
