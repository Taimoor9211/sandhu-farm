import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Archive, ArrowLeft, CalendarClock, Download, HandCoins, Package, Pencil, Plus, Repeat, Wallet } from "lucide-react";
import { Button } from "@/components/Button";
import { Card, CardTitle } from "@/components/Card";
import { BarChart, ShareList } from "@/components/Charts";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { FilterSection } from "@/components/FilterSection";
import { TextInput } from "@/components/Field";
import { Badge, CategoryIcon, EmptyState, PageLoader, PageState } from "@/components/Misc";
import { Page, PageHeader } from "@/components/PageHeader";
import { Segmented } from "@/components/Segmented";
import { StatCard, StatRow } from "@/components/StatCard";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { useEntry } from "@/context/EntryContext";
import { PendingEntries } from "@/components/PendingEntries";
import { useApi } from "@/hooks/useApi";
import { api } from "@/lib/api";
import { send } from "@/lib/offlineQueue";
import { downloadCsv } from "@/lib/csv";
import { dayText, monthName, monthShort, thisMonth, today } from "@/lib/dates";
import { METHOD_LABEL, qtyText, rs, rsShort, entries as entriesText } from "@/lib/format";
import { colorOf } from "@/lib/palette";
import { ExpenseTable } from "../expenses/components/ExpenseTable";
import { PayDialog } from "../expenses/components/PayDialog";
import { CategoryDialog } from "./components/CategoryDialog";

/** The period the page looks at, as from/to days (empty = all time). */
function rangeOf(period, from, to) {
  const m = thisMonth();
  if (period === "month") return { from: `${m}-01`, to: today() };
  if (period === "year") return { from: `${m.slice(0, 4)}-01-01`, to: today() };
  if (period === "custom") return { from: from || undefined, to: to || undefined };
  return {};
}

/**
 * One khaata, everything about it: how much it cost, how much was bought and at what rate, how often
 * it is bought, from whom, each month of the last year, and every entry ever written in it.
 */
