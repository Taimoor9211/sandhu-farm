import { Toaster as Sonner } from "sonner";
import { useIsDark } from "@/hooks/useTheme";

/** Toasts: bottom right on a computer, at the top on a phone (the bottom holds the tab bar and the + button). */
export function Toaster() {
  const dark = useIsDark();
  return <Sonner theme={dark ? "dark" : "light"} position={window.innerWidth < 768 ? "top-center" : "bottom-right"} richColors closeButton offset={{ bottom: 20, right: 20 }} mobileOffset={{ top: "calc(env(safe-area-inset-top) + 12px)", left: 12, right: 12 }} />;
}
