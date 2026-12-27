import { motion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/utils";

/** A row of choices where one is picked, with a sliding highlight. */
export function Segmented({ value, onChange, options, className, size = "md", stretch = false, ariaLabel }) {
  const id = useId();
  return (
    <div role="tablist" aria-label={ariaLabel} className={cn("max-w-full gap-1 overflow-x-auto rounded-full border border-border bg-card/70 p-1", stretch ? "flex w-full" : "inline-flex", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn("relative rounded-full font-semibold whitespace-nowrap transition-colors", stretch ? "min-w-0 flex-1 px-2 sm:px-4" : size === "sm" ? "shrink-0 px-3" : "shrink-0 px-4", size === "sm" ? "py-1 text-[12.5px]" : "py-1.5 text-[13px]", active ? "text-white" : "text-muted-foreground hover:text-foreground")}
          >
            {active && <motion.span layoutId={id} className="absolute inset-0 rounded-full bg-primary-gradient" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <span className="relative flex items-center gap-1.5">
              {o.label}
              {o.count !== undefined && <span className={cn("rounded-full px-1.5 text-[11px] tabular-nums", active ? "bg-white/25" : "bg-muted")}>{o.count}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
