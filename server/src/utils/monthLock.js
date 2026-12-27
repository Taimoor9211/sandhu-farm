import { MonthClose } from "../models/MonthClose.js";
import { ApiError } from "./ApiError.js";
import { monthOf } from "./dates.js";

/** Entries in a closed month cannot be added, changed or removed until the owner reopens it. */
export async function assertOpen(...days) {
  for (const day of days.filter(Boolean)) {
    const closed = await MonthClose.exists({ month: monthOf(day) });
    if (closed) throw ApiError.conflict(`${monthOf(day)} is closed. Reopen it under Month close first.`);
  }
}
