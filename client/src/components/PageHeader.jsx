import { Fragment } from "react";
import { useLocation } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { crumbsFor } from "@/layouts/navigation";
import { cn } from "@/lib/utils";

/** The top of every screen: where you are, the title and its actions, then the screen's filters (`children`). */
export function PageHeader({ title, description, actions, crumbs, children, className }) {
  const { pathname } = useLocation();
  const trail = crumbs ?? crumbsFor(pathname);
  return (
    <header className={cn("space-y-4", className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 print:hidden">
        <div className="min-w-0">
          <p className="flex items-center gap-1 text-[12.5px] font-medium text-muted-foreground">
            {trail.map((c, i) => (
              <Fragment key={`${c}-${i}`}>
                {i > 0 && <ChevronRight className="size-3.5 opacity-60" />}
                <span>{c}</span>
              </Fragment>
            ))}
          </p>
          <h1 className="mt-1 text-[24px] leading-[1.15] font-bold tracking-[-0.03em] sm:text-[30px]">{title}</h1>
          {description && <p className="mt-1 text-[13.5px] text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 max-sm:*:h-9 max-sm:*:px-3 max-sm:*:text-[13px]">{actions}</div>}
      </div>
      {children}
    </header>
  );
}

/** The width and padding every screen uses. */
export function Page({ children, className }) {
  return <div className={cn("mx-auto w-full max-w-[1400px] space-y-6 px-3 pt-4 pb-16 sm:px-6", className)}>{children}</div>;
}
