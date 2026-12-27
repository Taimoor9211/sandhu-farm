import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/Button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/Dialog";
import { Field, TextArea, TextInput } from "@/components/Field";
import { SelectInput } from "@/components/Select";
import { CategoryIcon } from "@/components/Misc";
import { useData } from "@/context/DataContext";
import { send } from "@/lib/offlineQueue";
import { COLORS, ICONS, UNITS } from "@/lib/palette";
import { cn } from "@/lib/utils";

const blank = { name: "", urdu: "", icon: "wallet", color: "fern", unit: "", budget: "", description: "" };

/** Makes a new khaata, or changes one: its name, what it is counted in, its icon and colour, a monthly budget. */
export function CategoryDialog({ open, onOpenChange, editing, onSaved }) {
  const { changed } = useData();
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) {
      setErrors({});
      setForm(editing ? { ...blank, ...editing, budget: editing.budget || "" } : blank);
    }
  }, [open, editing]);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    const body = { name: form.name, urdu: form.urdu || undefined, icon: form.icon, color: form.color, unit: form.unit, budget: Number(form.budget) || 0, description: form.description || undefined };
    try {
      const meta = { kind: "category", title: body.name };
      const saved = editing ? await send("PATCH", `/categories/${editing._id}`, body, meta) : await send("POST", "/categories", body, meta);
      toast.success(saved?.queued ? `"${body.name}" saved on this phone; it syncs when online` : editing ? "Khaata updated" : `Khaata "${saved.name}" created`);
      changed();
      onSaved?.(saved);
      onOpenChange(false);
    } catch (err) {
      setErrors(err.status === 409 ? { name: "A khaata with this name already exists" } : (err.fields ?? {}));
      if (err.status !== 409) toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <form onSubmit={save} className="space-y-5">
          <DialogHeader className="pt-1 pr-10">
            <div className="flex items-center gap-3">
              <CategoryIcon category={form} size="lg" />
              <div>
                <DialogTitle className="text-[20px] font-bold">{editing ? "Edit khaata" : "New khaata"}</DialogTitle>
                <DialogDescription>Any kind of spending you want to keep a separate hisaab of.</DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name" error={errors.name}>
              <TextInput value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Bhoosa, Tubewell, Bhains" invalid={!!errors.name} required autoFocus />
            </Field>
            <Field label="Name in Urdu (optional)">
              <TextInput dir="rtl" value={form.urdu} onChange={(e) => set({ urdu: e.target.value })} placeholder="بھوسہ" />
            </Field>
            <Field label="Counted in" hint="Bori, litre, kg… leave empty for plain money">
              <SelectInput value={form.unit} onValueChange={(unit) => set({ unit })}>
                {[...new Set([...UNITS, form.unit])].map((u) => (
                  <option key={u} value={u}>
                    {u || "Only amount"}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Monthly budget (Rs, optional)" hint="You will see how much of it is used">
              <TextInput type="number" min="0" value={form.budget} onChange={(e) => set({ budget: e.target.value })} placeholder="0" />
            </Field>
          </div>
          <Field label="Icon">
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(ICONS).map(([key, Icon]) => (
                <button key={key} type="button" aria-label={key} aria-pressed={form.icon === key} onClick={() => set({ icon: key })} className={cn("grid size-10 place-items-center rounded-xl border transition", form.icon === key ? "border-fern-500 bg-fern-50 text-fern-700 dark:bg-fern-900/50 dark:text-fern-200" : "border-border text-muted-foreground hover:bg-muted")}>
                  <Icon className="size-[18px]" />
                </button>
              ))}
            </div>
          </Field>
          <Field label="Colour">
            <div className="flex flex-wrap gap-2">
              {Object.entries(COLORS).map(([key, c]) => (
                <button key={key} type="button" aria-label={key} aria-pressed={form.color === key} onClick={() => set({ color: key })} className={cn("size-8 rounded-full ring-offset-2 ring-offset-card transition", form.color === key && "ring-2")} style={{ background: c.solid, "--tw-ring-color": c.solid }} />
              ))}
            </div>
          </Field>
          <Field label="Description">
            <TextArea value={form.description} onChange={(e) => set({ description: e.target.value })} className="min-h-14" placeholder="What goes in this khaata" />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" size="md" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" size="md" disabled={busy}>
              {editing ? "Save changes" : "Create khaata"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
