import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { BadgeCheck, Banknote, Clock3, Pencil, Plus, Trash2, UserPlus, Users } from "lucide-react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/Dialog";
import { FilterSection } from "@/components/FilterSection";
import { Field, TextInput } from "@/components/Field";
import { SelectInput } from "@/components/Select";
import { Badge, EmptyState, MonthPicker, PageLoader, PageState, SearchInput } from "@/components/Misc";
import { Page, PageHeader } from "@/components/PageHeader";
import { StatCard, StatRow } from "@/components/StatCard";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { PendingEntries } from "@/components/PendingEntries";
import { useApi } from "@/hooks/useApi";
import { send } from "@/lib/offlineQueue";
import { dayText, monthName, thisMonth, today } from "@/lib/dates";
import { METHOD_LABEL, rs, rsShort } from "@/lib/format";

const blankWorker = { name: "", role: "Farm worker", salary: "", phone: "", cnic: "", joined: "", note: "" };

function WorkerDialog({ open, onOpenChange, editing }) {
  const { changed } = useData();
  const [form, setForm] = useState(blankWorker);
  const [errors, setErrors] = useState({});
  useEffect(() => {
    if (open) {
      setErrors({});
      setForm(editing ? { ...blankWorker, ...editing } : blankWorker);
    }
  }, [open, editing]);
  const save = async (e) => {
    e.preventDefault();
    const body = { name: form.name, role: form.role, salary: Number(form.salary) || 0, phone: form.phone || undefined, cnic: form.cnic || undefined, joined: form.joined || undefined, note: form.note || undefined };
    try {
      const meta = { kind: "worker", title: body.name };
      const res = editing ? await send("PATCH", `/workers/${editing._id}`, body, meta) : await send("POST", "/workers", body, meta);
      toast.success(res?.queued ? `${body.name} saved on this phone; syncs when online` : editing ? "Worker updated" : `${body.name} added`);
      changed();
      onOpenChange(false);
    } catch (err) {
      setErrors(err.fields ?? {});
      toast.error(err.message);
    }
  };
  const set = (p) => setForm((f) => ({ ...f, ...p }));
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px]">
        <form onSubmit={save} className="space-y-4">
          <DialogHeader className="pt-1 pr-10">
            <DialogTitle className="text-[19px] font-bold">{editing ? "Edit worker" : "Add worker"}</DialogTitle>
            <DialogDescription>Their monthly salary is what payroll counts against.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name" error={errors.name}>
              <TextInput value={form.name} onChange={(e) => set({ name: e.target.value })} required autoFocus />
            </Field>
            <Field label="Role">
              <TextInput list="roles" value={form.role} onChange={(e) => set({ role: e.target.value })} />
              <datalist id="roles">
                {["Farm clerk", "Security guard", "Tractor driver", "Farm worker", "Dairy worker", "Groundskeeper", "Cook"].map((r) => (
                  <option key={r} value={r} />
                ))}
              </datalist>
            </Field>
            <Field label="Monthly salary (Rs)" error={errors.salary}>
              <TextInput type="number" min="0" value={form.salary} onChange={(e) => set({ salary: e.target.value })} placeholder="0" />
            </Field>
            <Field label="Phone">
              <TextInput value={form.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="03xx-xxxxxxx" />
            </Field>
            <Field label="CNIC">
              <TextInput value={form.cnic} onChange={(e) => set({ cnic: e.target.value })} placeholder="xxxxx-xxxxxxx-x" />
            </Field>
            <Field label="Start date">
              <TextInput type="date" value={form.joined} onChange={(e) => set({ joined: e.target.value })} />
            </Field>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" size="md" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" size="md">
              {editing ? "Save" : "Add worker"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PayWorkerDialog({ row, month, onOpenChange }) {
  const { changed } = useData();
  const [form, setForm] = useState({ type: "salary", amount: "", date: today(), method: "cash", note: "" });
  const [error, setError] = useState();
  useEffect(() => {
    if (row) {
      setError(undefined);
      setForm({ type: "salary", amount: String(row.left || ""), date: today(), method: "cash", note: "" });
    }
  }, [row]);
  const save = async (e) => {
    e.preventDefault();
    try {
      const res = await send("POST", `/workers/${row.worker._id}/pay`, { ...form, month, amount: Number(form.amount), note: form.note || undefined }, { kind: "salary", title: `${form.type[0].toUpperCase()}${form.type.slice(1)} · ${row.worker.name}` });
      toast.success(res?.queued ? `${rs(form.amount)} ${form.type} saved on this phone; syncs when online` : `${rs(form.amount)} ${form.type} given to ${row.worker.name}`);
      changed();
      onOpenChange(false);
    } catch (err) {
      setError(err.fields?.amount ?? err.message);
    }
  };
  return (
    <Dialog open={!!row} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px]">
        {row && (
          <form onSubmit={save} className="space-y-4">
            <DialogHeader className="pt-1 pr-10">
              <DialogTitle className="text-[19px] font-bold">Pay {row.worker.name}</DialogTitle>
              <DialogDescription>
                {monthName(month)} · salary {rs(row.due)}, given {rs(row.salary + row.advance)}, left <strong className="text-foreground">{rs(row.left)}</strong>
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Type">
                <SelectInput value={form.type} onValueChange={(type) => setForm({ ...form, type })}>
                  <option value="salary">Salary</option>
                  <option value="advance">Advance</option>
                  <option value="bonus">Bonus</option>
                </SelectInput>
              </Field>
              <Field label="Amount (Rs)" error={error}>
                <TextInput type="number" min="1" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required className="font-semibold" />
              </Field>
              <Field label="Date">
                <TextInput type="date" max={today()} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </Field>
              <Field label="Paid by">
                <SelectInput value={form.method} onValueChange={(method) => setForm({ ...form, method })}>
                  {Object.entries(METHOD_LABEL)
                    .filter(([k]) => k !== "credit")
                    .map(([k, l]) => (
                      <option key={k} value={k}>
                        {l}
                      </option>
                    ))}
                </SelectInput>
              </Field>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="md" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" size="md">
                Record {form.type}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

const STATUS = { paid: ["fern", "Paid"], partial: ["wheat", "Partly paid"], unpaid: ["red", "Not paid"] };

/** Workers & salary: everyone on the farm's payroll, and for any month who has been paid, advances and what is left. */
export function WorkersPage() {
  const { canWrite } = useAuth();
  const { changed, salaryCategory } = useData();
  const [searchParams, setSearchParams] = useSearchParams();
  const [month, setMonth] = useState(thisMonth());
  const [q, setQ] = useState(() => searchParams.get("q") ?? "");
  const { data, loading, error } = useApi("/workers/payroll", { month });
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null);
  const [paying, setPaying] = useState(null);
  const [removing, setRemoving] = useState(null);

  useEffect(() => setQ(searchParams.get("q") ?? ""), [searchParams]);

  const remove = async () => {
    const res = await send("DELETE", `/workers/${removing._id}`, undefined, { kind: "worker", title: `Remove ${removing.name}` });
    toast.success(res?.queued ? "Saved; it syncs when online" : res?.deactivated ? `${removing.name} marked inactive; payroll history was retained` : `${removing.name} removed`);
    changed();
  };

  const t = data?.totals ?? { due: 0, given: 0, left: 0, advance: 0 };
  const rows = (data?.rows ?? []).filter((row) => [row.worker.name, row.worker.role, row.worker.phone].some((value) => String(value ?? "").toLowerCase().includes(q.trim().toLowerCase())));
  const clearFilters = () => {
    setQ("");
    setMonth(thisMonth());
    setSearchParams({}, { replace: true });
  };
  return (
    <Page>
      <PageHeader
        title="Workers & salary"
        description="Manage workers, monthly salaries, advances, and bonuses. Payroll payments are recorded as expenses."
        actions={
          canWrite && (
            <Button size="md" onClick={() => setAdding(true)}>
              <UserPlus /> Add worker
            </Button>
          )
        }
      >
        <FilterSection
          search={<SearchInput value={q} onChange={setQ} placeholder="Find a worker…" className="w-full min-w-0" />}
          filters={<MonthPicker value={month} onChange={setMonth} className="justify-between max-sm:w-full" />}
          canClear={Boolean(q.trim()) || month !== thisMonth()}
          onClear={clearFilters}
        />
      </PageHeader>

      <StatRow>
        <StatCard value={rsShort(t.due)} label={`Salaries for ${monthName(month, "short")}`} note={`${data?.rows.length ?? 0} workers`} icon={Users} tone="plum" />
        <StatCard value={rsShort(t.given)} label="Given so far" note={t.bonus ? `incl. ${rs(t.bonus)} bonus` : "Salary and advances"} icon={Banknote} tone="fern" delay={0.05} />
        <StatCard value={rsShort(t.advance)} label="Advances" note="Counted against salary" icon={Clock3} tone="sky" delay={0.1} />
        <StatCard value={rsShort(t.left)} label="Left to pay" note={t.left ? "Before the month is closed" : "Everyone is paid"} icon={BadgeCheck} tone={t.left ? "wheat" : "fern"} delay={0.15} />
      </StatRow>

      {salaryCategory && <PendingEntries category={salaryCategory._id} />}

      <Card className="p-3 sm:p-5">
        {!data && loading ? (
          <PageLoader />
        ) : !data ? (
          <PageState error={error} />
        ) : rows.length ? (
          <>
          {/* phones: one card per worker */}
          <ul className="space-y-2.5 md:hidden">
            {rows.map((r) => {
              const [tone, label] = STATUS[r.status];
              const paidPct = r.due ? Math.min(100, Math.round(((r.due - r.left) / r.due) * 100)) : 100;
              return (
                <li key={r.worker._id} className="rounded-2xl border border-border/70 bg-card/60 p-3.5">
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-fern-400 to-fern-700 text-[12.5px] font-bold text-white">
                      {r.worker.name.split(/s+/).map((w) => w[0]).slice(0, 2).join("")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14.5px] font-semibold">
                        {r.worker.name} {!r.worker.active && <Badge>Left</Badge>}
                      </p>
                      <p className="truncate text-[12px] text-muted-foreground">
                        {r.worker.role}
                        {r.worker.phone && ` · ${r.worker.phone}`}
                      </p>
                    </div>
                    <Badge tone={tone}>{label}</Badge>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary-gradient" style={{ width: `${paidPct}%` }} />
                  </div>
                  <dl className="mt-3 grid grid-cols-3 gap-2 text-[12px]">
                    <div>
                      <dt className="text-muted-foreground">Salary</dt>
                      <dd className="font-semibold tabular-nums">{rs(r.due)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Given</dt>
                      <dd className="font-semibold tabular-nums">{rs(r.advance + r.salary + r.bonus)}</dd>
                    </div>
                    <div className="text-right">
                      <dt className="text-muted-foreground">Left</dt>
                      <dd className="text-[14px] font-bold tabular-nums">{rs(r.left)}</dd>
                    </div>
                  </dl>
                  {canWrite && (
                    <div className="mt-3 flex items-center gap-2">
                      {r.worker.active && (
                        <Button size="md" className="h-10 flex-1" onClick={() => setPaying(r)}>
                          <Plus /> Pay
                        </Button>
                      )}
                      <Button size="icon-lg" className="size-10" variant="outline" aria-label={`Edit ${r.worker.name}`} onClick={() => setEditing(r.worker)}>
                        <Pencil />
                      </Button>
                      <Button size="icon-lg" className="size-10" variant="outline" aria-label={`Remove ${r.worker.name}`} onClick={() => setRemoving(r.worker)}>
                        <Trash2 />
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[760px] text-[13.5px]">
              <thead>
                <tr className="border-b border-border text-left text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                  <th className="py-2.5 pl-1">Worker</th>
                  <th className="px-3 py-2.5 text-right">Salary</th>
                  <th className="px-3 py-2.5 text-right">Advance</th>
                  <th className="px-3 py-2.5 text-right">Salary paid</th>
                  <th className="px-3 py-2.5 text-right">Bonus</th>
                  <th className="px-3 py-2.5 text-right">Left</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const [tone, label] = STATUS[r.status];
                  return (
                    <tr key={r.worker._id} className="border-b border-border/60 last:border-0 hover:bg-muted/30">
                      <td className="py-3 pl-1">
                        <div className="flex items-center gap-3">
                          <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-fern-400 to-fern-700 text-[12px] font-bold text-white">
                            {r.worker.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("")}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold">
                              {r.worker.name} {!r.worker.active && <Badge>Left</Badge>}
                            </p>
                            <p className="truncate text-[12px] text-muted-foreground">
                              {r.worker.role}
                              {r.worker.phone && ` · ${r.worker.phone}`}
                              {r.worker.joined && ` · since ${dayText(r.worker.joined)}`}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">{rs(r.due)}</td>
                      <td className="px-3 py-3 text-right text-muted-foreground tabular-nums">{r.advance ? rs(r.advance) : "—"}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{r.salary ? rs(r.salary) : "—"}</td>
                      <td className="px-3 py-3 text-right text-muted-foreground tabular-nums">{r.bonus ? rs(r.bonus) : "—"}</td>
                      <td className="px-3 py-3 text-right font-semibold tabular-nums">{rs(r.left)}</td>
                      <td className="px-3 py-3">
                        <Badge tone={tone}>{label}</Badge>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        {canWrite && (
                          <span className="inline-flex items-center gap-1">
                            {r.worker.active && (
                              <Button size="sm" onClick={() => setPaying(r)}>
                                <Plus /> Pay
                              </Button>
                            )}
                            <Button size="icon-sm" variant="ghost" aria-label={`Edit ${r.worker.name}`} onClick={() => setEditing(r.worker)}>
                              <Pencil />
                            </Button>
                            <Button size="icon-sm" variant="ghost" aria-label={`Remove ${r.worker.name}`} onClick={() => setRemoving(r.worker)}>
                              <Trash2 />
                            </Button>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        ) : (
          <EmptyState icon={Users} title={q ? "No matching workers" : "No workers yet"} text={q ? "Try another search." : "Add the munshi, chowkidar, driver and labour with their monthly salary."} action={!q && canWrite && <Button size="md" onClick={() => setAdding(true)}><UserPlus /> Add worker</Button>} />
        )}
      </Card>

      <WorkerDialog open={adding || !!editing} onOpenChange={(o) => !o && (setAdding(false), setEditing(null))} editing={editing} />
      <PayWorkerDialog row={paying} month={month} onOpenChange={(o) => !o && setPaying(null)} />
      <ConfirmDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)} title={`Remove ${removing?.name}?`} text="Someone with past salaries is marked as left instead, so old months still add up." confirm="Remove" onConfirm={remove} />
    </Page>
  );
}
