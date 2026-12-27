import { cn } from "@/lib/utils";

const CONTROL =
  "w-full min-w-0 rounded-xl border border-input bg-white/70 px-3.5 text-[14px] caret-fern-500 transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-fern-500 focus-visible:ring-3 focus-visible:ring-fern-500/15 disabled:opacity-50 dark:bg-white/5";

/** A labelled form row with its error underneath. */
export function Field({ label, error, hint, className, children, htmlFor }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label htmlFor={htmlFor} className="block text-[12.5px] font-semibold text-foreground/80">
          {label}
        </label>
      )}
      {children}
      {error ? <p className="text-[12px] font-medium text-destructive">{error}</p> : hint ? <p className="text-[12px] text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function TextInput({ className, invalid, ...props }) {
  return <input aria-invalid={invalid || undefined} className={cn(CONTROL, "h-10", className)} {...props} />;
}

export function TextArea({ className, invalid, ...props }) {
  return <textarea aria-invalid={invalid || undefined} className={cn(CONTROL, "min-h-20 py-2.5", className)} {...props} />;
}

