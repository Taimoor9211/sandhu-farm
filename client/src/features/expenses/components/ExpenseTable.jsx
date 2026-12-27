import { Fragment, useState } from "react";
import { HandCoins, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Badge, CategoryIcon } from "@/components/Misc";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { useEntry } from "@/context/EntryContext";
import { send } from "@/lib/offlineQueue";
import { relDay, weekday } from "@/lib/dates";
import { METHOD_LABEL, qtyText, rs } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PayDialog } from "./PayDialog";

function RowMenu({ entry, onPay, onDelete }) {
  const { openEntry } = useEntry();
  const item = "flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] outline-none data-highlighted:bg-muted";
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="grid size-8 place-items-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-fern-500/40" aria-label="Entry actions">
        <MoreHorizontal className="size-4" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={4} className="z-50 w-44 rounded-xl border border-border bg-popover p-1 shadow-xl">
          <DropdownMenu.Item className={item} onSelect={() => openEntry({}, entry)}>
            <Pencil className="size-4" /> Edit
          </DropdownMenu.Item>
          {entry.amount > entry.paid && (
            <DropdownMenu.Item className={item} onSelect={onPay}>
              <HandCoins className="size-4" /> Record payment
            </DropdownMenu.Item>
          )}
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item className={cn(item, "text-red-600")} onSelect={onDelete}>
            <Trash2 className="size-4" /> Delete
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/**
 * Entries grouped by day, with each day's total. `showCategory` is off on a category page,
 * where every row uses the same category.
 */
export function ExpenseTable({ items, showCategory = true }) {
  const { canWrite } = useAuth();
  const { changed } = useData();
  const [paying, setPaying] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const days = [];
  for (const e of items) {
    const last = days.at(-1);
    if (last?.date === e.date) last.items.push(e);
    else days.push({ date: e.date, items: [e] });
  }

  const remove = async () => {
    try {
      const res = await send("DELETE", `/expenses/${deleting._id}`, undefined, { kind: "delete", title: "Delete entry" });
      toast.success(res?.queued ? "Delete saved; it syncs when you are online" : "Entry deleted");
      changed();
    } catch (err) {
      toast.error(err.message);
      throw err;
    }
  };

  const methodBadge = (e) => {
    const due = e.amount - e.paid;
    if (e.method !== "credit") return <Badge>{METHOD_LABEL[e.method]}</Badge>;
    return due > 0 ? <Badge tone="wheat">Due · {rs(due)} remaining</Badge> : <Badge tone="fern">Credit · settled</Badge>;
  };

  return (
    <div>
      {/* phones: one card per entry, grouped under its day */}
      <div className="space-y-4 md:hidden">
        {days.map((d) => (
          <section key={d.date}>
            <div className="flex items-baseline justify-between px-1 pb-1.5 text-[12.5px] font-semibold">
              <span>
                {relDay(d.date)} <span className="font-normal text-muted-foreground">· {weekday(d.date)}</span>
              </span>
              <span className="tabular-nums">{rs(d.items.reduce((s, e) => s + e.amount, 0))}</span>
            </div>
            <ul className="divide-y divide-border/60 rounded-2xl border border-border/70 bg-card/60">
              {d.items.map((e) => (
                <li key={e._id} className="flex items-start gap-3 px-3 py-3">
                  {showCategory && <CategoryIcon category={e.category} size="sm" />}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      {showCategory ? (
                        <Link to={`/categories/${e.category?._id}`} className="min-w-0 truncate text-[14px] font-semibold">
                          {e.category?.name ?? "—"}
                        </Link>
                      ) : (
                        <span className="min-w-0 truncate text-[14px] font-semibold">{e.item || e.category?.name}</span>
                      )}
                      <span className="shrink-0 text-[14.5px] font-bold tabular-nums">{rs(e.amount)}</span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[12.5px] text-muted-foreground">
                      {[showCategory && e.item, e.qty ? `${qtyText(e.qty, e.unit)}${e.rate ? ` × ${rs(e.rate)}` : ""}` : null, e.salaryType && `${e.salaryType} · ${e.salaryMonth}`, e.party, e.note].filter(Boolean).join(" · ")}
                    </p>
                    <div className="mt-1.5">{methodBadge(e)}</div>
                  </div>
                  {canWrite && (
                    <div className="-mr-1.5 -mt-1">
                      <RowMenu entry={e} onPay={() => setPaying(e)} onDelete={() => setDeleting(e)} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className="hidden overflow-x-auto md:block">
      <table className="w-full min-w-[720px] text-[13.5px]">
        <thead>
          <tr className="border-b border-border text-left text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
            <th className="py-2.5 pr-3 pl-1 font-semibold">{showCategory ? "Category / item" : "Item"}</th>
            <th className="px-3 py-2.5 font-semibold">Qty × rate</th>
            <th className="px-3 py-2.5 font-semibold">Party</th>
            <th className="px-3 py-2.5 font-semibold">Paid by</th>
            <th className="px-3 py-2.5 text-right font-semibold">Amount</th>
            <th className="w-10" />
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <Fragment key={d.date}>
              <tr className="bg-muted/50">
                <td colSpan={4} className="py-2 pl-1 text-[12.5px] font-semibold">
                  {relDay(d.date)} <span className="font-normal text-muted-foreground">· {weekday(d.date)}</span>
                </td>
                <td className="px-3 py-2 text-right text-[12.5px] font-semibold tabular-nums">{rs(d.items.reduce((s, e) => s + e.amount, 0))}</td>
                <td />
              </tr>
              {d.items.map((e) => {
                const due = e.amount - e.paid;
                return (
                  <tr key={e._id} className="border-b border-border/60 last:border-0 hover:bg-muted/30">
                    <td className="py-2.5 pr-3 pl-1">
                      <div className="flex items-center gap-2.5">
                        {showCategory && <CategoryIcon category={e.category} size="sm" />}
                        <div className="min-w-0">
                          {showCategory ? (
                            <Link to={`/categories/${e.category?._id}`} className="block truncate font-semibold hover:text-fern-700 hover:underline dark:hover:text-fern-300">
                              {e.category?.name ?? "—"}
                            </Link>
                          ) : (
                            <span className="block truncate font-semibold">{e.item || e.category?.name}</span>
                          )}
                          <span className="block max-w-[260px] truncate text-[12px] text-muted-foreground">
                            {showCategory ? e.item : null}
                            {e.salaryType && <> {e.salaryType} · {e.salaryMonth}</>}
                            {e.note && <span title={e.note}> {showCategory && (e.item || e.salaryType) ? "·" : ""} {e.note}</span>}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-muted-foreground tabular-nums">{e.qty ? `${qtyText(e.qty, e.unit)}${e.rate ? ` × ${rs(e.rate)}` : ""}` : "—"}</td>
                    <td className="max-w-[180px] truncate px-3 py-2.5">{e.party || <span className="text-muted-foreground">—</span>}</td>
                    <td className="px-3 py-2.5">
                      {e.method === "credit" ? (
                        due > 0 ? (
                          <Badge tone="wheat">Due · {rs(due)} remaining</Badge>
                        ) : (
                          <Badge tone="fern">Credit · settled</Badge>
                        )
                      ) : (
                        <Badge>{METHOD_LABEL[e.method]}</Badge>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold whitespace-nowrap tabular-nums">{rs(e.amount)}</td>
                    <td className="py-2.5 text-right">{canWrite && <RowMenu entry={e} onPay={() => setPaying(e)} onDelete={() => setDeleting(e)} />}</td>
                  </tr>
                );
              })}
            </Fragment>
          ))}
        </tbody>
      </table>
      </div>
      <PayDialog open={!!paying} onOpenChange={(o) => !o && setPaying(null)} entry={paying} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this entry?"
        text={deleting ? `${rs(deleting.amount)} in ${deleting.category?.name} on ${deleting.date}. This cannot be undone.` : ""}
        onConfirm={remove}
      />
    </div>
  );
}
