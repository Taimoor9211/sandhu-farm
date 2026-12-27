import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export function FilterSection({ search, filters, tabs, className, canClear = false, onClear, footer, twoRows = false, filtersClassName }) {
  const clear = onClear ? (
    <button
      type="button"
      onClick={onClear}
      disabled={!canClear}
      aria-label="Clear all filters"
      className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-[13px] font-semibold whitespace-nowrap text-foreground outline-none transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 focus-visible:ring-3 focus-visible:ring-red-500/25 disabled:pointer-events-none disabled:opacity-40 dark:hover:border-red-500/30 dark:hover:bg-red-950/30 dark:hover:text-red-300 max-sm:w-full max-sm:justify-center"
    >
      <X className="size-4" aria-hidden="true" /> Clear
    </button>
  ) : null;

  if (twoRows) {
    return (
      <div className={cn("flex w-full min-w-0 flex-col gap-2 rounded-2xl border border-border bg-card/70 p-2 shadow-sm print:hidden", className)}>
        <div className="flex w-full min-w-0 flex-wrap items-center gap-2">
          {search && <div className="min-w-0 flex-1 basis-[16rem]">{search}</div>}
          {filters && <div className={cn("min-w-0 max-sm:w-full", !filtersClassName && "flex-none", filtersClassName)}>{filters}</div>}
        </div>
        {footer && <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-border pt-2">{footer}</div>}
        <div className="flex w-full min-w-0 items-center gap-2 max-sm:flex-col max-sm:items-stretch">
          {tabs && <div className="min-w-0 flex-1">{tabs}</div>}
          {clear && <div className="ms-auto shrink-0 max-sm:w-full">{clear}</div>}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex w-full min-w-0 flex-wrap items-center gap-2 rounded-2xl border border-border bg-card/70 p-2 shadow-sm print:hidden max-sm:flex-col max-sm:items-stretch", className)}>
      {search && <div className="min-w-0 flex-[1_1_16rem] max-sm:w-full max-sm:flex-none">{search}</div>}
      {filters && <div className={cn("flex min-w-0 flex-wrap items-center gap-2 max-sm:w-full", !filtersClassName && "flex-none", filtersClassName)}>{filters}</div>}
      {tabs && <div className="min-w-0 flex-1 max-sm:w-full">{tabs}</div>}
      {footer && <div className="flex basis-full flex-wrap items-center justify-between gap-2 border-t border-border pt-3">{footer}</div>}
      {clear}
    </div>
  );
}
