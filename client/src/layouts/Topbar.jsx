import { useState } from "react";
import { Link } from "react-router-dom";
import { DropdownMenu } from "radix-ui";
import { ChevronDown, Lock, LogOut, Moon, Plus, Settings, ShieldCheck, Sun } from "lucide-react";
import { SetPinDialog } from "@/components/SetPinDialog";
import { GlobalSearch } from "@/components/GlobalSearch";
import { UserAvatar } from "@/components/UserAvatar";
import { useAuth } from "@/context/AuthContext";
import { useEntry } from "@/context/EntryContext";
import { setTheme, useIsDark } from "@/hooks/useTheme";
import { ROLE_LABEL } from "@/lib/format";
import { cn } from "@/lib/utils";

const ICON_BTN = "relative grid size-10 shrink-0 place-items-center rounded-full text-soil-700 transition-colors hover:bg-fern-50 hover:text-fern-700 dark:text-white/75 dark:hover:bg-white/[0.06] dark:hover:text-white";

/** The supplied farm logo is the only brand mark shown in the app header. */
export function Logo({ className }) {
  return (
    <Link to="/" aria-label="Sandhu Farm home" className={cn("flex shrink-0 items-center", className)}>
      <img src="/sandhu-farm-logo.png" alt="" className="size-14 object-contain sm:size-16" />
    </Link>
  );
}

function UserMenu() {
  const { user, signOut, lock, offlineSession } = useAuth();
  const [pin, setPin] = useState(false);
  const item = "flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] outline-none data-highlighted:bg-muted";
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="flex h-10 shrink-0 items-center gap-1 rounded-full px-1.5 outline-none transition-colors hover:bg-fern-50 focus-visible:ring-2 focus-visible:ring-fern-500/50 dark:hover:bg-white/[0.06]" aria-label="Account menu">
        <UserAvatar user={user} className="size-8 text-[12px]" />
        <ChevronDown aria-hidden="true" className="size-3.5 text-muted-foreground" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" alignOffset={12} sideOffset={8} collisionPadding={12} className="z-50 w-60 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-border bg-popover p-1.5 shadow-xl data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95">
          <div className="px-2.5 py-2">
            <p className="truncate text-[14px] font-semibold">{user.name}</p>
            <p className="truncate text-[12px] text-muted-foreground">
              {user.email} · {ROLE_LABEL[user.role]}
            </p>
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item asChild className={item}>
            <Link to="/settings">
              <Settings className="size-4" /> Settings
            </Link>
          </DropdownMenu.Item>
          {!offlineSession && (
            <DropdownMenu.Item className={item} onSelect={() => setPin(true)}>
              <ShieldCheck className="size-4" /> {user.hasPin ? "Change lock PIN" : "Set lock PIN"}
            </DropdownMenu.Item>
          )}
          {user.hasPin && (
            <DropdownMenu.Item className={item} onSelect={lock}>
              <Lock className="size-4" /> Lock now
            </DropdownMenu.Item>
          )}
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item className={cn(item, "text-red-600")} onSelect={signOut}>
            <LogOut className="size-4" /> Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
      <SetPinDialog open={pin} onOpenChange={setPin} />
    </DropdownMenu.Root>
  );
}

/** The one top bar: brand, global search, the Add entry button and account controls. */
export function Topbar({ className }) {
  const dark = useIsDark();
  const { canWrite } = useAuth();
  const { openEntry } = useEntry();
  return (
    <header className={cn("glass fixed top-[max(0.5rem,env(safe-area-inset-top))] left-1/2 z-30 flex h-16 w-[96%] -translate-x-1/2 items-center justify-between gap-2 rounded-3xl px-3 sm:top-3 sm:h-20 sm:w-[98%] sm:rounded-[2rem] sm:px-6", className)}>
      <div className="flex min-w-0 items-center gap-1 sm:gap-3">
        <Logo className="pl-1" />
      </div>
      <div className="flex min-w-0 flex-1 justify-center px-1 sm:px-3">
        <GlobalSearch className="w-full max-w-xl" />
      </div>
      <div className="flex items-center gap-1 sm:gap-2">
        {canWrite && (
          <button type="button" onClick={() => openEntry()} className="hidden h-10 items-center gap-2 rounded-full bg-primary-gradient px-3 md:flex text-[14px] font-semibold text-white shadow-[0_8px_18px_-10px_var(--color-fern-600)] transition hover:brightness-105 sm:px-[18px]">
            <Plus className="size-[18px]" strokeWidth={2.4} />
            <span>Add kharcha</span>
          </button>
        )}
        <span className="mx-1 hidden h-8 w-px bg-border md:block" />
        <button type="button" onClick={() => setTheme(!dark)} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} className={ICON_BTN}>
          {dark ? <Sun className="size-[19px]" strokeWidth={1.8} /> : <Moon className="size-[19px]" strokeWidth={1.8} />}
        </button>
        <UserMenu />
      </div>
    </header>
  );
}
