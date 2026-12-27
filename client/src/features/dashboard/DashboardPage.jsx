import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CalendarDays, HandCoins, Plus, Sprout, Users, Wallet } from "lucide-react";
import { Button } from "@/components/Button";
import { Card, CardTitle } from "@/components/Card";
import { BarChart, ShareList } from "@/components/Charts";
import { CategoryIcon, EmptyState, PageState } from "@/components/Misc";
import { Page } from "@/components/PageHeader";
import { StatCard, StatRow } from "@/components/StatCard";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { useEntry } from "@/context/EntryContext";
import { useApi } from "@/hooks/useApi";
import { monthName, monthShort, relDay } from "@/lib/dates";
import { METHOD_LABEL, pctChange, qtyText, rs, rsShort, entries } from "@/lib/format";
import { colorOf } from "@/lib/palette";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Subah bakhair" : h < 17 ? "Assalam o Alaikum" : "Shaam bakhair";
}

/** The first screen: today, this month against last, udhaar, six months of spending, where the money went and the latest entries. */
export function DashboardPage() {
  const navigate = useNavigate();
  const { user, canWrite } = useAuth();
  const { categories, settings } = useData();
  const { openEntry } = useEntry();
  const { data, error, loading } = useApi("/reports/dashboard");
  if (!data) return <PageState error={loading ? null : error} />;
  const r = data.report;
  const change = pctChange(r.total, r.prevTotal);
  // quick-add: the khaate used most this month first
  const quick = [...categories].sort((a, b) => b.stats.month - a.stats.month || b.stats.count - a.stats.count).slice(0, 6);

  return (
    <Page>
      <section className="relative overflow-hidden rounded-[28px] bg-hero p-6 text-white sm:p-8">
        <Sprout className="pointer-events-none absolute -right-6 -bottom-8 size-56 text-white/[0.07]" strokeWidth={1.2} />
        <p className="text-[13px] font-medium text-white/70">
          {greeting()}, {user.name.split(" ")[0]}
        </p>
        <h1 className="mt-1 text-[28px] leading-tight font-bold tracking-[-0.03em] sm:text-[34px]">{settings.farmName}</h1>
        <p className="mt-2 max-w-xl text-[14px] text-white/75">
          {monthName(r.month)}: <strong className="text-white">{rs(r.total)}</strong> spent in {entries(r.count)}
          {change !== null && (
            <>
              , {Math.abs(change).toFixed(0)}% {change > 0 ? "more" : "less"} than last month
            </>
          )}
          .
        </p>
        {canWrite && (
          <div className="mt-5 flex flex-wrap gap-2">
            {quick.map((c) => (
              <button key={c._id} type="button" onClick={() => openEntry({ category: c._id })} className="flex h-9 items-center gap-2 rounded-full bg-white/12 px-3.5 text-[13px] font-semibold backdrop-blur transition hover:bg-white/20">
                <Plus className="size-3.5" /> {c.name}
              </button>
            ))}
            <Link to="/categories" className="flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-wheat-200 hover:text-white">
              All khaate <ArrowRight className="size-3.5" />
            </Link>
          </div>
        )}
      </section>

      <StatRow>
        <StatCard value={rsShort(data.todayTotal)} label="Spent today" note={entries(data.todayCount)} icon={CalendarDays} tone="sky" onClick={() => navigate("/expenses")} />
        <StatCard value={rsShort(r.total)} label={`This month · ${monthName(r.month, "short")}`} change={change} icon={Wallet} tone="fern" delay={0.05} onClick={() => navigate("/expenses")} />
        <StatCard value={rsShort(r.dueAll)} label="Udhaar left" note={r.dueAll ? "Owed to parties" : "Nothing owed"} icon={HandCoins} tone="wheat" delay={0.1} onClick={() => navigate("/parties")} />
        <StatCard value={rsShort(r.salaries)} label="Salaries this month" note="Salary, advance, bonus" icon={Users} tone="plum" delay={0.15} onClick={() => navigate("/workers")} />
      </StatRow>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardTitle title="Last 6 months" hint="Total kharcha each month" />
          <BarChart data={data.series.map((s) => ({ key: s.month, label: monthShort(s.month), value: s.total, tip: monthName(s.month) }))} height={220} />
        </Card>
        <Card>
          <CardTitle
            title="Where the money went"
            hint={monthName(r.month)}
            action={
              <Link to="/expenses" className="text-[12.5px] font-semibold text-fern-700 hover:underline dark:text-fern-300">
                All entries
              </Link>
            }
          />
          <ShareList
            rows={r.byCategory.slice(0, 7).map((c) => ({ key: c.category, label: c.name, value: c.total, color: colorOf(c.color).solid, icon: <CategoryIcon category={c} size="sm" />, sub: qtyText(c.qty, c.unit) || undefined }))}
            total={r.total}
            onPick={(row) => navigate(`/categories/${row.key}`)}
            empty="Nothing spent this month yet"
          />
        </Card>
      </div>

      <Card className="p-3 sm:p-5">
        <CardTitle
          title="Latest entries"
          action={
            <Button variant="outline" size="sm" onClick={() => navigate("/expenses")}>
              All entries <ArrowRight />
            </Button>
          }
        />
        {data.recent.length ? (
          <ul className="divide-y divide-border/70">
            {data.recent.map((e) => (
              <li key={e._id} className="flex items-center gap-3 py-2.5">
                <CategoryIcon category={e.category} size="sm" />
                <div className="min-w-0 flex-1">
                  <Link to={`/categories/${e.category?._id}`} className="block truncate text-[14px] font-semibold hover:underline">
                    {e.category?.name}
                    {e.item && <span className="font-normal text-muted-foreground"> · {e.item}</span>}
                  </Link>
                  <p className="truncate text-[12px] text-muted-foreground">
                    {relDay(e.date)}
                    {e.qty ? ` · ${qtyText(e.qty, e.unit)}` : ""}
                    {e.party ? ` · ${e.party}` : ""} · {METHOD_LABEL[e.method]}
                  </p>
                </div>
                <span className="text-[14px] font-semibold tabular-nums">{rs(e.amount)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={Sprout} title="No entries yet" text="Add your first kharcha: khal, diesel, salary, anything." action={canWrite && <Button size="md" onClick={() => openEntry()}><Plus /> Add kharcha</Button>} />
        )}
      </Card>
    </Page>
  );
}
