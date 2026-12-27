import { useEffect, useRef, useState } from "react";
import { BookOpen, Receipt, Store, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { SearchInput } from "@/components/Misc";
import { useData } from "@/context/DataContext";
import { api, unreachable } from "@/lib/api";
import { rs, rsShort } from "@/lib/format";
import { cn } from "@/lib/utils";

const RESULT_TYPES = {
  category: { label: "Khaata", icon: BookOpen },
  expense: { label: "Kharcha", icon: Receipt },
  party: { label: "Party", icon: Store },
  worker: { label: "Worker", icon: Users },
};

const includesTerm = (values, term) => values.some((value) => String(value ?? "").toLowerCase().includes(term));

export function GlobalSearch({ className }) {
  const { categories } = useData();
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const firstResultRef = useRef(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const term = query.trim().toLowerCase();

  useEffect(() => {
    setResults([]);
    setError("");
    if (term.length < 2) {
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const [expenses, parties, workers] = await Promise.all([
          api.get("/expenses", { q: term, limit: 4 }, { signal: controller.signal }).catch(async (err) => {
            if (!unreachable(err)) throw err;
            const cached = await api.get("/expenses", { limit: 100 }, { signal: controller.signal });
            return { items: (cached.items ?? []).filter((expense) => includesTerm([expense.item, expense.party, expense.note], term)).slice(0, 4) };
          }),
          api.get("/parties", undefined, { signal: controller.signal }),
          api.get("/workers", undefined, { signal: controller.signal }),
        ]);
        if (controller.signal.aborted) return;

        const categoryResults = categories
          .filter((category) => includesTerm([category.name, category.urdu, category.description], term))
          .slice(0, 4)
          .map((category) => ({
            id: `category-${category._id}`,
            type: "category",
            title: category.name,
            subtitle: "Open khaata",
            to: `/categories/${category._id}`,
          }));
        const expenseResults = (expenses.items ?? []).slice(0, 4).map((expense) => ({
          id: `expense-${expense._id}`,
          type: "expense",
          title: expense.item || expense.party || expense.category?.name || "Expense",
          subtitle: [expense.date, expense.category?.name, expense.party, rs(expense.amount)].filter(Boolean).join(" · "),
          to: `/expenses?q=${encodeURIComponent(term)}&scope=all`,
        }));
        const partyResults = (parties.items ?? [])
          .filter((party) => includesTerm([party.name], term))
          .slice(0, 4)
          .map((party) => ({
            id: `party-${party.name}`,
            type: "party",
            title: party.name,
            subtitle: `${party.count} entries · ${rsShort(party.due)} due`,
            to: `/parties?q=${encodeURIComponent(party.name)}`,
          }));
        const workerResults = (workers.items ?? [])
          .filter((worker) => includesTerm([worker.name, worker.role, worker.phone], term))
          .slice(0, 4)
          .map((worker) => ({
            id: `worker-${worker._id}`,
            type: "worker",
            title: worker.name,
            subtitle: [worker.role, worker.phone].filter(Boolean).join(" · "),
            to: `/workers?q=${encodeURIComponent(worker.name)}`,
          }));

        setResults([...categoryResults, ...expenseResults, ...partyResults, ...workerResults]);
      } catch (err) {
        if (!controller.signal.aborted) {
          setResults([]);
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [categories, term]);

  const selectResult = (result) => {
    navigate(result.to);
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
  };

  const onKeyDown = (event) => {
    if (event.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
    } else if (event.key === "ArrowDown" && results.length) {
      event.preventDefault();
      firstResultRef.current?.focus();
    }
  };

  return (
    <div
      className={cn("relative min-w-0", className)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={onKeyDown}
    >
      <SearchInput
        inputRef={inputRef}
        value={query}
        onChange={setQuery}
        onFocus={() => setOpen(true)}
        ariaLabel="Search all farm records"
        placeholder="Search everything…"
        className="w-full"
      />
      {open && (
        <div
          id="global-search-results"
          role="listbox"
          aria-label="Search results"
          className="absolute top-full right-0 z-50 mt-2 max-h-[min(70vh,28rem)] w-[min(92vw,28rem)] overflow-y-auto rounded-2xl border border-border bg-popover p-1.5 text-popover-foreground shadow-xl"
        >
          {term.length < 2 ? (
            <p className="px-3 py-3 text-[13px] text-muted-foreground">Type at least 2 characters to search.</p>
          ) : loading ? (
            <p className="px-3 py-3 text-[13px] text-muted-foreground">Searching…</p>
          ) : error ? (
            <p role="alert" className="px-3 py-3 text-[13px] text-red-600">{`Search couldn't load: ${error}`}</p>
          ) : results.length ? (
            results.map((result, index) => {
              const { icon: Icon, label } = RESULT_TYPES[result.type];
              return (
                <button
                  key={result.id}
                  ref={index === 0 ? firstResultRef : undefined}
                  type="button"
                  role="option"
                  aria-selected="false"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectResult(result)}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-fern-50 text-fern-700 dark:bg-fern-900/30 dark:text-fern-300">
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold">{result.title}</span>
                    <span className="block truncate text-[11.5px] text-muted-foreground">{result.subtitle}</span>
                  </span>
                  <span className="shrink-0 text-[10.5px] font-medium text-muted-foreground">{label}</span>
                </button>
              );
            })
          ) : (
            <p className="px-3 py-3 text-[13px] text-muted-foreground">No matching khaate, expenses, parties, or workers.</p>
          )}
        </div>
      )}
    </div>
  );
}
