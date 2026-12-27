import { useEffect, useId, useState } from "react";
import { animate, motion } from "motion/react";
import { Cell, PolarAngleAxis, RadialBar, RadialBarChart, ResponsiveContainer, Tooltip } from "recharts";
import { Card, CardTitle } from "@/components/Card";
import { EmptyState } from "@/components/Misc";
import { entries, rs, rsShort } from "@/lib/format";
import { colorOf } from "@/lib/palette";

function useCountUp(target, duration = 0.9) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const controls = animate(0, target, {
      duration,
      ease: "easeOut",
      onUpdate: (next) => setValue(Math.round(next)),
    });
    return controls.stop;
  }, [target, duration]);
  return value;
}

function lighten(hex, percent) {
  const value = Number.parseInt(hex.replace("#", ""), 16);
  const channel = (shift) => Math.round(((value >> shift) & 0xff) + (255 - ((value >> shift) & 0xff)) * percent);
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
}

function SpendingTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const { name, amount, count } = payload[0].payload;
  return (
    <div className="rounded-xl border border-border bg-card/95 px-3 py-2 shadow-xl backdrop-blur">
      <p className="text-xs font-medium text-foreground">{name}</p>
      <p className="text-xs text-muted-foreground">{rs(amount)} · {entries(count)}</p>
    </div>
  );
}

const legendVariants = {
  hidden: { opacity: 0, x: -8 },
  visible: (index) => ({
    opacity: 1,
    x: 0,
    transition: { duration: 0.35, delay: 0.15 + index * 0.06, ease: "easeOut" },
  }),
};

export function SpendingDonutChart({ data, total, title, hint, action, onPick, empty = "Nothing spent in this period yet" }) {
  const [activeIndex, setActiveIndex] = useState(null);
  const gradientPrefix = `spend-donut-${useId().replace(/:/g, "")}`;
  const totalAmount = data.reduce((sum, item) => sum + item.total, 0);
  const animatedTotal = useCountUp(total ?? totalAmount);
  const maxAmount = Math.max(...data.map((item) => item.total), 1);
  const chartData = data.map((item) => ({ ...item, key: item.category ?? item._id ?? item.name, amount: item.total, fill: colorOf(item.color).solid }));
  const focused = activeIndex === null ? null : chartData[activeIndex];

  return (
    <Card className="flex h-full flex-col p-6">
      <CardTitle title={title} hint={hint} action={action} />
      {chartData.length ? (
        <>
          <motion.div
            className="relative mx-auto mt-1 h-[14.375rem] w-[14.375rem] max-w-full"
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart data={chartData} innerRadius="32%" outerRadius="100%" barSize={13} startAngle={90} endAngle={-270}>
                <defs>
                  {chartData.map((item, index) => {
                    const base = item.fill;
                    return (
                      <linearGradient key={item.key} id={`${gradientPrefix}-grad-${index}`} x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor={lighten(base, 0.35)} />
                        <stop offset="100%" stopColor={base} />
                      </linearGradient>
                    );
                  })}
                  <filter id={`${gradientPrefix}-glow`} x="-60%" y="-60%" width="220%" height="220%">
                    <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodOpacity="0.45" />
                  </filter>
                </defs>
                <PolarAngleAxis type="number" domain={[0, maxAmount]} tick={false} angleAxisId={0} />
                <RadialBar
                  dataKey="amount"
                  background={{ fill: "var(--muted)" }}
                  cornerRadius={8}
                  isAnimationActive
                  animationDuration={900}
                  animationEasing="ease-out"
                  onMouseEnter={(_, index) => setActiveIndex(index)}
                  onMouseLeave={() => setActiveIndex(null)}
                >
                  {chartData.map((item, index) => (
                    <Cell
                      key={item.key}
                      fill={`url(#${gradientPrefix}-grad-${index})`}
                      stroke="var(--card)"
                      strokeWidth={2}
                      filter={activeIndex === index ? `url(#${gradientPrefix}-glow)` : undefined}
                      style={{
                        opacity: activeIndex === null || activeIndex === index ? 1 : 0.3,
                        transition: "opacity 150ms ease",
                        cursor: onPick ? "pointer" : "default",
                      }}
                    />
                  ))}
                </RadialBar>
                <Tooltip content={<SpendingTooltip />} />
              </RadialBarChart>
            </ResponsiveContainer>
            <motion.div
              key={focused?.key ?? "total"}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25, ease: [0.34, 1.56, 0.64, 1] }}
              className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
            >
              <span className="text-xl font-semibold tabular-nums text-foreground">{focused ? rsShort(focused.amount) : rsShort(animatedTotal)}</span>
              <span className="mt-0.5 line-clamp-1 text-[0.6875rem] text-muted-foreground">{focused?.name ?? "Total spent"}</span>
            </motion.div>
          </motion.div>

          <ul className="mt-5 max-h-64 flex-1 space-y-1 overflow-y-auto scrollbar-slim">
            {chartData.map((item, index) => {
              const percentage = totalAmount > 0 ? Math.round((item.amount / totalAmount) * 100) : 0;
              const isActive = activeIndex === index;
              const isDimmed = activeIndex !== null && !isActive;
              const Tag = onPick ? motion.button : motion.div;
              return (
                <motion.li key={item.key} custom={index} initial="hidden" animate="visible" variants={legendVariants}>
                  <Tag
                    type={onPick ? "button" : undefined}
                    onClick={onPick ? () => onPick(item) : undefined}
                    onMouseEnter={() => setActiveIndex(index)}
                    onMouseLeave={() => setActiveIndex(null)}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-1.5 py-1.5 text-left transition-colors"
                    style={{ backgroundColor: isActive ? "var(--muted)" : "transparent" }}
                    whileHover={onPick ? { x: 2 } : undefined}
                    aria-label={`${item.name}: ${rs(item.amount)}, ${percentage}%`}
                  >
                    <motion.span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{
                        background: `linear-gradient(135deg, ${lighten(item.fill, 0.35)}, ${item.fill})`,
                        opacity: isDimmed ? 0.4 : 1,
                      }}
                      animate={{ scale: isActive ? 1.35 : 1 }}
                      transition={{ type: "spring", stiffness: 400, damping: 15 }}
                    />
                    <span className={`min-w-0 flex-1 truncate text-sm ${isDimmed ? "text-muted-foreground/60" : "text-foreground/80"}`}>{item.name}</span>
                    <div className="h-1 w-10 shrink-0 overflow-hidden rounded-full bg-muted">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ backgroundColor: item.fill, opacity: isDimmed ? 0.4 : 1 }}
                        initial={{ width: "0%" }}
                        animate={{ width: `${percentage}%` }}
                        transition={{ duration: 0.6, delay: 0.2 + index * 0.06, ease: "easeOut" }}
                      />
                    </div>
                    <span className={`w-9 shrink-0 text-right text-xs font-medium tabular-nums ${isDimmed ? "text-muted-foreground/60" : "text-foreground"}`}>{percentage}%</span>
                  </Tag>
                </motion.li>
              );
            })}
          </ul>
        </>
      ) : (
        <EmptyState title={empty} className="flex-1 py-10" />
      )}
    </Card>
  );
}
