import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { thisMonth } from "@/lib/dates";
import { setCurrency } from "@/lib/format";
import { pendingCreates, useQueue } from "@/lib/offlineQueue";

const DataContext = createContext(null);

const EMPTY_STATS = { total: 0, qty: 0, due: 0, count: 0, last: null, month: 0, monthQty: 0 };

/**
 * Loads the answers every screen needs once, in the background, so each of them opens offline too: the
 * phone keeps a copy of every answer it has read.
 */
function warmUp() {
  const month = thisMonth();
  const reads = [
    ["/reports/dashboard"],
    ["/expenses", { month, limit: 100 }],
    ["/expenses", { limit: 100 }],
    ["/expenses", { due: "true", limit: 100 }],
    ["/parties"],
    ["/workers"],
    ["/workers/payroll", { month }],
    ["/expenses/suggestions", {}],
  ];
  reads.forEach(([path, params], i) => setTimeout(() => api.get(path, params).catch(() => {}), 300 + i * 150));
}

/**
 * What nearly every screen needs: the khaate with their totals and the farm's details. `version` goes up after any
 * change to entries (and after offline entries are synced), so open screens load again.
 */
export function DataProvider({ children }) {
  const [categories, setCategories] = useState([]);
  const [settings, setSettings] = useState({ farmName: "Sandhu Farm", currency: "Rs" });
  const [loaded, setLoaded] = useState(false);
  const [version, setVersion] = useState(0);
  const { items } = useQueue();

  const loadCategories = useCallback(async () => {
    const { items: list } = await api.get("/categories");
    setCategories(list);
    setLoaded(true);
    return list;
  }, []);

  useEffect(() => {
    loadCategories()
      .then((list) => {
        list.forEach((c, i) =>
          setTimeout(() => {
            api.get(`/categories/${c._id}/summary`, {}).catch(() => {});
            api.get("/expenses", { category: c._id, limit: 100 }).catch(() => {});
          }, 2000 + i * 200),
        );
      })
      .catch(() => setLoaded(true));
    api
      .get("/settings")
      .then((s) => {
        setCurrency(s.currency);
        setSettings(s);
      })
      .catch(() => {});
    warmUp();
  }, [loadCategories]);

  /** Call after anything that changes entries or khaate. */
  const changed = useCallback(() => {
    setVersion((v) => v + 1);
    loadCategories().catch(() => {});
  }, [loadCategories]);

  useEffect(() => {
    window.addEventListener("sandhu-farm:synced", changed);
    return () => window.removeEventListener("sandhu-farm:synced", changed);
  }, [changed]);

  // a khaata made offline can be used straight away, before it reaches the server
  const all = useMemo(() => {
    const extra = pendingCreates(items, "/categories").filter((p) => !categories.some((c) => c._id === p._id));
    return [...categories, ...extra.map((p) => ({ icon: "wallet", color: "fern", unit: "", kind: "expense", ...p, stats: EMPTY_STATS }))];
  }, [categories, items]);

  const value = useMemo(
    () => ({
      categories: all,
      loaded,
      version,
      changed,
      settings,
      setSettings: (s) => {
        setCurrency(s.currency);
        setSettings(s);
      },
      categoryById: (id) => all.find((c) => c._id === id),
      salaryCategory: all.find((c) => c.kind === "salary"),
    }),
    [all, loaded, version, changed, settings],
  );
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useData = () => useContext(DataContext);
