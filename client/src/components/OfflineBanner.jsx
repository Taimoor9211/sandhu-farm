import { CloudOff, RefreshCw } from "lucide-react";
import { Spinner } from "@/components/Misc";
import { useAuth } from "@/context/AuthContext";
import { useOnline } from "@/lib/network";
import { flush, useQueue } from "@/lib/offlineQueue";
import { cn } from "@/lib/utils";

const n = (k) => `${k} ${k === 1 ? "entry" : "entries"}`;

/**
 * One small pill above the bottom bar when the app is working without the internet, or has entries waiting to be
 * synced. Nothing shows while everything is normal.
 */
export function OfflineBanner() {
  const online = useOnline();
  const { offlineSession } = useAuth();
  const { items, syncing } = useQueue();
  const pending = items.length;
  if (online && !pending) return null;
  const text = !online
    ? pending
      ? `Offline · ${n(pending)} saved on this phone`
      : "Offline · showing saved data, new entries will sync later"
    : syncing
      ? `Syncing ${n(pending)}…`
      : offlineSession
        ? `Signing in to sync ${n(pending)}…`
        : `${n(pending)} waiting to sync`;
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--bottom-bar)+0.75rem)] z-40 flex justify-center px-3 print:hidden">
      <div className={cn("pointer-events-auto flex max-w-full items-center gap-2.5 rounded-full border py-2 pr-2 pl-3.5 text-[13px] font-medium shadow-lg backdrop-blur-xl", online ? "border-fern-500/30 bg-card/95" : "border-wheat-500/40 bg-wheat-50/95 text-wheat-800 dark:bg-wheat-800/80 dark:text-wheat-100")}>
        {syncing ? <Spinner className="size-4 shrink-0" /> : online ? <RefreshCw className="size-4 shrink-0 text-fern-600" /> : <CloudOff className="size-4 shrink-0" />}
        <span className="min-w-0 truncate">{text}</span>
        {online && pending > 0 && !syncing && !offlineSession ? (
          <button type="button" onClick={flush} className="h-7 shrink-0 rounded-full bg-primary-gradient px-3 text-[12px] font-semibold text-white">
            Sync now
          </button>
        ) : (
          <span className="w-1.5" />
        )}
      </div>
    </div>
  );
}
