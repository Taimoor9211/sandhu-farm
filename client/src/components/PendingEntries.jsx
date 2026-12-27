import { AlertTriangle, CloudUpload, Trash2 } from "lucide-react";
import { Card } from "@/components/Card";
import { CategoryIcon } from "@/components/Misc";
import { useData } from "@/context/DataContext";
import { relDay } from "@/lib/dates";
import { METHOD_LABEL, qtyText, rs } from "@/lib/format";
import { dropFailed, useQueue } from "@/lib/offlineQueue";

/**
 * Entries made offline that have not reached the server yet, and any the server refused when they arrived.
 * Shown on top of the entry lists so nothing typed offline seems to vanish. `category` limits it to one khaata.
 */
export function PendingEntries({ category }) {
  const { items, failed } = useQueue();
  const { categoryById } = useData();
  const mine = (q) => q.method === "POST" && (q.path === "/expenses" || /^\/workers\/[^/]+\/pay$/.test(q.path)) && (!category || q.body.category === category || (q.path !== "/expenses" && categoryById(category)?.kind === "salary"));
  const waiting = items.filter(mine);
  const refused = failed.filter((q) => !category || mine(q));
  if (!waiting.length && !refused.length) return null;

  const row = (q, bad) => {
    const b = q.body;
    const cat = categoryById(b.category) ?? (q.path.startsWith("/workers") ? { name: "Salaries", icon: "users", color: "plum" } : null);
    return (
      <li key={q.id} className="flex items-center gap-3 py-2.5">
        <CategoryIcon category={cat} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-semibold">
            {q.meta?.title ?? cat?.name ?? "Entry"}
            {b.item && <span className="font-normal text-muted-foreground"> · {b.item}</span>}
          </p>
          <p className="truncate text-[12px] text-muted-foreground">
            {b.date ? relDay(b.date) : ""}
            {b.qty ? ` · ${qtyText(b.qty, b.unit)}` : ""}
            {b.party ? ` · ${b.party}` : ""}
            {b.method ? ` · ${METHOD_LABEL[b.method]}` : ""}
          </p>
          {bad && <p className="mt-0.5 text-[12px] font-medium text-red-600">{q.error}</p>}
        </div>
        <span className="text-[14px] font-semibold tabular-nums">{rs(b.amount)}</span>
        {bad && (
          <button type="button" onClick={() => dropFailed(q.id)} aria-label="Remove this entry" className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-red-600">
            <Trash2 className="size-4" />
          </button>
        )}
      </li>
    );
  };

  return (
    <Card className="border-wheat-300/70 bg-wheat-50/60 p-4 dark:border-wheat-700/40 dark:bg-wheat-800/10">
      {waiting.length > 0 && (
        <>
          <p className="flex items-center gap-2 text-[13.5px] font-semibold text-wheat-800 dark:text-wheat-200">
            <CloudUpload className="size-4" /> Saved on this phone · syncs when online ({waiting.length})
          </p>
          <ul className="mt-1 divide-y divide-wheat-200/70 dark:divide-wheat-700/30">{waiting.map((q) => row(q, false))}</ul>
        </>
      )}
      {refused.length > 0 && (
        <>
          <p className="mt-2 flex items-center gap-2 text-[13.5px] font-semibold text-red-700 dark:text-red-300">
            <AlertTriangle className="size-4" /> Could not sync ({refused.length}) · add these again, then remove them
          </p>
          <ul className="mt-1 divide-y divide-wheat-200/70 dark:divide-wheat-700/30">{refused.map((q) => row(q, true))}</ul>
        </>
      )}
    </Card>
  );
}
