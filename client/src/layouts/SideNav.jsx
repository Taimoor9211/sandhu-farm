import { Link, useLocation } from "react-router-dom";
import { motion } from "motion/react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/Tooltip";
import { SECTIONS } from "./navigation";
import { cn } from "@/lib/utils";

function NavRow({ item, active, collapsed, onNavigate }) {
  const link = (
    <Link
      to={item.href}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? item.title : undefined}
      onClick={onNavigate}
      className={cn(
        "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-fern-500/50",
        active ? "text-white" : "text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground",
        collapsed && "justify-center px-0",
      )}
    >
      {active && (
        <motion.span
          layoutId={onNavigate ? "drawer-highlight" : "sidebar-highlight"}
          className="absolute inset-0 rounded-xl bg-gradient-to-r from-fern-700 to-fern-500 shadow-[0_10px_20px_-10px_var(--color-fern-600)]"
          transition={{ type: "spring", stiffness: 380, damping: 32, mass: 0.8 }}
        />
      )}
      <item.icon className="relative size-[18px] shrink-0" strokeWidth={2} />
      {!collapsed && (
        <span className="relative min-w-0 truncate">
          {item.title}
          {item.hint && <span className={cn("ml-1.5 text-[11px] font-normal", active ? "text-white/70" : "text-muted-foreground/70")}>{item.hint}</span>}
        </span>
      )}
    </Link>
  );
  if (!collapsed) return link;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{item.title}</TooltipContent>
    </Tooltip>
  );
}

/** Every screen of the app. `collapsed` shrinks it to icons; `onNavigate` marks the phone drawer. */
export function SideNav({ collapsed = false, className, onNavigate }) {
  const { pathname } = useLocation();
  const current = `/${pathname.split("/")[1]}`;
  return (
    <aside className={cn("flex flex-col overflow-hidden", !onNavigate && "glass rounded-tr-[2rem] border-b-0 border-l-0 transition-[width] duration-300 ease-out", !onNavigate && (collapsed ? "w-[4.75rem]" : "w-64"), className)}>
      <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4">
        {SECTIONS.map((s, i) => (
          <div key={i} className={cn(i > 0 && "mt-4")}>
            {s.label && !collapsed && <p className="mb-1.5 px-3 text-[10.5px] font-bold tracking-[0.14em] text-muted-foreground/70 uppercase">{s.label}</p>}
            {s.label && collapsed && <span className="mx-auto mb-2 block h-px w-6 bg-border" />}
            <div className="space-y-1">
              {s.items.map((item) => (
                <NavRow key={item.href} item={item} active={item.href === current} collapsed={collapsed} onNavigate={onNavigate} />
              ))}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  );
}
