import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Download, NotebookPen, Plus, Receipt, Scale, Wallet } from "lucide-react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { FilterSection } from "@/components/FilterSection";
import { SelectInput } from "@/components/Select";
import { EmptyState, MonthPicker, PageLoader, PageState, SearchInput } from "@/components/Misc";
import { Page, PageHeader } from "@/components/PageHeader";
import { Segmented } from "@/components/Segmented";
import { StatCard, StatRow } from "@/components/StatCard";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { useEntry } from "@/context/EntryContext";
import { PendingEntries } from "@/components/PendingEntries";
import { useApi } from "@/hooks/useApi";
import { api } from "@/lib/api";
import { downloadCsv } from "@/lib/csv";
import { monthName, thisMonth } from "@/lib/dates";
import { METHOD_LABEL, fmt, rs, rsShort } from "@/lib/format";
import { ExpenseTable } from "./components/ExpenseTable";

const PAGE = 100;

/** Rozana kharcha: every entry, day by day, with filters for the month, khaata, how it was paid and a search. */
export function ExpensesPage() {
  const { categories } = useData();
  const { canWrite } = useAuth();
  const { openEntry } = useEntry();
  const [searchParams, setSearchParams] = useSearchParams();
  const [scope, setScope] = useState(() => (searchParams.get("scope") === "all" ? "all" : "month"));
  const [month, setMonth] = useState(thisMonth());
  const [category, setCategory] = useState("");
  const [method, setMethod] = useState("");
  const [q, setQ] = useState(() => searchParams.get("q") ?? "");
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    setQ(searchParams.get("q") ?? "");
    setScope(searchParams.get("scope") === "all" ? "all" : "month");
  }, [searchParams]);
  useEffect(() => {
    const t = setTimeout(() => setSearch(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => setLimit(PAGE), [scope, month, category, method, search]);

  const params = { month: scope === "month" ? month : undefined, due: scope === "due" ? "true" : undefined, category: category || undefined, method: method || undefined, q: search || undefined, limit };
  const { data, loading, error } = useApi("/expenses", params);

  const exportCsv = async () => {
    const all = await api.get("/expenses", { ...params, limit: 1000 });
    downloadCsv(
      `kharcha-${scope === "month" ? month : scope}`,
      ["Date", "Khaata", "Item", "Qty", "Unit", "Rate", "Amount", "Paid", "Due", "Party", "Paid by", "Note"],
      all.items.map((e) => [e.date, e.category?.name, e.item, e.qty, e.unit, e.rate, e.amount, e.paid, e.amount - e.paid, e.party, METHOD_LABEL[e.method], e.note]),
    );
  };

  const clearFilters = () => {
    setScope("month");
    setMonth(thisMonth());
    setCategory("");
    setMethod("");
    setQ("");
    setSearch("");
    setLimit(PAGE);
    setSearchParams({}, { replace: true });
  };
  const canClear = scope !== "month" || month !== thisMonth() || Boolean(category || method || q.trim());

  const sum = data?.sum ?? { total: 0, due: 0 };
  return (
    <Page>
      <PageHeader
        title="Rozana kharcha"
        description="Every entry, day by day. Tap a khaata name to open its whole history."
        actions={
          <>
            <Button variant="outline" size="md" onClick={exportCsv} disabled={!data?.total} className="max-sm:h-9 max-sm:px-3 max-sm:text-[13px]">
              <Download /> Export CSV
            </Button>
            {canWrite && (
              <Button size="md" className="max-md:hidden" onClick={() => openEntry({ category: category || undefined })}>
                <Plus /> Add kharcha
              </Button>
            )}
          </>
        }
      >
        <FilterSection
          search={<SearchInput value={q} onChange={setQ} placeholder="Search item, party, note…" className="w-full min-w-0" />}
          filters={
            <div className="grid w-full min-w-0 grid-cols-2 items-center gap-2 sm:flex sm:w-auto sm:flex-wrap">
              {scope === "month" && <MonthPicker value={month} onChange={setMonth} className="col-span-2 w-full justify-between sm:w-[11.5rem]" />}
              <SelectInput value={category} onValueChange={setCategory} className="h-10 w-full min-w-0 rounded-full bg-card/80 sm:w-44">
                <option value="">All khaate</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </SelectInput>
              <SelectInput value={method} onValueChange={setMethod} className="h-10 w-full min-w-0 rounded-full bg-card/80 sm:w-36">
                <option value="">Any payment</option>
                {Object.entries(METHOD_LABEL).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </SelectInput>
            </div>
          }
          filtersClassName="sm:w-auto"
          twoRows
          tabs={
            <Segmented
              stretch
              value={scope}
              onChange={setScope}
              options={[
                { value: "month", label: "By month" },
                { value: "all", label: "All time" },
                { value: "due", label: "Udhaar left" },
              ]}
            />
          }
          canClear={canClear}
          onClear={clearFilters}
        />
      </PageHeader>

      <StatRow>
        <StatCard value={rsShort(sum.total)} label={scope === "month" ? `Spent in ${monthName(month)}` : "Total of these entries"} note={rs(sum.total)} icon={Wallet} tone="fern" />
        <StatCard value={fmt(data?.total ?? 0)} label="Entries" note={category ? categories.find((c) => c._id === category)?.name : "All khaate"} icon={Receipt} tone="sky" delay={0.05} />
        <StatCard value={rsShort(sum.paid ?? 0)} label="Paid already" note="Cash, bank and wallets" icon={Scale} tone="plum" delay={0.1} />
        <StatCard value={rsShort(sum.due)} label="Udhaar left" note={sum.due ? "Still to pay parties" : "Nothing owed"} icon={NotebookPen} tone="wheat" delay={0.15} />
      </StatRow>

      <PendingEntries category={category || undefined} />

      <Card className="p-3 sm:p-5">
        {!data && loading ? (
          <PageLoader />
        ) : !data ? (
          <PageState error={error} />
        ) : data?.items.length ? (
          <>
            <ExpenseTable items={data.items} />
            {data.total > data.items.length && (
              <div className="mt-4 flex justify-center">
                <Button variant="outline" size="md" onClick={() => setLimit(limit + PAGE)} disabled={loading}>
                  Show more ({data.total - data.items.length} left)
                </Button>
              </div>
            )}
          </>
        ) : (
          <EmptyState
            icon={NotebookPen}
            title="No entries here"
            text={search || category || method ? "Nothing matches these filters." : "Add the first kharcha of this month: khal, diesel, bijli, anything."}
            action={canWrite && <Button size="md" onClick={() => openEntry()}><Plus /> Add kharcha</Button>}
          />
        )}
      </Card>
    </Page>
  );
}
