import { useState } from "react";
import { NavLink } from "react-router-dom";
import { BookOpenText, LayoutGrid, Menu, NotebookPen, Plus } from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/Sheet";
import { useAuth } from "@/context/AuthContext";
import { useEntry } from "@/context/EntryContext";
import { cn } from "@/lib/utils";
import { SideNav } from "./SideNav";
import { Logo } from "./Topbar";

const TAB = "flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[10.5px] font-semibold transition-colors active:scale-95";

/** Phones only: the four places used most, and a big + in the middle for adding kharcha with one thumb. */
export function BottomBar() {
  const [more, setMore] = useState(false);
  const { canWrite } = useAuth();
  const { openEntry } = useEntry();
  const link = (to, Icon, label, end) => (
    <NavLink to={to} end={end} className={({ isActive }) => cn(TAB, isActive ? "text-fern-700 dark:text-fern-300" : "text-muted-foreground")}>
      {({ isActive }) => (
        <>
          <span className={cn("grid h-7 w-12 place-items-center rounded-full transition-colors", isActive && "bg-fern-100 dark:bg-fern-900/60")}>
            <Icon className="size-[20px]" strokeWidth={isActive ? 2.3 : 1.9} />
          </span>
          <span className="truncate">{label}</span>
        </>
      )}
    </NavLink>
  );
  return (
    <>
      <nav aria-label="Main" className="glass fixed inset-x-0 bottom-0 z-30 flex h-(--bottom-bar) items-start rounded-t-3xl border-t border-border/60 px-1 pb-[env(safe-area-inset-bottom)] md:hidden print:hidden">
        <div className="flex h-[4.25rem] w-full items-center">
          {link("/", LayoutGrid, "Home", true)}
          {link("/categories", BookOpenText, "Khaate")}
          <div className="flex flex-1 justify-center">
            {canWrite ? (
              <button type="button" onClick={() => openEntry()} aria-label="Add kharcha" className="-mt-7 grid size-[3.6rem] place-items-center rounded-full bg-primary-gradient text-white shadow-[0_12px_24px_-10px_var(--color-fern-600)] ring-[5px] ring-background transition active:scale-90">
                <Plus className="size-7" strokeWidth={2.4} />
              </button>
            ) : (
              <span />
            )}
          </div>
          {link("/expenses", NotebookPen, "Kharcha")}
          <button type="button" onClick={() => setMore(true)} className={cn(TAB, "text-muted-foreground")}>
            <span className="grid h-7 w-12 place-items-center rounded-full">
              <Menu className="size-[20px]" strokeWidth={1.9} />
            </span>
            <span>More</span>
          </button>
        </div>
      </nav>
      <Sheet open={more} onOpenChange={setMore}>
        <SheetContent side="left" className="w-[285px] gap-0 p-0 pb-[env(safe-area-inset-bottom)]">
          <SheetTitle className="px-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
            <Logo />
          </SheetTitle>
          <SideNav className="min-h-0 w-full! flex-1" onNavigate={() => setMore(false)} />
        </SheetContent>
      </Sheet>
    </>
  );
}
