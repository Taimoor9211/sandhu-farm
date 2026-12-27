import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ArchiveRestore, Camera, CloudUpload, Database, Download, Lock, Pencil, RotateCcw, Sprout, Trash2, Upload, UserPlus, Users, UserRound } from "lucide-react";
import { Button } from "@/components/Button";
import { Card, CardTitle } from "@/components/Card";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/Dialog";
import { Field, TextInput } from "@/components/Field";
import { SelectInput } from "@/components/Select";
import { Badge, CategoryIcon } from "@/components/Misc";
import { Page, PageHeader } from "@/components/PageHeader";
import { UserAvatar } from "@/components/UserAvatar";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { useApi } from "@/hooks/useApi";
import { api, forgetCopies } from "@/lib/api";
import { thisMonth, today } from "@/lib/dates";
import { ROLE_LABEL } from "@/lib/format";
import { SetPinDialog } from "@/components/SetPinDialog";
import { SESSION_HOURS } from "@/context/AuthContext";
import { setAutoLockMinutes, useAutoLock } from "@/lib/lock";
import { useOnline } from "@/lib/network";
import { discardAll, flush, useQueue } from "@/lib/offlineQueue";

/** The lock PIN and how soon the app locks itself. */
function SecurityCard() {
  const { user, lock, session, offlineSession } = useAuth();
  const minutes = useAutoLock();
  const [pin, setPin] = useState(false);
  const ends = session?.expiresAt ? new Date(session.expiresAt).toLocaleTimeString("en-PK", { hour: "numeric", minute: "2-digit" }) : null;
  return (
    <Card id="lock">
      <CardTitle title="Lock screen & sign-in" action={<Lock className="size-5 text-fern-600" />} />
      <div className="space-y-4 text-[13.5px]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold">4-digit PIN</p>
            <p className="text-muted-foreground">{user.hasPin ? "Set. The app opens with it when it locks." : "Not set yet. Without a PIN the app does not lock itself."}</p>
          </div>
          <div className="flex gap-2">
            {user.hasPin && (
              <Button variant="outline" size="md" onClick={lock}>
                Lock now
              </Button>
            )}
            <Button size="md" onClick={() => setPin(true)} disabled={offlineSession}>
              {user.hasPin ? "Change PIN" : "Set PIN"}
            </Button>
          </div>
        </div>
        <Field label="Lock by itself after" hint="When the phone is not used for this long, or the app was in the background">
          <SelectInput value={minutes} onValueChange={setAutoLockMinutes} disabled={!user.hasPin}>
            <option value="1">1 minute</option>
            <option value="5">5 minutes</option>
            <option value="15">15 minutes</option>
            <option value="30">30 minutes</option>
            <option value="off">Never</option>
          </SelectInput>
        </Field>
        <p className="rounded-xl bg-muted/60 px-3 py-2.5 text-[12.5px] text-muted-foreground">
          Your sign-in lasts {SESSION_HOURS} hours{ends ? `; this one ends at ${ends}` : ""}. After that, sign in again with your email and password.
        </p>
      </div>
      <SetPinDialog open={pin} onOpenChange={setPin} />
    </Card>
  );
}

