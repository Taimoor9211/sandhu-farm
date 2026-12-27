import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useData } from "@/context/DataContext";

/**
 * Loads a GET endpoint and keeps it fresh: again when its parameters change and whenever entries change
 * anywhere in the app. Earlier data stays on screen while the next answer loads.
 */
export function useApi(path, params) {
  const { version } = useData();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const key = JSON.stringify(params ?? {});
  const tick = useRef(0);

  const load = useCallback(async () => {
    if (!path) return;
    const mine = ++tick.current;
    setLoading(true);
    try {
      const res = await api.get(path, JSON.parse(key));
      if (mine === tick.current) {
        setData(res);
        setError(null);
      }
    } catch (err) {
      if (mine === tick.current) setError(err);
    } finally {
      if (mine === tick.current) setLoading(false);
    }
  }, [path, key]);

  useEffect(() => {
    load();
  }, [load, version]);

  return { data, error, loading, reload: load };
}
