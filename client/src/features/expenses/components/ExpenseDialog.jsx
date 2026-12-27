import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/Button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/Dialog";
import { Field, TextArea, TextInput } from "@/components/Field";
import { SelectInput } from "@/components/Select";
import { CategoryIcon } from "@/components/Misc";
import { useData } from "@/context/DataContext";
import { api } from "@/lib/api";
import { send } from "@/lib/offlineQueue";
import { today } from "@/lib/dates";
import { METHOD_LABEL, rs } from "@/lib/format";
import { colorOf, UNITS } from "@/lib/palette";
import { cn } from "@/lib/utils";

const blank = () => ({ category: "", item: "", qty: "", unit: "", rate: "", amount: "", date: today(), party: "", method: "cash", paid: "", note: "", worker: "", salaryMonth: today().slice(0, 7), salaryType: "salary" });
const num = (v) => (v === "" || v === null || v === undefined ? undefined : Number(v));

/** Adds a kharcha entry, or changes one. Quantity × rate fills the amount; udhaar asks who is owed and what was paid on the day. */
export function ExpenseDialog({ open, onOpenChange, preset, editing }) {
  const { categories, changed } = useData();
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [workers, setWorkers] = useState([]);
  const [suggest, setSuggest] = useState({ parties: [], items: [] });

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editing) {
      setForm({
        ...blank(),
        ...Object.fromEntries(Object.entries(editing).map(([k, v]) => [k, v ?? ""])),
        category: editing.category?._id ?? editing.category,
        worker: editing.worker?._id ?? editing.worker ?? "",
        paid: editing.method === "credit" ? String(editing.paid ?? "") : "",
      });
    } else {
      const cat = categories.find((c) => c._id === preset?.category);
      setForm({ ...blank(), unit: cat?.unit ?? "", ...preset });
    }
    // categories reload after every save; the form must not reset then
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing, preset]);

  const cat = categories.find((c) => c._id === form.category);
  const salary = cat?.kind === "salary";

  useEffect(() => {
    if (!open) return;
    api.get("/expenses/suggestions", { category: form.category || undefined }).then(setSuggest).catch(() => {});
  }, [open, form.category]);
  useEffect(() => {
    if (open && salary) api.get("/workers").then((r) => setWorkers(r.items)).catch(() => {});
  }, [open, salary]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  // quantity × rate gives the amount
  const setQtyRate = (patch) => {
    const next = { ...form, ...patch };
    const q = num(next.qty);
    const r = num(next.rate);
    setForm({ ...next, ...(q !== undefined && r !== undefined && { amount: String(Math.round(q * r * 100) / 100) }) });
  };
  const pickCategory = (c) => set({ category: c._id, unit: c.unit ?? "", ...(c.kind === "salary" && form.method === "credit" && { method: "cash" }) });
  const pickWorker = (id) => {
    const w = workers.find((x) => x._id === id);
    set({ worker: id, party: w?.name ?? "", amount: form.amount || (w?.salary ? String(w.salary) : "") });
  };

  const due = form.method === "credit" ? Math.max(0, (num(form.amount) ?? 0) - (num(form.paid) ?? 0)) : 0;
  const choices = useMemo(() => categories.filter((c) => !c.archived), [categories]);

  const save = async (e, again = false) => {
    e?.preventDefault();
    setBusy(true);
    setErrors({});
    const body = {
      category: form.category,
      item: form.item || undefined,
      qty: num(form.qty),
      unit: form.unit || undefined,
      rate: num(form.rate),
      amount: num(form.amount) ?? 0,
      date: form.date,
      party: form.party || undefined,
      method: form.method,
      note: form.note || undefined,
      ...(form.method === "credit" && { paid: num(form.paid) ?? 0 }),
      ...(salary && { worker: form.worker, salaryMonth: form.salaryMonth, salaryType: form.salaryType }),
    };
    try {
      const meta = { kind: "expense", title: cat?.name };
      const res = editing ? await send("PATCH", `/expenses/${editing._id}`, body, meta) : await send("POST", "/expenses", body, meta);
      if (res?.queued) toast.info(`${rs(body.amount)} saved on this phone`, { description: "No internet: it syncs by itself when you are online." });
      else toast.success(editing ? "Entry updated" : `${rs(body.amount)} added to ${cat?.name}`);
      changed();
      if (again) setForm({ ...blank(), category: form.category, unit: form.unit, date: form.date, party: form.party, method: form.method });
      else onOpenChange(false);
    } catch (err) {
      setErrors(err.fields ?? {});
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[680px]">
        <form onSubmit={save} className="space-y-5">
          <DialogHeader className="pt-1 pr-10">
            <DialogTitle className="text-[20px] font-bold tracking-[-0.02em]">{editing ? "Edit entry" : "Add kharcha"}</DialogTitle>
            <DialogDescription>{cat ? `Khaata: ${cat.name}${cat.unit ? ` · counted in ${cat.unit}` : ""}` : "Pick the khaata this money went to."}</DialogDescription>
          </DialogHeader>

          <Field label="Khaata" error={errors.category}>
            <div className="grid max-h-44 grid-cols-2 gap-2 overflow-y-auto p-0.5 sm:grid-cols-3">
              {choices.map((c) => {
                const on = c._id === form.category;
                return (
                  <button
                    key={c._id}
                    type="button"
                    onClick={() => pickCategory(c)}
                    aria-pressed={on}
                    className={cn("flex items-center gap-2 rounded-xl border p-2 text-left text-[13px] font-medium transition", on ? "border-transparent ring-2" : "border-border bg-card/60 hover:bg-muted")}
                    style={on ? { "--tw-ring-color": colorOf(c.color).solid, background: colorOf(c.color).soft, color: colorOf(c.color).ink } : undefined}
                  >
                    <CategoryIcon category={c} size="sm" />
                    <span className="min-w-0 truncate">{c.name}</span>
                  </button>
                );
              })}
            </div>
          </Field>

          {salary && (
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Worker" error={errors.worker}>
                <SelectInput value={form.worker} onValueChange={pickWorker} invalid={!!errors.worker}>
                  <option value="">Choose…</option>
                  {workers.map((w) => (
                    <option key={w._id} value={w._id}>
                      {w.name} · {w.role}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="For month">
                <TextInput type="month" value={form.salaryMonth} onChange={(e) => set({ salaryMonth: e.target.value })} />
              </Field>
              <Field label="Type">
                <SelectInput value={form.salaryType} onValueChange={(salaryType) => set({ salaryType })}>
                  <option value="salary">Salary</option>
                  <option value="advance">Advance (peshgi)</option>
                  <option value="bonus">Bonus / Eidi</option>
                </SelectInput>
              </Field>
            </div>
          )}

          {!salary && (
            <div className="grid gap-3 sm:grid-cols-[1.4fr_0.8fr_0.8fr_0.9fr]">
              <Field label="What (item)" error={errors.item}>
                <TextInput list="item-suggest" value={form.item} onChange={(e) => set({ item: e.target.value })} placeholder="e.g. Khal binola" />
                <datalist id="item-suggest">
                  {suggest.items.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </Field>
              <Field label="Quantity" error={errors.qty}>
                <TextInput type="number" inputMode="decimal" min="0" step="any" value={form.qty} onChange={(e) => setQtyRate({ qty: e.target.value })} placeholder="0" />
              </Field>
              <Field label="Unit">
                <SelectInput value={form.unit} onValueChange={(unit) => set({ unit })}>
                  {[...new Set([...UNITS, form.unit])].map((u) => (
                    <option key={u} value={u}>
                      {u || "—"}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label={`Rate${form.unit ? ` / ${form.unit}` : ""}`} error={errors.rate}>
                <TextInput type="number" inputMode="decimal" min="0" step="any" value={form.rate} onChange={(e) => setQtyRate({ rate: e.target.value })} placeholder="0" />
              </Field>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Amount (Rs)" error={errors.amount}>
              <TextInput type="number" inputMode="decimal" min="0" step="any" value={form.amount} onChange={(e) => set({ amount: e.target.value })} invalid={!!errors.amount} className="text-[16px] font-semibold" placeholder="0" required />
            </Field>
            <Field label="Date" error={errors.date}>
              <TextInput type="date" value={form.date} max={today()} onChange={(e) => set({ date: e.target.value })} required />
            </Field>
            <Field label={salary ? "Paid to" : "Party / dukaan"} error={errors.party}>
              <TextInput list="party-suggest" value={form.party} onChange={(e) => set({ party: e.target.value })} invalid={!!errors.party} placeholder="e.g. Rana Feed Store" />
              <datalist id="party-suggest">
                {suggest.parties.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </Field>
          </div>

          <Field label="Paid by">
            <div className="flex flex-wrap gap-2">
              {Object.entries(METHOD_LABEL)
                .filter(([k]) => !(salary && k === "credit"))
                .map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => set({ method: k })}
                    aria-pressed={form.method === k}
                    className={cn(
                      "h-9 rounded-full border px-4 text-[13px] font-semibold transition",
                      form.method === k
                        ? k === "credit"
                          ? "border-wheat-500 bg-wheat-100 text-wheat-800 dark:bg-wheat-800/40 dark:text-wheat-100"
                          : "border-fern-500 bg-fern-50 text-fern-700 dark:bg-fern-900/50 dark:text-fern-200"
                        : "border-border bg-card/60 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {label}
                  </button>
                ))}
            </div>
          </Field>

          {form.method === "credit" && (
            <div className="grid items-end gap-3 rounded-2xl border border-wheat-300/70 bg-wheat-50/70 p-3 sm:grid-cols-2 dark:border-wheat-700/50 dark:bg-wheat-800/15">
              <Field label="Paid on the day (Rs)" error={errors.paid} hint="Leave empty if nothing was paid yet">
                <TextInput type="number" min="0" step="any" value={form.paid} onChange={(e) => set({ paid: e.target.value })} placeholder="0" />
              </Field>
              <p className="pb-6 text-[13px]">
                Udhaar left: <strong className="text-wheat-700 tabular-nums dark:text-wheat-300">{rs(due)}</strong>
                {form.party ? <span className="text-muted-foreground"> to {form.party}</span> : null}
              </p>
            </div>
          )}

          <Field label="Note">
            <TextArea value={form.note} onChange={(e) => set({ note: e.target.value })} placeholder="Anything to remember (gaari number, bill no, kis ke haath)" className="min-h-16" />
          </Field>

          <DialogFooter>
            <Button type="button" variant="outline" size="md" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            {!editing && (
              <Button type="button" variant="outline" size="md" disabled={busy} onClick={(e) => save(e, true)}>
                Save & add another
              </Button>
            )}
            <Button type="submit" size="md" disabled={busy}>
              {editing ? "Save changes" : "Save entry"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
