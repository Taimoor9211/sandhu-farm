import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/** The row stat cards sit in: they share the width evenly, two to a line on a phone. */
export function StatRow({ className, children }) {
  return <div className={cn("grid grid-cols-2 gap-3 lg:grid-cols-4 xl:gap-4", className)}>{children}</div>;
}

const TONES = {
  fern: "from-fern-100 to-fern-50 text-fern-700 dark:from-fern-900/60 dark:to-fern-950/30 dark:text-fern-300",
  wheat: "from-wheat-100 to-wheat-50 text-wheat-700 dark:from-wheat-800/50 dark:to-wheat-800/10 dark:text-wheat-300",
  rose: "from-rose-100 to-rose-50 text-rose-700 dark:from-rose-900/50 dark:to-rose-950/20 dark:text-rose-300",
  sky: "from-sky-100 to-sky-50 text-sky-700 dark:from-sky-900/50 dark:to-sky-950/20 dark:text-sky-300",
  plum: "from-violet-100 to-violet-50 text-violet-700 dark:from-violet-900/50 dark:to-violet-950/20 dark:text-violet-300",
};

/**
 * The headline-number card of every screen: the figure, what it is, and a bottom line (`change` as
 * "+10.5%" against before, or a short `note`). An icon tile in the corner says which kind of money it is.
 */
export function StatCard({ value, label, change, changeGood = "down", note, icon: Icon, tone = "fern", delay = 0, onClick, className }) {
  const Tag = onClick ? motion.button : motion.div;
  const good = change === null || change === undefined ? null : changeGood === "down" ? change <= 0 : change >= 0;
  return (
    <Tag
      {...(onClick && { type: "button", onClick })}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.35 }}
      className={cn(
        "@container relative flex h-[132px] w-full flex-col overflow-hidden rounded-[22px] bg-card p-4 text-left shadow-[0_6px_18px_-8px_rgb(0_0_0/0.18),0_0_0_1px_rgb(0_0_0/0.03)] sm:p-5 dark:shadow-none dark:ring-1 dark:ring-white/[0.07]",
        onClick && "outline-none transition-shadow hover:shadow-[0_10px_24px_-10px_rgb(0_0_0/0.25)] focus-visible:ring-2 focus-visible:ring-fern-500/50",
        className,
      )}
    >
      {Icon && (
        <span className={cn("absolute top-4 right-4 hidden size-10 place-items-center rounded-2xl bg-gradient-to-br @[190px]:grid sm:size-11", TONES[tone])}>
          <Icon className="size-5" strokeWidth={1.9} />
        </span>
      )}
      <span className={cn("font-semibold tracking-[-0.03em] whitespace-nowrap tabular-nums @[190px]:pr-12", String(value).length > 11 ? "text-[20px] @[220px]:text-[24px]" : "text-[24px] @[220px]:text-[30px]")}>{value}</span>
      <span className="mt-1 truncate text-[13px] font-medium text-muted-foreground">{label}</span>
      {change !== undefined && change !== null && (
        <span className={cn("mt-auto text-[12.5px] font-semibold tabular-nums", good ? "text-fern-600 dark:text-fern-400" : "text-red-600 dark:text-red-400")}>
          {change >= 0 ? "+" : "−"}
          {Math.abs(change).toFixed(1)}% <span className="font-medium text-muted-foreground">vs last month</span>
        </span>
      )}
      {note && <span className="mt-auto truncate text-[12.5px] font-medium text-muted-foreground">{note}</span>}
    </Tag>
  );
}
