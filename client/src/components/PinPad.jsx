import { useEffect, useRef } from "react";
import { Delete } from "lucide-react";
import { cn } from "@/lib/utils";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"];

/** PIN dots and a big number pad for thumbs. `onChange` receives the digits typed so far; `message` sits under the dots. */
export function PinPad({ value, length = 4, wrong, message, onChange, label = "PIN", disabled, inputRef }) {
  const own = useRef(null);
  const input = inputRef ?? own;
  const type = (k) => k && !disabled && onChange(k === "⌫" ? value.slice(0, -1) : (value + k).slice(0, length));

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (disabled || event.altKey || event.ctrlKey || event.metaKey) return;
      if (/^\d$/.test(event.key)) {
        event.preventDefault();
        onChange((value + event.key).slice(0, length));
      } else if (event.key === "Backspace" || event.key === "Delete") {
        event.preventDefault();
        onChange(value.slice(0, -1));
      } else if (event.key === "Enter" && value.length === length) {
        event.preventDefault();
        onChange(value);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [disabled, length, onChange, value]);

  return (
    <div>
      <input ref={input} value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, length))} inputMode="numeric" autoComplete="off" aria-label={label} className="sr-only" disabled={disabled} />
      <div className={cn("flex justify-center gap-3.5", wrong && "animate-[shake_0.35s]")} onClick={() => input.current?.focus()}>
        {Array.from({ length }, (_, i) => (
          <span key={i} className={cn("size-4 rounded-full border-2 transition-all", i < value.length ? "scale-110 border-fern-500 bg-fern-500" : wrong ? "border-red-400" : "border-soil-300 dark:border-white/25")} />
        ))}
      </div>
      <p role={wrong ? "alert" : undefined} className={cn("mt-3 min-h-5 text-center text-[13px]", wrong ? "font-medium text-red-600 dark:text-red-400" : "text-muted-foreground")}>
        {message}
      </p>
      <div className="mx-auto mt-3 grid max-w-[300px] grid-cols-3 gap-3">
        {KEYS.map((k, i) => (
          <button
            key={i}
            type="button"
            disabled={!k || disabled}
            onClick={() => type(k)}
            aria-label={k === "⌫" ? "Delete" : k || undefined}
            className="grid h-16 place-items-center rounded-full text-[24px] font-medium tabular-nums transition active:scale-95 enabled:bg-foreground/[0.05] enabled:hover:bg-foreground/[0.09] disabled:pointer-events-none disabled:opacity-0 sm:h-14 sm:text-[22px] dark:enabled:bg-white/[0.07]"
          >
            {k === "⌫" ? <Delete className="size-6" /> : k}
          </button>
        ))}
      </div>
    </div>
  );
}
