import { useState } from "react";
import { compact, rs } from "@/lib/format";
import { cn } from "@/lib/utils";

/** A round axis top: 1, 2 or 5 times a power of ten, just above the largest value. */
function niceMax(v) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((n) => n >= v);
}

/**
 * One series of bars over time (months or days). Thin bars with rounded tops on a recessive grid; the
 * highlighted bar (usually "now") is solid, the rest a lighter step of the same green. Hovering a bar
 * shows its exact value. A single series needs no legend: the card title names it.
 */
export function BarChart({ data, height = 200, highlight, labelEvery = 1, format = rs, className }) {
  const [hover, setHover] = useState(null);
  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  const ticks = [0, 0.5, 1].map((t) => t * max);
  return (
    <div className={cn("relative", className)}>
      <div className="flex gap-2" style={{ height }}>
        {/* y axis */}
        <div className="flex w-9 shrink-0 flex-col-reverse justify-between pb-6 text-right text-[10.5px] text-muted-foreground tabular-nums">
          {ticks.map((t) => (
            <span key={t} className="-translate-y-1/2 leading-none first:translate-y-1/2">
              {compact(t)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <div className="absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
            {ticks.map((t) => (
              <span key={t} className={cn("block h-px w-full", t === 0 ? "bg-border" : "bg-border/50")} />
            ))}
          </div>
          <div className="absolute inset-x-0 top-0 bottom-0 flex items-stretch gap-[2px]">
            {data.map((d, i) => {
              const h = (d.value / max) * 100;
              const on = highlight ? highlight === d.key : i === data.length - 1;
              return (
                <div
                  key={d.key}
                  className="group relative flex min-w-0 flex-1 flex-col justify-end"
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  tabIndex={0}
                  aria-label={`${d.label}: ${format(d.value)}`}
                >
                  <div className="relative mb-6 flex h-full items-end justify-center">
                    <span
                      className={cn("w-full max-w-7 rounded-t-[4px] transition-[height,background-color] duration-500", on ? "bg-fern-500" : "bg-fern-200 dark:bg-fern-800", hover === i && "bg-fern-600 dark:bg-fern-400")}
                      style={{ height: `${d.value > 0 ? Math.max(h, 1.5) : 0}%` }}
                    />
                  </div>
                  <span className={cn("absolute inset-x-0 bottom-0 truncate text-center text-[10.5px] text-muted-foreground", i % labelEvery !== 0 && i !== data.length - 1 && "invisible")}>{d.label}</span>
                  {hover === i && (
                    <span className="pointer-events-none absolute bottom-[calc(100%-1rem)] left-1/2 z-10 -translate-x-1/2 rounded-lg bg-foreground px-2.5 py-1.5 text-[11.5px] whitespace-nowrap text-background shadow-lg" style={{ bottom: `calc(${h}% + 1.75rem)` }}>
                      <span className="block font-semibold tabular-nums">{format(d.value)}</span>
                      <span className="block opacity-70">{d.tip ?? d.label}</span>
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Shares of a whole as a ranked list: name, amount and a thin bar of its share. Each row carries its
 * khaata's own colour dot for identity; the bar length carries the size.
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
