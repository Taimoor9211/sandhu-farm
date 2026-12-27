import { X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

/**
 * The one round × that closes every window, sheet and panel in the app. Give it `onClick`, or
 * `asDialogClose` inside a Dialog to close that dialog. Same size, same line, same hover everywhere.
 */
export function CloseButton({ onClick, label = "Close", asDialogClose = false, className }) {
  const button = (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-full border border-border bg-white/70 text-muted-foreground shadow-sm transition-colors outline-none hover:bg-white hover:text-foreground focus-visible:ring-3 focus-visible:ring-fern-500/25 dark:bg-white/[0.06] dark:hover:bg-white/10",
        className,
      )}
    >
      <X className="size-[18px]" />
    </button>
  );
  return asDialogClose ? <DialogPrimitive.Close asChild>{button}</DialogPrimitive.Close> : button;
}
