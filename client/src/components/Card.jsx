import { cn } from "@/lib/utils";

/** The base surface of every panel. */
export function Card({ as: Tag = "div", className, ...props }) {
  return <Tag className={cn("glass-panel rounded-2xl p-5", className)} {...props} />;
}

export function CardTitle({ title, hint, action, className }) {
  return (
    <div className={cn("mb-4 flex items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">{title}</h2>
        {hint && <p className="mt-0.5 text-[12.5px] text-muted-foreground">{hint}</p>}
      </div>
      {action}
    </div>
  );
}
