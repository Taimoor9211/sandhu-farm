import { useEffect, useRef, useState } from "react";
import { LogOut } from "lucide-react";
import { PinPad } from "@/components/PinPad";
import { useAuth } from "@/context/AuthContext";
import { autoLockMinutes, setLocked, useAutoLock, useLocked } from "@/lib/lock";

/** Locks the app after the idle minutes set in Settings, and when it was left in the background that long. */
function useAutoLocker(active) {
  const minutes = useAutoLock();
  useEffect(() => {
    if (!active || minutes === "off") return;
    const ms = Number(minutes) * 60_000;
    let timer;
    const restart = () => {
      clearTimeout(timer);
      timer = setTimeout(() => setLocked(true), ms);
    };
    let hiddenAt = 0;
    const visibility = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt >= Number(autoLockMinutes()) * 60_000) setLocked(true);
      else restart();
    };
    const events = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"];
    events.forEach((e) => window.addEventListener(e, restart, { passive: true }));
    document.addEventListener("visibilitychange", visibility);
    restart();
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, restart));
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [active, minutes]);
}

/**
 * Covers the whole app when it is locked. Works offline too: the phone checks a PIN it has seen work before.
 */
export function LockScreen() {
  const { user, unlock, signOut, phase } = useAuth();
  const locked = useLocked();
  const signedIn = phase === "signedIn";
  useAutoLocker(signedIn && Boolean(user?.hasPin));
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pinInput = useRef(null);

  useEffect(() => {
    if (!locked) {
      setPin("");
      setError("");
    } else document.activeElement?.blur?.();
  }, [locked]);

  if (!signedIn || !locked || !user) return null;

  const type = async (value) => {
    setError("");
    setPin(value);
    if (value.length < 4) return;
    setBusy(true);
    try {
      await unlock(value);
    } catch (err) {
      setPin("");
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div role="dialog" aria-modal="true" aria-label="App locked" className="app-bg lock-screen fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-y-auto px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="w-full max-w-[360px] text-center">
        <div className="relative mx-auto size-32">
          <img src="/sandhu-farm-logo.png" alt="Sandhu Farm" className="size-full object-contain" />
        </div>
        <p className="mt-4 text-[13.5px] text-muted-foreground">Enter your 4-digit PIN</p>

        <div className="mt-5">
          <PinPad inputRef={pinInput} value={pin} wrong={Boolean(error)} message={busy ? "Checking…" : error} onChange={type} disabled={busy} />
        </div>

        <div className="mt-6 flex items-center justify-center text-[13.5px] font-medium text-muted-foreground">
          <button type="button" onClick={signOut} className="flex items-center gap-1.5 underline-offset-4 hover:text-foreground hover:underline">
            <LogOut className="size-4" /> Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
