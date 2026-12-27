import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { ExpenseDialog } from "@/features/expenses/components/ExpenseDialog";

const EntryContext = createContext(null);

/**
 * The one "add / edit kharcha" window of the app, reachable from anywhere: the top bar, a khaata's page
 * (pre-filled with that khaata), the entries table (to edit).
 */
export function EntryProvider({ children }) {
  const [state, setState] = useState({ open: false });
  const openEntry = useCallback((preset = {}, editing = null) => setState({ open: true, preset, editing }), []);
  const value = useMemo(() => ({ openEntry }), [openEntry]);
  return (
    <EntryContext.Provider value={value}>
      {children}
      <ExpenseDialog open={state.open} preset={state.preset} editing={state.editing} onOpenChange={(open) => setState((s) => ({ ...s, open }))} />
    </EntryContext.Provider>
  );
}

export const useEntry = () => useContext(EntryContext);
