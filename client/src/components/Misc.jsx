import { createElement } from "react";
import { ChevronLeft, ChevronRight, CloudOff, Loader2, Search, X } from "lucide-react";
import { monthName, shiftMonth, thisMonth } from "@/lib/dates";
import { colorOf, iconOf } from "@/lib/palette";
import { cn } from "@/lib/utils";

export function Spinner({ className }) {
  return <Loader2 className={cn("size-5 animate-spin text-fern-500", className)} />;
}

/** Loading, or (offline, nothing saved for this view yet) a plain message instead of a spinner that never ends. */
export function PageState({ error }) {
  if (!error) return <PageLoader />;
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-2 px-6 text-center">
      <CloudOff className="size-8 text-muted-foreground" />
      <p className="text-[15px] font-semibold">{error.status === 0 ? "No internet" : "Could not load this"}</p>
      <p className="max-w-xs text-[13px] text-muted-foreground">{error.status === 0 ? "This page has not been opened on this phone before. It will load when the internet is back." : error.message}</p>
    </div>
  );
}

export function PageLoader() {
  return (
    <div className="grid min-h-[50vh] place-items-center">
      <Spinner className="size-7" />
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action, className }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-2 px-6 py-14 text-center", className)}>
      {Icon && (
        <span className="mb-1 grid size-14 place-items-center rounded-2xl bg-fern-50 text-fern-600 dark:bg-fern-900/40 dark:text-fern-300">
          <Icon className="size-6" />
        </span>
      )}
      <p className="text-[15px] font-semibold">{title}</p>
      {text && <p className="max-w-sm text-[13px] text-muted-foreground">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** The khaata's icon on its own colour tile. */
export function CategoryIcon({ category, size = "md", className }) {
  const c = colorOf(category?.color);
  const dims = { sm: "size-8 rounded-xl [&_svg]:size-4", md: "size-10 rounded-2xl [&_svg]:size-5", lg: "size-14 rounded-[20px] [&_svg]:size-7" }[size];
  return (
    <span className={cn("grid shrink-0 place-items-center dark:brightness-90", dims, className)} style={{ background: c.soft, color: c.ink }}>
      {createElement(iconOf(category?.icon), { strokeWidth: 1.9 })}
    </span>
  );
}

export function Badge({ tone = "muted", className, children }) {
  const tones = {
    muted: "bg-muted text-muted-foreground",
    fern: "bg-fern-100 text-fern-700 dark:bg-fern-900/50 dark:text-fern-300",
    wheat: "bg-wheat-100 text-wheat-700 dark:bg-wheat-800/40 dark:text-wheat-200",
    red: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
    sky: "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300",
  };
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap", tones[tone], className)}>{children}</span>;
}

export function SearchInput({ value, onChange, placeholder = "Search…", className, inputRef, ariaLabel, onFocus, onBlur, onKeyDown }) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        onFocus={onFocus}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        className="h-10 w-full rounded-full border border-input bg-card/80 pr-9 pl-10 text-[14px] outline-none placeholder:text-muted-foreground focus-visible:border-fern-500 focus-visible:ring-3 focus-visible:ring-fern-500/15"
      />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label="Clear search" className="absolute top-1/2 right-2.5 grid size-6 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted">
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}

/** ‹ December 2026 › : steps a month back or forward, never past this month. */
export function MonthPicker({ value, onChange, className }) {
  const max = thisMonth();
  return (
    <div className={cn("inline-flex h-10 items-center gap-1 rounded-full border border-border bg-card/80 p-1", className)}>
      <button type="button" onClick={() => onChange(shiftMonth(value, -1))} aria-label="Previous month" className="grid size-8 place-items-center rounded-full hover:bg-muted">
        <ChevronLeft className="size-4" />
      </button>
      <label className="relative min-w-[132px] cursor-pointer text-center text-[13.5px] font-semibold">
        {monthName(value)}
        <input type="month" value={value} max={max} onChange={(e) => e.target.value && onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" aria-label="Pick a month" />
      </label>
      <button type="button" disabled={value >= max} onClick={() => onChange(shiftMonth(value, 1))} aria-label="Next month" className="grid size-8 place-items-center rounded-full hover:bg-muted disabled:opacity-30">
        <ChevronRight className="size-4" />
      </button>
    </div>
  );
}