export function CategoryDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { canWrite } = useAuth();
  const { openEntry } = useEntry();
  const { changed } = useData();
  const [period, setPeriod] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [limit, setLimit] = useState(100);
  const [editing, setEditing] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [paying, setPaying] = useState(null);

  const range = rangeOf(period, from, to);
  const summary = useApi(`/categories/${id}/summary`, range);
  const entries = useApi("/expenses", { category: id, ...range, limit });

  if (summary.error?.status === 404 || summary.error?.status === 400)
    return (
      <Page>
        <EmptyState icon={Package} title="This khaata does not exist" action={<Button size="md" onClick={() => navigate("/categories")}>Back to khaate</Button>} />
      </Page>
    );
  if (!summary.data) return <PageState error={summary.loading ? null : summary.error} />;

  const { category: c, totals: t, series, parties, thisMonth: now } = summary.data;
  const color = colorOf(c.color);
  const unit = c.unit;

  const exportCsv = async () => {
    const all = await api.get("/expenses", { category: id, ...range, limit: 1000 });
    downloadCsv(
      `${c.name}-hisaab`,
      ["Date", "Item", "Qty", "Unit", "Rate", "Amount", "Paid", "Due", "Party", "Paid by", "Note"],
      all.items.map((e) => [e.date, e.item, e.qty, e.unit, e.rate, e.amount, e.paid, e.amount - e.paid, e.party, METHOD_LABEL[e.method], e.note]),
    );
  };
  const archive = async () => {
    const res = await send("DELETE", `/categories/${id}`, undefined, { kind: "category", title: `Archive ${c.name}` });
    toast.success(res?.queued ? `${c.name} will be archived when online` : res?.archived ? `${c.name} archived; its history is kept` : `${c.name} removed`);
    changed();
    navigate("/categories");
  };

  return (
    <Page>
      <PageHeader
        crumbs={["Hisaab", "Khaate", c.name]}
        title={
          <span className="flex items-center gap-3">
            <CategoryIcon category={c} size="lg" />
            <span className="min-w-0">
              {c.name}
              {c.urdu && <span className="ml-2 text-[17px] font-medium sm:text-[20px] text-muted-foreground">{c.urdu}</span>}
              {c.archived && (
                <Badge tone="muted" className="ml-2 align-middle">
                  Archived
                </Badge>
              )}
            </span>
          </span>
        }
        description={c.description}
        actions={
          <>
            <Button variant="outline" size="md" asChild>
              <Link to="/categories">
                <ArrowLeft /> Khaate
              </Link>
            </Button>
            <Button variant="outline" size="md" onClick={exportCsv} disabled={!t.count}>
              <Download /> CSV
            </Button>
            {canWrite && (
              <>
                <Button variant="outline" size="md" onClick={() => setEditing(true)}>
                  <Pencil /> Edit
                </Button>
                {c.kind !== "salary" && (
                  <Button variant="outline" size="md" onClick={() => setArchiving(true)} aria-label="Archive khaata">
                    <Archive />
                  </Button>
                )}
                <Button size="md" onClick={() => openEntry({ category: id })}>
                  <Plus /> Add to {c.name}
                </Button>
              </>
            )}
          </>
        }
      >
        <FilterSection
          filters={
            period === "custom" && (
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <TextInput type="date" value={from} max={to || today()} onChange={(e) => setFrom(e.target.value)} className="h-10 min-w-0 flex-1 rounded-full" aria-label="From" />
                <span className="shrink-0 text-muted-foreground">to</span>
                <TextInput type="date" value={to} min={from} max={today()} onChange={(e) => setTo(e.target.value)} className="h-10 min-w-0 flex-1 rounded-full" aria-label="To" />
              </div>
            )
          }
          filtersClassName={period === "custom" ? "flex-1 basis-[20rem]" : undefined}
          tabs={
            <Segmented
              stretch
              value={period}
              onChange={setPeriod}
              options={[
                { value: "all", label: "All time" },
                { value: "month", label: "This month" },
                { value: "year", label: "This year" },
                { value: "custom", label: "Dates" },
              ]}
            />
          }
          canClear={period !== "all" || Boolean(from || to)}
          onClear={() => {
            setPeriod("all");
            setFrom("");
            setTo("");
            setLimit(100);
          }}
        />
      </PageHeader>

      <StatRow>
        <StatCard value={rsShort(t.total)} label={period === "all" ? "Spent, all time" : "Spent in this period"} note={`${entriesText(t.count)}${t.first ? ` since ${dayText(t.first)}` : ""}`} icon={Wallet} tone="fern" />
        {unit ? (
          <StatCard value={qtyText(t.qty, unit) || `0 ${unit}`} label={`Total ${unit} bought`} note={t.avgRate ? `Average ${rs(t.avgRate)} per ${unit}` : "Add quantity to see rates"} icon={Package} tone="wheat" delay={0.05} />
        ) : (
          <StatCard value={rsShort(now.total)} label={`In ${monthName(thisMonth())}`} note={c.budget ? `Budget ${rs(c.budget)}` : "This month so far"} icon={Package} tone="wheat" delay={0.05} />
        )}
        <StatCard
          value={t.avgGap ? `${Math.round(t.avgGap)} days` : "—"}
          label="Bought every"
          note={t.last ? `Last: ${dayText(t.last)}${t.sinceLast !== null ? ` (${t.sinceLast === 0 ? "today" : t.sinceLast === 1 ? "yesterday" : `${t.sinceLast} days ago`})` : ""}` : "No entries yet"}
          icon={Repeat}
          tone="sky"
          delay={0.1}
        />
        <StatCard value={rsShort(t.due)} label="Udhaar left" note={t.due ? "Open entries below" : "Nothing owed"} icon={HandCoins} tone={t.due ? "rose" : "plum"} delay={0.15} />
      </StatRow>

      {unit && t.minRate !== null && t.maxRate !== null && t.qty > 0 && (
        <p className="-mt-2 text-[13px] text-muted-foreground">
          Rate has ranged from <strong className="text-foreground">{rs(t.minRate)}</strong> to <strong className="text-foreground">{rs(t.maxRate)}</strong> per {unit}. This month: {qtyText(now.qty, unit) || `0 ${unit}`} for {rs(now.total)}.
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardTitle title="Last 12 months" hint={`What ${c.name} cost each month`} />
          <BarChart data={series.map((s) => ({ key: s.month, label: monthShort(s.month), value: s.total, tip: `${monthName(s.month)}${unit && s.qty ? ` · ${qtyText(s.qty, unit)}` : ""} · ${entriesText(s.count)}` }))} height={210} />
        </Card>
        <Card>
          <CardTitle title="Bought from" hint="Parties in this khaata, by amount" />
          <ShareList
            rows={parties.map((p) => ({
              key: p._id,
              label: p._id,
              value: p.total,
              color: color.solid,
              sub: p.due > 0 ? `${rsShort(p.due)} due` : undefined,
            }))}
            total={t.total}
            empty="No party names written yet"
            onPick={canWrite ? (r) => { const p = parties.find((x) => x._id === r.key); if (p.due > 0) setPaying({ party: p._id, due: p.due }); } : undefined}
          />
        </Card>
      </div>

      <PendingEntries category={id} />

      <Card className="p-3 sm:p-5">
        <CardTitle title="Every entry" hint={entries.data ? `${entriesText(entries.data.total)} · ${rs(entries.data.sum.total)}` : undefined} action={<CalendarClock className="size-4 text-muted-foreground" />} />
        {entries.data?.items.length ? (
          <>
            <ExpenseTable items={entries.data.items} showCategory={false} />
            {entries.data.total > entries.data.items.length && (
              <div className="mt-4 flex justify-center">
                <Button variant="outline" size="md" onClick={() => setLimit(limit + 100)}>
                  Show more
                </Button>
              </div>
            )}
          </>
        ) : entries.loading ? (
          <PageLoader />
        ) : (
          <EmptyState icon={Package} title={`Nothing in ${c.name} yet`} text="Every bori, litre or payment you add here shows up in this list." action={canWrite && <Button size="md" onClick={() => openEntry({ category: id })}><Plus /> Add first entry</Button>} />
        )}
      </Card>

      <CategoryDialog open={editing} onOpenChange={setEditing} editing={c} onSaved={() => summary.reload()} />
      <ConfirmDialog open={archiving} onOpenChange={setArchiving} title={`Archive ${c.name}?`} text="It stops showing in the khaate list and the add form. Its entries stay in every report. If it has no entries it is removed." confirm="Archive" onConfirm={archive} />
      <PayDialog open={!!paying} onOpenChange={(o) => !o && setPaying(null)} party={paying?.party} due={paying?.due} />
    </Page>
  );
}
