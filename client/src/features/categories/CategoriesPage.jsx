import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { BookOpenText, Plus } from "lucide-react";
import { Button } from "@/components/Button";
import { Badge, CategoryIcon, EmptyState, PageLoader, SearchInput } from "@/components/Misc";
import { FilterSection } from "@/components/FilterSection";
import { Page, PageHeader } from "@/components/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { dayShort, monthName, thisMonth } from "@/lib/dates";
import { qtyText, rs, rsShort, entries } from "@/lib/format";
import { colorOf } from "@/lib/palette";
import { CategoryDialog } from "./components/CategoryDialog";

/** One khaata as a card: this month, all time, how much was bought, when last. Clicking opens its whole history. */
function CategoryCard({ c, i, onOpen }) {
  const s = c.stats;
  const color = colorOf(c.color);
  const budgetUse = c.budget ? Math.min(100, (s.month / c.budget) * 100) : null;
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(i * 0.03, 0.3) }}
      className="glass-panel group relative flex flex-col overflow-hidden rounded-[22px] p-4 text-left outline-none transition hover:-translate-y-0.5 hover:shadow-[0_18px_34px_-22px_rgb(0_0_0/0.4)] focus-visible:ring-2 focus-visible:ring-fern-500/50"
    >
      <span className="absolute inset-x-0 top-0 h-1" style={{ background: color.solid }} />
      <div className="flex items-start gap-3">
        <CategoryIcon category={c} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold group-hover:text-fern-700 dark:group-hover:text-fern-300">{c.name}</p>
          <p className="truncate text-[12px] text-muted-foreground">
            {c.urdu && <span className="mr-1.5">{c.urdu}</span>}
            {c.unit ? `per ${c.unit}` : "amount only"}
          </p>
        </div>
        {s.due > 0 && <Badge tone="wheat">Udhaar</Badge>}
      </div>
      <div className="mt-4 flex items-end justify-between gap-2">
        <div>
          <p className="text-[11.5px] font-medium text-muted-foreground">This month</p>
          <p className="text-[22px] font-semibold tracking-[-0.02em] tabular-nums">{rs(s.month)}</p>
        </div>
        {c.unit && s.monthQty > 0 && <p className="pb-1 text-[12.5px] font-semibold text-muted-foreground tabular-nums">{qtyText(s.monthQty, c.unit)}</p>}
      </div>
      {budgetUse !== null && (
        <div className="mt-2">
          <span className="block h-1.5 overflow-hidden rounded-full bg-muted">
            <span className="block h-full rounded-full" style={{ width: `${budgetUse}%`, background: budgetUse >= 100 ? "var(--color-red-500)" : color.solid }} />
          </span>
          <p className="mt-1 text-[11.5px] text-muted-foreground">
            {budgetUse.toFixed(0)}% of {rsShort(c.budget)} budget
          </p>
        </div>
      )}
      <div className="mt-3 flex items-center justify-between border-t border-border/70 pt-3 text-[12px] text-muted-foreground">
        <span>
          All time <strong className="font-semibold text-foreground tabular-nums">{rsShort(s.total)}</strong> · {entries(s.count)}
        </span>
        <span>{s.last ? `Last ${dayShort(s.last)}` : "No entries yet"}</span>
      </div>
    </motion.button>
  );
}

/** Khaate: every kind of spending the farm keeps a separate account of, and the button to make a new one. */
export function CategoriesPage() {
  const { categories, loaded } = useData();
  const { canWrite } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const shown = categories.filter((c) => `${c.name} ${c.urdu ?? ""} ${c.description ?? ""}`.toLowerCase().includes(q.toLowerCase()));
  const monthTotal = categories.reduce((s, c) => s + c.stats.month, 0);

  return (
    <Page>
      <PageHeader
        title="Khaate"
        description={`${categories.length} khaate · ${rs(monthTotal)} spent in ${monthName(thisMonth())}. Open one to see everything ever written in it.`}
        actions={
          canWrite && (
            <Button size="md" onClick={() => setOpen(true)}>
              <Plus /> New khaata
            </Button>
          )
        }
      >
        <FilterSection
          search={<SearchInput value={q} onChange={setQ} placeholder="Find a khaata…" className="w-full min-w-0" />}
          canClear={Boolean(q)}
          onClear={() => setQ("")}
        />
      </PageHeader>
      {!loaded ? (
        <PageLoader />
      ) : shown.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {shown.map((c, i) => (
            <CategoryCard key={c._id} c={c} i={i} onOpen={() => navigate(`/categories/${c._id}`)} />
          ))}
          {canWrite && !q && (
            <button type="button" onClick={() => setOpen(true)} className="flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-[22px] border-2 border-dashed border-border text-muted-foreground transition hover:border-fern-400 hover:bg-fern-50/50 hover:text-fern-700 dark:hover:bg-fern-900/20">
              <Plus className="size-6" />
              <span className="text-[14px] font-semibold">Make a custom khaata</span>
              <span className="text-[12px]">Bhoosa, tubewell, bhains, anything</span>
            </button>
          )}
        </div>
      ) : (
        <EmptyState icon={BookOpenText} title="No khaata found" text={q ? "Try another word." : "Make your first khaata to start keeping hisaab."} />
      )}
      <CategoryDialog open={open} onOpenChange={setOpen} onSaved={(c) => navigate(`/categories/${c._id}`)} />
    </Page>
  );
}
