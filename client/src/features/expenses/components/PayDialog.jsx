import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/Button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/Dialog";
import { Field, TextInput } from "@/components/Field";
import { SelectInput } from "@/components/Select";
import { useData } from "@/context/DataContext";
import { send } from "@/lib/offlineQueue";
import { today } from "@/lib/dates";
import { METHOD_LABEL, rs } from "@/lib/format";

/**
 * Pays udhaar: either one entry (`entry`) or a party's whole balance, oldest first (`party` + `due`).
 */
export function PayDialog({ open, onOpenChange, entry, party, due }) {
  const { changed } = useData();
  const left = entry ? entry.amount - entry.paid : due;
  const [form, setForm] = useState({ amount: "", date: today(), method: "cash", note: "" });
  const [error, setError] = useState();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) {
      setForm({ amount: String(left ?? ""), date: today(), method: "cash", note: "" });
      setError(undefined);
    }
  }, [open, left]);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body = { ...form, amount: Number(form.amount), note: form.note || undefined };
      const meta = { kind: "payment", title: `Payment to ${entry?.party ?? party}` };
      const res = entry ? await send("POST", `/expenses/${entry._id}/pay`, body, meta) : await send("POST", `/parties/${encodeURIComponent(party)}/settle`, body, meta);
      if (res?.queued) toast.info(`${rs(body.amount)} payment saved on this phone`, { description: "It syncs when you are online." });
      else toast.success(`${rs(body.amount)} paid to ${entry?.party ?? party}`);
      changed();
      onOpenChange(false);
    } catch (err) {
      setError(err.fields?.amount ?? err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px]">
        <form onSubmit={save} className="space-y-4">
          <DialogHeader className="pt-1 pr-10">
            <DialogTitle className="text-[19px] font-bold">Pay udhaar</DialogTitle>
            <DialogDescription>
              {entry?.party ?? party} is owed <strong className="text-foreground">{rs(left)}</strong>
              {entry ? ` for ${entry.item || entry.category?.name}` : " in total; oldest entries are paid first."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Amount (Rs)" error={error}>
              <TextInput type="number" min="1" step="any" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required className="text-[16px] font-semibold" />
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
            <Field label="Note">
              <TextInput value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="optional" />
            </Field>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" size="md" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" size="md" disabled={busy}>
              Record payment
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