function MyProfileCard() {
  const { user, updateProfile, offlineSession } = useAuth();
  const online = useOnline();
  const fileInput = useRef(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: user.name || "", phone: user.phone || "" });
  useEffect(() => setForm({ name: user.name || "", phone: user.phone || "" }), [user.name, user.phone]);
  const dirty = form.name.trim() !== user.name || form.phone.trim() !== (user.phone || "");
  const set = (field) => (event) => setForm((value) => ({ ...value, [field]: event.target.value }));

  const upload = async (event) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      toast.error("Choose a PNG, JPG or WebP image.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Choose an image smaller than 10 MB.");
      return;
    }

    setBusy(true);
    let bitmap;
    try {
      if (!globalThis.createImageBitmap) throw new Error("This browser cannot process the image.");
      bitmap = await globalThis.createImageBitmap(file);
      const scale = Math.min(1, 256 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("This browser cannot process the image.");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const webp = canvas.toDataURL("image/webp", 0.82);
      const avatar = webp.startsWith("data:image/webp;") ? webp : canvas.toDataURL("image/png");
      if (avatar.length > 500_000) throw new Error("This image could not be reduced enough. Choose a smaller image.");
      await updateProfile({ avatar });
      toast.success("Profile picture saved");
    } catch (err) {
      toast.error(err.message || "The profile picture could not be saved.");
    } finally {
      bitmap?.close();
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await updateProfile({ avatar: null });
      toast.success("Profile picture removed");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const saveDetails = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await updateProfile({ name: form.name.trim(), phone: form.phone.trim() || null });
      toast.success("Profile details saved");
    } catch (err) {
      toast.error(err.message || "Profile details could not be saved.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardTitle title="My profile" hint="Your details and picture appear in the account menu." action={<UserRound className="size-5 text-fern-600" />} />
      <div className="grid gap-5 sm:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)]">
        <div className="flex items-center gap-4 sm:items-start">
          <UserAvatar user={user} className="size-20 shrink-0 text-2xl" />
          <div className="space-y-2">
            <p className="text-[13px] text-muted-foreground">Upload a picture or use your initials. PNG, JPG or WebP.</p>
            <div className="flex flex-wrap gap-2">
              <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" aria-label="Choose profile picture" className="sr-only" onChange={upload} />
              <Button type="button" size="sm" variant="outline" onClick={() => fileInput.current?.click()} disabled={busy || !online || offlineSession}>
                <Camera /> {busy ? "Saving…" : user.avatar ? "Change picture" : "Upload picture"}
              </Button>
              {user.avatar && (
                <Button type="button" size="sm" variant="ghost" onClick={remove} disabled={busy || !online || offlineSession}>
                  Remove
                </Button>
              )}
            </div>
            {(!online || offlineSession) && <p className="text-[12px] text-muted-foreground">{offlineSession ? "Reconnect online to update your profile." : "Connect to the internet to update your profile."}</p>}
          </div>
        </div>
        <form onSubmit={saveDetails} className="grid gap-3 sm:grid-cols-2">
          <Field label="Name">
            <TextInput value={form.name} onChange={set("name")} autoComplete="name" maxLength={80} minLength={2} required />
          </Field>
          <Field label="Phone">
            <TextInput value={form.phone} onChange={set("phone")} autoComplete="tel" maxLength={40} />
          </Field>
          <Field label="Email" hint="Your sign-in email cannot be changed here." className="sm:col-span-2">
            <TextInput type="email" value={user.email} readOnly />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" size="md" disabled={busy || !dirty || !online || offlineSession}>
              {busy ? "Saving…" : "Save profile"}
            </Button>
          </div>
        </form>
      </div>
    </Card>
  );
}

/** What is saved on this phone and not yet on the server. */
function SyncCard() {
  const online = useOnline();
  const { items, failed, syncing } = useQueue();
  const [clearing, setClearing] = useState(false);
  return (
    <Card>
      <CardTitle title="Offline & sync" action={<CloudUpload className="size-5 text-fern-600" />} />
      <div className="space-y-3 text-[13.5px]">
        <p className="text-muted-foreground">
          Without internet the app keeps working: entries are saved on this phone and sent to the server by themselves when the internet is back.
        </p>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5">
          <span>
            <span className="font-semibold">{online ? "Online" : "Offline"}</span>
            <span className="text-muted-foreground"> · {items.length} waiting{failed.length ? `, ${failed.length} could not sync` : ""}</span>
          </span>
          <div className="flex gap-2">
            {(items.length > 0 || failed.length > 0) && (
              <Button variant="outline" size="sm" onClick={() => setClearing(true)}>
                Discard
              </Button>
            )}
            <Button size="sm" onClick={flush} disabled={!online || !items.length || syncing}>
              {syncing ? "Syncing…" : "Sync now"}
            </Button>
          </div>
        </div>
      </div>
      <ConfirmDialog open={clearing} onOpenChange={setClearing} title="Discard unsynced entries?" text={`${items.length + failed.length} entries saved on this phone will be thrown away and never reach the server. This cannot be undone.`} confirm="Discard" onConfirm={discardAll} />
    </Card>
  );
}

function DataManagementCard() {
  const online = useOnline();
  const { offlineSession } = useAuth();
  const { items, failed, syncing } = useQueue();
  const { changed } = useData();
  const fileInput = useRef(null);
  const [period, setPeriod] = useState("full");
  const [date, setDate] = useState(today());
  const [month, setMonth] = useState(thisMonth());
  const [downloading, setDownloading] = useState(false);
  const [candidate, setCandidate] = useState(null);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetPhrase, setResetPhrase] = useState("");
  const [resetBusy, setResetBusy] = useState(false);
  const hasPendingChanges = items.length > 0 || failed.length > 0 || syncing;
  const unavailable = !online || offlineSession;

  const downloadBackup = async () => {
    setDownloading(true);
    try {
      const params = period === "day" ? { period, date } : period === "month" ? { period, month } : { period };
      const backup = await api.get("/settings/backup", params);
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const href = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const stamp = period === "day" ? date : period === "month" ? month : today();
      anchor.href = href;
      anchor.download = `sandhu-farm-${period}-${stamp}.json`;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
      toast.success("Backup downloaded");
    } catch (err) {
      toast.error(err.message || "The backup could not be downloaded.");
    } finally {
      setDownloading(false);
    }
  };

  const chooseRestoreFile = async (event) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      toast.error("Choose a backup smaller than 15 MB.");
      return;
    }
    try {
      const backup = JSON.parse(await file.text());
      setCandidate({ fileName: file.name, backup });
      setRestoreOpen(true);
    } catch {
      toast.error("This file is not valid JSON.");
    }
  };

  const restoreBackup = async () => {
    setRestoreBusy(true);
    try {
      const result = await api.post("/settings/restore", candidate.backup);
      await discardAll();
      await forgetCopies();
      changed();
      toast.success(`Backup restored: ${result.restoredCounts.expenses} entries`);
      setRestoreOpen(false);
      setCandidate(null);
      window.location.reload();
    } catch (err) {
      toast.error(err.message || "The backup could not be restored.");
      return false;
    } finally {
      setRestoreBusy(false);
    }
  };

  const resetFarmData = async (event) => {
    event.preventDefault();
    if (resetPhrase !== "RESET FARM DATA" || hasPendingChanges) return;
    setResetBusy(true);
    try {
      await api.post("/settings/reset", { confirm: resetPhrase });
      await discardAll();
      await forgetCopies();
      changed();
      toast.success("Farm data reset. Your owner account and farm details were kept.");
      setResetOpen(false);
      window.location.reload();
    } catch (err) {
      toast.error(err.message || "Farm data could not be reset.");
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <Card>
      <CardTitle title="Backup & reset" hint="Download a backup to this device, restore it later, or clear farm records." action={<Database className="size-5 text-fern-600" />} />
      <div className="space-y-4 text-[13.5px]">
        <p className="text-[12px] text-muted-foreground">Backups contain records already saved on the server. Sync entries from every device first if you need them included.</p>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] sm:items-end">
          <Field label="Backup type">
            <SelectInput value={period} onValueChange={setPeriod}>
              <option value="full">Full farm backup</option>
              <option value="day">One day</option>
              <option value="month">One month</option>
            </SelectInput>
          </Field>
          {period === "day" ? (
            <Field label="Day">
              <TextInput type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            </Field>
          ) : period === "month" ? (
            <Field label="Month">
              <TextInput type="month" value={month} onChange={(event) => setMonth(event.target.value)} />
            </Field>
          ) : (
            <p className="pb-2 text-[12px] text-muted-foreground">Includes all farm records and farm details; sign-in accounts are not included.</p>
          )}
          <Button type="button" size="md" onClick={downloadBackup} disabled={unavailable || downloading}>
            <Download /> {downloading ? "Preparing…" : "Download"}
          </Button>
        </div>
        {period !== "full" && <p className="text-[12px] text-muted-foreground">Date/month files contain entries for that period and are for reference; use a full backup to restore the farm.</p>}
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <input ref={fileInput} type="file" accept=".json,application/json" aria-label="Choose a full farm backup" className="sr-only" onChange={chooseRestoreFile} />
          <Button type="button" size="md" variant="outline" onClick={() => fileInput.current?.click()} disabled={unavailable || hasPendingChanges}>
            <Upload /> Restore from backup
          </Button>
          <Button type="button" size="md" variant="danger" onClick={() => setResetOpen(true)} disabled={unavailable || hasPendingChanges}>
            <RotateCcw /> Reset farm data
          </Button>
        </div>
        {hasPendingChanges && (
          <p className="text-[12px] text-amber-700">Sync or discard this device’s {items.length + failed.length} waiting entries before restoring or resetting. Ask other devices to sync or discard their waiting entries too.</p>
        )}
        {unavailable && <p className="text-[12px] text-muted-foreground">{offlineSession ? "Reconnect online to manage backups and farm data." : "Connect to the internet to manage backups and farm data."}</p>}
      </div>

      <ConfirmDialog
        open={restoreOpen}
        onOpenChange={(open) => !restoreBusy && setRestoreOpen(open)}
        title="Replace farm data from backup?"
        text={`${candidate?.fileName ?? "This backup"} will replace this farm’s categories, expenses, workers, month-closes and farm details. Owner and sign-in accounts will remain. This cannot be undone; download a full backup first.`}
        confirm={restoreBusy ? "Restoring…" : "Restore backup"}
        onConfirm={restoreBackup}
      />
      <Dialog open={resetOpen} onOpenChange={(open) => !resetBusy && setResetOpen(open)}>
        <DialogContent className="sm:max-w-[460px]" showCloseButton={false}>
          <form onSubmit={resetFarmData} className="space-y-4">
            <DialogHeader className="pt-2">
              <DialogTitle className="text-lg font-semibold">Reset all farm data?</DialogTitle>
              <DialogDescription>All categories, expenses, workers, payroll records and month-closes will be permanently deleted. Your owner account, other sign-in accounts and farm details will remain. Download a full backup first. Other devices must sync or discard their offline entries before you reset.</DialogDescription>
            </DialogHeader>
            <Field label='Type "RESET FARM DATA" to confirm'>
              <TextInput value={resetPhrase} onChange={(event) => setResetPhrase(event.target.value)} autoComplete="off" />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" size="md" onClick={() => setResetOpen(false)} disabled={resetBusy}>
                Cancel
              </Button>
              <Button type="submit" variant="danger" size="md" disabled={resetBusy || resetPhrase !== "RESET FARM DATA" || hasPendingChanges}>
                <RotateCcw /> {resetBusy ? "Resetting…" : "Delete farm data"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function FarmProfile() {
  const { settings, setSettings } = useData();
  const { isOwner } = useAuth();
  const [form, setForm] = useState(settings);
  useEffect(() => setForm(settings), [settings]);
  const save = async (e) => {
    e.preventDefault();
    try {
      const { farmName, ownerName, phone, address, currency } = form;
      setSettings(await api.put("/settings", { farmName, ownerName: ownerName || undefined, phone: phone || undefined, address: address || undefined, currency }));
      toast.success("Farm details saved");
    } catch (err) {
      toast.error(err.message);
    }
  };
  const set = (p) => setForm((f) => ({ ...f, ...p }));
  return (
    <Card>
      <CardTitle title="Farm profile" hint="Shown in the top bar and on printed reports" action={<Sprout className="size-5 text-fern-600" />} />
      <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
        <Field label="Farm name">
          <TextInput value={form.farmName ?? ""} onChange={(e) => set({ farmName: e.target.value })} disabled={!isOwner} required />
        </Field>
        <Field label="Owner">
          <TextInput value={form.ownerName ?? ""} onChange={(e) => set({ ownerName: e.target.value })} disabled={!isOwner} />
        </Field>
        <Field label="Phone">
          <TextInput value={form.phone ?? ""} onChange={(e) => set({ phone: e.target.value })} disabled={!isOwner} />
        </Field>
        <Field label="Currency sign">
          <TextInput value={form.currency ?? "Rs"} onChange={(e) => set({ currency: e.target.value })} disabled={!isOwner} maxLength={6} />
        </Field>
        <Field label="Address" className="sm:col-span-2">
          <TextInput value={form.address ?? ""} onChange={(e) => set({ address: e.target.value })} disabled={!isOwner} placeholder="Village, tehsil, district" />
        </Field>
        {isOwner && (
          <div className="sm:col-span-2">
            <Button type="submit" size="md">
              Save details
            </Button>
          </div>
        )}
      </form>
    </Card>
  );
}

const blankUser = { name: "", email: "", phone: "", role: "manager", password: "", passwordConfirm: "", pin: "", pinConfirm: "" };

function UserDialog({ open, onOpenChange, editing, onSaved }) {
  const [form, setForm] = useState(blankUser);
  useEffect(() => {
    if (open) setForm(editing ? { ...blankUser, ...editing, password: "", passwordConfirm: "", pin: "", pinConfirm: "" } : blankUser);
  }, [open, editing]);
  const save = async (e) => {
    e.preventDefault();
    if ((!editing || form.password) && form.password !== form.passwordConfirm) {
      toast.error("The two passwords are not the same.");
      return;
    }
    if ((!editing || form.pin) && form.pin !== form.pinConfirm) {
      toast.error("The two PINs are not the same.");
      return;
    }
    try {
      if (editing) await api.patch(`/users/${editing.id}`, { name: form.name, phone: form.phone || undefined, role: form.role, ...(form.password && { password: form.password }), ...(form.pin && { pin: form.pin }) });
      else await api.post("/users", { name: form.name, email: form.email, phone: form.phone || undefined, role: form.role, password: form.password, pin: form.pin });
      toast.success(editing ? "Person updated" : `${form.name} can now sign in with their email and password`);
      onSaved();
      onOpenChange(false);
    } catch (err) {
      toast.error(Object.values(err.fields ?? {})[0] ?? err.message);
    }
  };
  const set = (p) => setForm((f) => ({ ...f, ...p }));
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <form onSubmit={save} className="space-y-4">
          <DialogHeader className="pt-1 pr-10">
            <DialogTitle className="text-[19px] font-bold">{editing ? "Edit person" : "Add a person"}</DialogTitle>
            <DialogDescription>Manager: adds and changes entries. Viewer: can only look. Owner: everything. Everyone signs in with email and password; the PIN is for the app lock.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name">
              <TextInput value={form.name} onChange={(e) => set({ name: e.target.value })} required />
            </Field>
            <Field label="Email">
              <TextInput type="email" value={form.email} onChange={(e) => set({ email: e.target.value })} required disabled={!!editing} />
            </Field>
            <Field label="Role">
              <SelectInput value={form.role} onValueChange={(role) => set({ role })}>
                {Object.entries(ROLE_LABEL).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label={editing ? "New password (optional)" : "Password"} hint={editing ? "Leave empty to keep the current password, if set. Older accounts without one need a new password to sign in." : "At least 8 characters. They will use this with their email to sign in."}>
              <TextInput type="password" value={form.password} onChange={(e) => set({ password: e.target.value })} autoComplete="new-password" minLength={8} required={!editing} />
            </Field>
            {(!editing || form.password) && (
              <Field label="Confirm password">
                <TextInput type="password" value={form.passwordConfirm} onChange={(e) => set({ passwordConfirm: e.target.value })} autoComplete="new-password" minLength={8} required />
              </Field>
            )}
            <Field label={editing ? "New 4-digit PIN (optional)" : "4-digit PIN"} hint={editing ? "Leave empty to keep the current lock PIN." : "This PIN unlocks the app after they sign in."}>
              <TextInput type="password" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} value={form.pin} onChange={(e) => set({ pin: e.target.value.replace(/\D/g, "").slice(0, 4) })} autoComplete="new-password" required={!editing} />
            </Field>
            {(!editing || form.pin) && (
              <Field label="Confirm PIN">
                <TextInput type="password" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} value={form.pinConfirm} onChange={(e) => set({ pinConfirm: e.target.value.replace(/\D/g, "").slice(0, 4) })} autoComplete="new-password" required />
              </Field>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" size="md" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" size="md">
              {editing ? "Save" : "Add person"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PeopleCard() {
  const { user } = useAuth();
  const { data, reload } = useApi("/users");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const remove = async () => {
    try {
      await api.delete(`/users/${removing.id}`);
      toast.success(`${removing.name} removed`);
      reload();
    } catch (err) {
      toast.error(err.message);
      throw err;
    }
  };
  return (
    <Card>
      <CardTitle
        title="People"
        hint="Each person signs in with their email and password. Their PIN is for the app lock."
        action={
          <Button size="sm" onClick={() => setOpen(true)}>
            <UserPlus /> Add
          </Button>
        }
      />
      <ul className="divide-y divide-border">
        {(data?.items ?? []).map((u) => (
          <li key={u.id} className="flex items-center gap-3 py-2.5">
            <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-wheat-300 to-wheat-500 text-[12px] font-bold text-white">{u.name.slice(0, 1)}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-semibold">
                {u.name} {u.id === user.id && <span className="text-[12px] font-normal text-muted-foreground">(you)</span>}
              </p>
              <p className="truncate text-[12px] text-muted-foreground">{u.email}</p>
            </div>
            <Badge tone={u.role === "owner" ? "fern" : u.role === "manager" ? "sky" : "muted"}>{ROLE_LABEL[u.role]}</Badge>
            <Button size="icon-sm" variant="ghost" aria-label={`Edit ${u.name}`} onClick={() => setEditing(u)}>
              <Pencil />
            </Button>
            {u.id !== user.id && (
              <Button size="icon-sm" variant="ghost" aria-label={`Remove ${u.name}`} onClick={() => setRemoving(u)}>
                <Trash2 />
              </Button>
            )}
          </li>
        ))}
      </ul>
      <UserDialog open={open || !!editing} onOpenChange={(o) => !o && (setOpen(false), setEditing(null))} editing={editing} onSaved={reload} />
      <ConfirmDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)} title={`Remove ${removing?.name}?`} text="They will no longer be able to sign in or unlock the app. Entries they made stay." confirm="Remove" onConfirm={remove} />
    </Card>
  );
}

function ArchivedCard() {
  const { changed } = useData();
  const { data, reload } = useApi("/categories", { archived: "true" });
  const archived = (data?.items ?? []).filter((c) => c.archived);
  if (!archived.length) return null;
  const restore = async (c) => {
    await api.patch(`/categories/${c._id}`, { archived: false });
    toast.success(`${c.name} restored to Categories`);
    changed();
    reload();
  };
  return (
    <Card>
      <CardTitle title="Archived categories" hint="Hidden from lists; existing entries remain in reports" />
      <ul className="divide-y divide-border">
        {archived.map((c) => (
          <li key={c._id} className="flex items-center gap-3 py-2.5">
            <CategoryIcon category={c} size="sm" />
            <span className="flex-1 text-[14px] font-semibold">{c.name}</span>
            <Button size="sm" variant="outline" onClick={() => restore(c)}>
              <ArchiveRestore /> Restore
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

const SETTINGS_SECTIONS = [
  { value: "profile", title: "My Profile" },
  { value: "farm", title: "Farm Details" },
  { value: "people", title: "People" },
  { value: "data", title: "Offline & Data" },
];

/** Settings for profile, farm details, users, app lock, archived categories, and offline sync. */
export function SettingsPage() {
  const { isOwner, canWrite } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedSection = searchParams.get("tab");
  const activeSection = SETTINGS_SECTIONS.find((section) => section.value === requestedSection) || SETTINGS_SECTIONS[0];
  const active = activeSection.value;

  return (
    <Page>
      <PageHeader title="Settings" description="Your profile, farm details, people and app lock." />
      <div role="tablist" aria-label="Settings sections" className="flex max-w-full gap-5 overflow-x-auto border-b border-border">
        {SETTINGS_SECTIONS.map((section) => (
          <button
            key={section.value}
            id={`settings-tab-${section.value}`}
            role="tab"
            type="button"
            aria-selected={active === section.value}
            aria-controls="settings-panel"
            onClick={() => setSearchParams({ tab: section.value }, { replace: true })}
            className={`shrink-0 border-b-2 px-1 py-3 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fern-600 ${active === section.value ? "border-fern-600 text-fern-700" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            {section.title}
          </button>
        ))}
      </div>
      <div id="settings-panel" role="tabpanel" aria-labelledby={`settings-tab-${active}`} className="grid items-start gap-4 lg:grid-cols-2">
        {active === "profile" && (
          <div className="space-y-4 lg:col-span-2">
            <MyProfileCard />
            <SecurityCard />
          </div>
        )}
        {active === "farm" && (
          <div className="space-y-4 lg:col-span-2">
            <FarmProfile />
          </div>
        )}
        {active === "people" && (
          <div className="lg:col-span-2">
            {isOwner ? (
              <PeopleCard />
            ) : (
              <Card>
                <CardTitle title="People" action={<Users className="size-5 text-muted-foreground" />} />
                <p className="text-[13px] text-muted-foreground">Only the owner can add or remove people.</p>
              </Card>
            )}
          </div>
        )}
        {active === "data" && (
          <>
            <SyncCard />
            {isOwner && <DataManagementCard />}
            {canWrite && <ArchivedCard />}
          </>
        )}
      </div>
    </Page>
  );
}
