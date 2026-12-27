import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { HandCoins, Store, Users, Wallet } from "lucide-react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { FilterSection } from "@/components/FilterSection";
import { Badge, EmptyState, PageLoader, PageState, SearchInput } from "@/components/Misc";
import { Page, PageHeader } from "@/components/PageHeader";
import { Segmented } from "@/components/Segmented";
import { StatCard, StatRow } from "@/components/StatCard";
import { useAuth } from "@/context/AuthContext";
import { useApi } from "@/hooks/useApi";
import { dayText } from "@/lib/dates";
import { rs, rsShort } from "@/lib/format";
import { ExpenseTable } from "../expenses/components/ExpenseTable";
import { PayDialog } from "../expenses/components/PayDialog";

/** One party's open entries, shown when their row is opened. */
function PartyEntries({ name }) {
  const { data, error, loading } = useApi("/expenses", { party: name, limit: 200 });
  if (!data) return <PageState error={loading ? null : error} />;
  return <ExpenseTable items={data.items} />;
}

/**
 * Payees, recorded purchases, payments, and outstanding balances.
 */
export function PartiesPage() {
  const { canWrite } = useAuth();
  const { data, loading, error } = useApi("/parties");
  const [searchParams, setSearchParams] = useSearchParams();
  const [show, setShow] = useState("due");
  const [q, setQ] = useState(() => searchParams.get("q") ?? "");
  const [open, setOpen] = useState(null);
  const [paying, setPaying] = useState(null);

  useEffect(() => {
    const search = searchParams.get("q") ?? "";
    setQ(search);
    setShow(search ? "all" : "due");
    setOpen(search || null);
  }, [searchParams]);

  if (!data && loading) return <PageLoader />;
  if (!data) return <PageState error={error} />;
  const all = data?.items ?? [];
  const owing = all.filter((p) => p.due > 0);
  const rows = (show === "due" ? owing : all).filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));
  const totalDue = owing.reduce((s, p) => s + p.due, 0);
  const clearFilters = () => {
    setShow("due");
    setQ("");
    setOpen(null);
    setSearchParams({}, { replace: true });
  };

  return (
    <Page>
      <PageHeader title="Payables" description="Review suppliers, payment history, and outstanding balances.">
        <FilterSection
          search={<SearchInput value={q} onChange={setQ} placeholder="Search payees…" className="w-full min-w-0" />}
          tabs={
            <Segmented
              stretch
              value={show}
              onChange={setShow}
              options={[
                { value: "due", label: "Owed money", count: owing.length },
                { value: "all", label: "All payees", count: all.length },
              ]}
            />
          }
          canClear={show !== "due" || Boolean(q)}
          onClear={clearFilters}
        />
      </PageHeader>

      <StatRow>
        <StatCard value={rsShort(totalDue)} label="Total amount due" note={rs(totalDue)} icon={HandCoins} tone="wheat" />
        <StatCard value={owing.length} label="Payees with balances" note={owing[0] ? `Largest: ${owing[0].name}` : "None"} icon={Users} tone="rose" delay={0.05} />
        <StatCard value={all.length} label="All payees" note="Suppliers and workers" icon={Store} tone="sky" delay={0.1} />
        <StatCard value={rsShort(all.reduce((s, p) => s + p.total, 0))} label="Recorded purchases" note="All time" icon={Wallet} tone="fern" delay={0.15} />
      </StatRow>

      <Card className="p-0">
        {rows.length ? (
          <ul className="divide-y divide-border">
            {rows.map((p) => {
              const pct = p.total ? (p.paid / p.total) * 100 : 100;
              return (
                <li key={p.name}>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4 sm:px-5">
                    <button type="button" onClick={() => setOpen(open === p.name ? null : p.name)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-expanded={open === p.name}>
                      <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-wheat-100 text-[14px] font-bold text-wheat-700 dark:bg-wheat-800/40 dark:text-wheat-200">{p.name.slice(0, 1).toUpperCase()}</span>
                      <span className="min-w-0">
                        <span className="block truncate text-[14.5px] font-semibold">{p.name}</span>
                        <span className="block truncate text-[12px] text-muted-foreground">
                          {p.categories.filter(Boolean).join(", ")} · {p.count} entries · last {dayText(p.last)}
                        </span>
                      </span>
                    </button>
                    <div className="w-40 max-sm:order-last max-sm:w-full">
                      <span className="block h-1.5 overflow-hidden rounded-full bg-muted">
                        <span className="block h-full rounded-full bg-fern-500" style={{ width: `${pct}%` }} />
                      </span>
                      <span className="mt-1 block text-[11.5px] text-muted-foreground tabular-nums">
                        {rsShort(p.paid)} paid of {rsShort(p.total)}
                      </span>
                    </div>
                    <div className="text-right">
                      {p.due > 0 ? <p className="text-[16px] font-semibold text-wheat-700 tabular-nums dark:text-wheat-300">{rs(p.due)}</p> : <Badge tone="fern">Clear</Badge>}
                      {p.due > 0 && <p className="text-[11.5px] text-muted-foreground">left to pay</p>}
                    </div>
                    {canWrite && p.due > 0 && (
                      <Button size="md" onClick={() => setPaying(p)}>
                        Pay
                      </Button>
                    )}
                  </div>
                  {open === p.name && (
                    <div className="border-t border-border bg-muted/20 p-3 sm:p-5">
                      <PartyEntries name={p.name} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState icon={HandCoins} title={q ? "No matching payees" : show === "due" ? "No outstanding balances" : "No payees yet"} text={q ? "Try a different search." : show === "due" ? "All balances are paid." : "Add a payee to an expense to see it here."} />
        )}
      </Card>
      <PayDialog open={!!paying} onOpenChange={(o) => !o && setPaying(null)} party={paying?.name} due={paying?.due} />
    </Page>
  );
}
