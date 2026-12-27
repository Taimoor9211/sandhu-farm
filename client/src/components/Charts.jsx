import { useId, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CalendarDays, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { Card } from "@/components/Card";
import { useApi } from "@/hooks/useApi";
import { shiftMonth, today } from "@/lib/dates";
import { compact, rs, rsShort } from "@/lib/format";
import { cn } from "@/lib/utils";

const MODES = [
  { id: "day", label: "Day" },
  { id: "month", label: "Month" },
  { id: "year", label: "Year" },
];

function SpendingTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-xl border border-border bg-card/95 px-3 py-2.5 shadow-xl backdrop-blur">
      <p className="text-[0.6875rem] font-medium uppercase tracking-wide text-muted-foreground">{point.tip ?? label}</p>
      <p className="mt-1.5 text-xs font-semibold text-foreground">{rs(payload[0].value)}</p>
    </div>
  );
}

function EmptyTrend() {
  return (
    <div className="flex h-[16.25rem] flex-col items-center justify-center gap-1.5 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-muted-foreground/60">
          <path d="M3 3v18h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M7 14l4-4 3 3 5-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <p className="text-sm font-medium text-foreground">No spending data yet</p>
      <p className="text-xs text-muted-foreground">Entries for this period will appear here.</p>
    </div>
  );
}

function shiftYear(date, delta) {
  return `${Number(date.slice(0, 4)) + delta}${date.slice(4)}`;
}

