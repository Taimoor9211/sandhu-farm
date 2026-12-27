import { useEffect, useState } from "react";
import { ChevronsLeft } from "lucide-react";
import { BottomBar } from "./BottomBar";
import { SideNav } from "./SideNav";
import { Topbar } from "./Topbar";
import { SetPinDialog } from "@/components/SetPinDialog";
import { useAuth } from "@/context/AuthContext";
import { DataProvider } from "@/context/DataContext";
import { EntryProvider } from "@/context/EntryContext";
import { useOnline } from "@/lib/network";
import { cn } from "@/lib/utils";

const COLLAPSE_KEY = "farm-sidebar-collapsed";

/** A person without a PIN must assign one before using the farm. */
function usePinPrompt() {
  const { user, offlineSession } = useAuth();
  const online = useOnline();
  const [open, setOpen] = useState(false);
  const required = Boolean(user && !user.hasPin && !offlineSession && online);
  useEffect(() => {
    if (!required) return;
    const t = setTimeout(() => setOpen(true), 900);
    return () => clearTimeout(t);
  }, [required]);
  return [open, setOpen, required];
}

/**
 * The frame every screen sits in. On a computer: a floating glass top bar and the side navigation. On a phone:
 * a slim top bar and a bottom tab bar with a big + for adding kharcha.
 */
export function AppShell({ children }) {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(COLLAPSE_KEY)) ?? window.innerWidth < 1280;
    } catch {
      return false;
    }
  });
  const [pinOpen, setPinOpen, pinRequired] = usePinPrompt();
  const toggle = () => {
    setCollapsed(!collapsed);
    try {
      localStorage.setItem(COLLAPSE_KEY, JSON.stringify(!collapsed));
    } catch {
      /* private mode */
    }
  };
  return (
    <DataProvider>
      <EntryProvider>
        <div className="app-bg min-h-svh">
          <Topbar className="print:hidden" />
          <SideNav collapsed={collapsed} className="fixed bottom-0 left-0 top-(--shell-top) z-20 hidden md:flex print:hidden" />
          <button
            type="button"
            onClick={toggle}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn("glass fixed top-[calc(var(--shell-top)+1.25rem)] z-20 hidden size-7 place-items-center rounded-full text-muted-foreground transition-[left,color,transform] duration-300 hover:scale-110 hover:text-fern-600 md:grid print:hidden", collapsed ? "left-[3.875rem]" : "left-[15.125rem]")}
          >
            <ChevronsLeft className={cn("size-3.5 transition-transform", collapsed && "rotate-180")} strokeWidth={2.5} />
          </button>
          <main className={cn("pt-(--shell-top) pb-[calc(var(--bottom-bar)+1rem)] transition-[padding] duration-300 ease-out md:pb-0 print:p-0", collapsed ? "md:pl-[4.75rem]" : "md:pl-64")}>{children}</main>
          <BottomBar />
        </div>
        <SetPinDialog open={pinOpen} onOpenChange={setPinOpen} required={pinRequired} />
      </EntryProvider>
    </DataProvider>
  );
}
