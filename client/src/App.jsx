import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { PageLoader } from "@/components/Misc";
import { useAuth } from "@/context/AuthContext";
import { SplashScreen, SplashView } from "@/features/auth/SplashScreen";
import { AppShell } from "@/layouts/AppShell";
import { LoginPage } from "@/features/auth/LoginPage";

/** Each screen is loaded the first time it is opened, and all of them a moment after start, so they open offline too. */
const LOADERS = [];
const screen = (load, name) => {
  LOADERS.push(load);
  return lazy(() => load().then((m) => ({ default: m[name] })));
};
if (typeof window !== "undefined") window.addEventListener("load", () => setTimeout(() => LOADERS.forEach((l) => l().catch(() => {})), 2500));

const DashboardPage = screen(() => import("./features/dashboard/DashboardPage"), "DashboardPage");
const CategoriesPage = screen(() => import("./features/categories/CategoriesPage"), "CategoriesPage");
const CategoryDetailPage = screen(() => import("./features/categories/CategoryDetailPage"), "CategoryDetailPage");
const ExpensesPage = screen(() => import("./features/expenses/ExpensesPage"), "ExpensesPage");
const PartiesPage = screen(() => import("./features/parties/PartiesPage"), "PartiesPage");
const WorkersPage = screen(() => import("./features/workers/WorkersPage"), "WorkersPage");
const SettingsPage = screen(() => import("./features/settings/SettingsPage"), "SettingsPage");

/** Every signed-in screen: its address, browser tab title and component. */
const SCREENS = [
  { path: "/", title: "Sandhu Farm", element: <DashboardPage /> },
  { path: "/categories", title: "Categories · Sandhu Farm", element: <CategoriesPage /> },
  { path: "/categories/:id", title: "Category · Sandhu Farm", element: <CategoryDetailPage /> },
  { path: "/expenses", title: "Expenses · Sandhu Farm", element: <ExpensesPage /> },
  { path: "/parties", title: "Payables · Sandhu Farm", element: <PartiesPage /> },
  { path: "/workers", title: "Workers & Payroll · Sandhu Farm", element: <WorkersPage /> },
  { path: "/settings", title: "Settings · Sandhu Farm", element: <SettingsPage /> },
];

function Titled({ title, children }) {
  useEffect(() => {
    document.title = title;
  }, [title]);
  return <div className="view-in">{children}</div>;
}

function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-2xl font-semibold">404</h1>
      <p className="text-sm text-muted-foreground">This page could not be found.</p>
      <Link to="/" className="text-sm font-semibold text-fern-700 hover:underline">
        Back to the dashboard
      </Link>
    </div>
  );
}

export function App() {
  const { phase } = useAuth();
  const { pathname } = useLocation();
  const [splashDone, setSplashDone] = useState(false);
  const finishSplash = useCallback(() => setSplashDone(true), []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  let content;
  if (phase === "loading") content = <PageLoader />;
  else if (phase !== "signedIn") content = pathname === "/login" ? <LoginPage /> : <Navigate to="/login" replace />;
  else if (pathname === "/login") content = <Navigate to="/" replace />;
  else {
    content = (
      <AppShell>
        <Suspense fallback={<SplashView />}>
          <Routes>
            {SCREENS.map((s) => (
              <Route key={s.path} path={s.path} element={<Titled title={s.title}>{s.element}</Titled>} />
            ))}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </AppShell>
    );
  }

  return (
    <>
      {content}
      {!splashDone && <SplashScreen ready={phase !== "loading"} onDone={finishSplash} />}
    </>
  );
}