/** Farm and category spending with the same period navigation and area-chart treatment. */
export function SpendingChart({ title, hint, category }) {
  const [mode, setMode] = useState("day");
  const [anchor, setAnchor] = useState(today());
  const gradientId = `spendingGradient-${useId().replace(/:/g, "")}`;
  const params = { mode, date: anchor, ...(category && { category }) };
  const { data, error, loading } = useApi("/reports/chart", params);
  const items = data?.items ?? [];
  const hasData = items.some((item) => item.value > 0);
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const isCurrentPeriod = mode === "day" ? anchor.slice(0, 7) === today().slice(0, 7) : anchor.slice(0, 4) === today().slice(0, 4);

  const changeMode = (nextMode) => {
    setMode(nextMode);
    setAnchor(today());
  };
  const shiftPeriod = (delta) => {
    setAnchor((previous) => (mode === "day" ? `${shiftMonth(previous.slice(0, 7), delta)}-01` : shiftYear(previous, delta)));
  };
  const jumpToCurrentPeriod = () => setAnchor(today());

  return (
    <Card className="p-6">
      <div className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-heading text-sm font-semibold text-foreground">{title}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{hint}{data?.rangeLabel ? ` — ${data.rangeLabel}` : ""}</p>
          </div>
          <div className="flex shrink-0 items-center gap-4">
            {hasData && (
              <div className="hidden text-right sm:block">
                <p className="text-lg font-semibold leading-none text-foreground">{rsShort(total)}</p>
                <p className="mt-1 text-[0.625rem] uppercase tracking-wide text-muted-foreground">Period total</p>
              </div>
            )}
            <div className="flex flex-col gap-1.5 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#18AEE4]" /> Spending
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 border-t border-border pt-4">
          <div className="flex items-center gap-1 rounded-xl border border-border bg-muted/50 p-1">
            {MODES.map((period) => (
              <button
                key={period.id}
                type="button"
                onClick={() => changeMode(period.id)}
                aria-pressed={mode === period.id}
                className={cn("whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors sm:px-4", mode === period.id ? "bg-primary-gradient text-white shadow-sm" : "text-muted-foreground hover:text-foreground")}
              >
                {period.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => shiftPeriod(-1)} aria-label="Previous period" className="flex h-9 w-9 items-center justify-center rounded-xl border border-border text-muted-foreground transition-colors hover:bg-muted">
              <ChevronLeft size={16} />
            </button>
            <div className="flex items-center gap-2 rounded-xl border border-border px-3 py-1.5">
              <CalendarDays size={14} className="text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">{data?.rangeLabel || "\u00A0"}</span>
              {isCurrentPeriod && <span className="rounded-full bg-fern-100 px-2 py-0.5 text-[10px] font-semibold text-fern-700 dark:bg-fern-500/15 dark:text-fern-300">Current</span>}
            </div>
            <button type="button" onClick={() => shiftPeriod(1)} disabled={isCurrentPeriod} aria-label="Next period" className="flex h-9 w-9 items-center justify-center rounded-xl border border-border text-muted-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40">
              <ChevronRight size={16} />
            </button>
            {!isCurrentPeriod && (
              <button type="button" onClick={jumpToCurrentPeriod} className="flex items-center gap-1.5 rounded-xl border border-fern-200 bg-fern-50 px-3 py-1.5 text-xs font-medium text-fern-700 transition-colors hover:bg-fern-100 dark:border-fern-500/20 dark:bg-fern-500/10 dark:text-fern-300 dark:hover:bg-fern-500/20">
                <CalendarDays size={13} />
                {mode === "day" ? "This month" : "This year"}
              </button>
            )}
            {loading && data && <Loader2 size={14} className="animate-spin text-muted-foreground" />}
          </div>
        </div>
      </div>

      <div className="mt-4">
        {loading && !data ? (
          <div className="flex h-[16.25rem] items-center justify-center">
            <Loader2 size={20} className="animate-spin text-muted-foreground" />
          </div>
        ) : error && !data ? (
          <div className="flex h-[16.25rem] flex-col items-center justify-center gap-1.5 text-center">
            <p className="text-sm font-medium text-foreground">Couldn’t load spending data</p>
            <p className="text-xs text-muted-foreground">{error.message || "Please try again in a moment."}</p>
          </div>
        ) : !hasData ? (
          <EmptyTrend />
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={items} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#18AEE4" stopOpacity={0.35} />
                  <stop offset="60%" stopColor="#18AEE4" stopOpacity={0.08} />
                  <stop offset="100%" stopColor="#18AEE4" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                axisLine={{ stroke: "var(--border)" }}
                tickLine={false}
                interval={mode === "day" ? "preserveStartEnd" : 0}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
                width={36}
                tickMargin={8}
                tickFormatter={compact}
              />
              <Tooltip content={<SpendingTooltip />} cursor={{ stroke: "var(--border)", strokeWidth: 1 }} />
              <Area
                type="monotone"
                dataKey="value"
                name="Spending"
                stroke="#18AEE4"
                strokeWidth={2.5}
                fill={`url(#${gradientId})`}
                activeDot={{ r: 5, strokeWidth: 2, stroke: "white" }}
                isAnimationActive
                animationDuration={700}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}

/**
 * Shares of a whole as a ranked list: name, amount and a thin bar of its share. Each row carries its
 * category's color dot for identity; the bar length carries the value.
 */
export function ShareList({ rows, total, onPick, empty = "Nothing yet" }) {
  if (!rows.length) return <p className="py-8 text-center text-[13px] text-muted-foreground">{empty}</p>;
  const top = Math.max(...rows.map((r) => r.value));
  return (
    <ul className="space-y-3">
      {rows.map((r) => {
        const pct = total ? (r.value / total) * 100 : 0;
        const Tag = onPick ? "button" : "div";
        return (
          <li key={r.key}>
            <Tag type={onPick ? "button" : undefined} onClick={onPick ? () => onPick(r) : undefined} className={cn("block w-full text-left", onPick && "group rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-fern-500/40")}>
              <span className="flex items-center gap-2.5 text-[13px]">
                {r.icon}
                <span className={cn("min-w-0 flex-1 truncate font-medium", onPick && "group-hover:text-fern-700 dark:group-hover:text-fern-300")}>{r.label}</span>
                {r.sub && <span className="hidden text-[12px] text-muted-foreground sm:inline">{r.sub}</span>}
                <span className="font-semibold tabular-nums">{rs(r.value)}</span>
                <span className="w-10 text-right text-[12px] text-muted-foreground tabular-nums">{pct.toFixed(0)}%</span>
              </span>
              <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted">
                <span className="block h-full rounded-full transition-[width] duration-700" style={{ width: `${(r.value / top) * 100}%`, background: r.color ?? "var(--color-fern-500)" }} />
              </span>
            </Tag>
          </li>
        );
      })}
    </ul>
  );
}
