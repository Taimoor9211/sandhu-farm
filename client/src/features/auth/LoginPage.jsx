import { useState } from "react";
import { CloudOff, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { Button } from "@/components/Button";
import { Field, TextInput } from "@/components/Field";
import { useAuth } from "@/context/AuthContext";
import { useOnline } from "@/lib/network";

const ERROR_BOX = "rounded-xl bg-red-50 px-3 py-2 text-[13px] font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300";
const SUBMIT = "h-12 w-full rounded-full bg-primary-gradient text-[15px] text-white";

/** A text box with an icon on the left, and a show/hide button for passwords. */
function IconInput({ icon: Icon, type, reveal, onReveal, ...props }) {
  const isPassword = type === "password";
  return (
    <div className="relative">
      <Icon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-muted-foreground" />
      <TextInput {...props} type={isPassword && reveal ? "text" : type} className={`pl-11 ${isPassword ? "pr-11" : ""}`} />
      {isPassword && (
        <button type="button" onClick={onReveal} aria-label={reveal ? "Hide password" : "Show password"} className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted">
          {reveal ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      )}
    </div>
  );
}

/** Email/password sign-in, owner setup and one-time PIN enrollment for existing farms. */
export function LoginPage() {
  const { phase, setup, setupPin, passwordSignIn, ended } = useAuth();
  const online = useOnline();
  const isSetup = phase === "setup";
  const isPinSetup = phase === "pinSetup";
  const isSignedOut = phase === "signedOut";
  const [form, setForm] = useState({ name: "", farmName: "Sandhu Farm", email: "", password: "", pin: "", pinConfirm: "" });
  const [creating, setCreating] = useState(false);
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (p) => setForm((f) => ({ ...f, ...p }));
  const toggleShow = () => setShow((s) => !s);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.pin !== form.pinConfirm) {
      setError("The two PINs are not the same.");
      return;
    }
    setBusy(true);
    try {
      if (createAccount) await setup({ name: form.name, farmName: form.farmName, email: form.email, password: form.password, pin: form.pin });
      else await setupPin({ email: form.email, password: form.password, pin: form.pin });
    } catch (err) {
      setError(Object.values(err.fields ?? {})[0] ?? err.message);
    } finally {
      setBusy(false);
    }
  };

  const signIn = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await passwordSignIn({ email: form.email, password: form.password });
    } catch (err) {
      setError(err.status === 0 ? "No internet. Connect to sign in with your email and password." : Object.values(err.fields ?? {})[0] ?? err.message);
    } finally {
      setBusy(false);
    }
  };

  const createAccount = isSetup || (isSignedOut && creating);
  const pinProps = (key) => ({
    type: "password",
    inputMode: "numeric",
    pattern: "[0-9]{4}",
    maxLength: 4,
    autoComplete: "new-password",
    required: true,
    value: form[key],
    onChange: (e) => set({ [key]: e.target.value.replace(/\D/g, "").slice(0, 4) }),
  });

  return (
    <main className="app-bg lock-screen fixed inset-0 z-[100] flex flex-col items-center overflow-y-auto px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="my-auto w-full max-w-[360px] shrink-0">
        <div className="relative mx-auto size-32">
          <img src="/sandhu-farm-logo.png" alt="Sandhu Farm" className="size-full object-contain" />
        </div>
        <h1 className="mt-4 text-center text-[22px] font-bold tracking-[-0.02em]">
          {createAccount ? "Create your farm account" : isPinSetup ? "Set the first PIN" : "Welcome back"}
        </h1>
        <p className="mt-1 text-center text-[13.5px] text-muted-foreground">
          {createAccount
            ? "Create a private farm workspace with your own owner account."
            : isPinSetup
              ? "The farm owner needs to verify once and choose a PIN. PINs for others can be assigned in Settings."
              : "Sign in to your farm account."}
        </p>

        {ended && !createAccount && !isPinSetup && <p className="mt-4 rounded-xl bg-wheat-50 px-3 py-2.5 text-left text-[13px] text-wheat-800 dark:bg-wheat-800/30 dark:text-wheat-100">{ended}</p>}
        {!online && (
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-muted px-3 py-2.5 text-left text-[13px] text-muted-foreground">
            <CloudOff className="mt-0.5 size-4 shrink-0" />
            {createAccount ? "No internet. Creating a farm account needs an internet connection." : isPinSetup ? "No internet. The first PIN must be set while online." : "No internet. Email and password sign-in needs an internet connection."}
          </p>
        )}

        {createAccount || isPinSetup ? (
          <form onSubmit={submit} className="mt-6 space-y-3.5">
            {createAccount && (
              <div className="grid grid-cols-2 gap-3">
                <Field label="Your name">
                  <TextInput value={form.name} onChange={(e) => set({ name: e.target.value })} autoComplete="name" required />
                </Field>
                <Field label="Farm name">
                  <TextInput value={form.farmName} onChange={(e) => set({ farmName: e.target.value })} required />
                </Field>
              </div>
            )}
            <Field label="Owner email">
              <IconInput icon={Mail} type="email" value={form.email} onChange={(e) => set({ email: e.target.value })} autoComplete="email" required />
            </Field>
            <Field label="Owner password" hint={createAccount ? "At least 8 characters." : undefined}>
              <IconInput icon={Lock} type="password" reveal={show} onReveal={toggleShow} value={form.password} onChange={(e) => set({ password: e.target.value })} autoComplete={isSetup ? "new-password" : "current-password"} minLength={isSetup ? 8 : undefined} required />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={createAccount ? "Choose a 4-digit PIN" : "New 4-digit PIN"}>
                <TextInput {...pinProps("pin")} />
              </Field>
              <Field label="Confirm PIN">
                <TextInput {...pinProps("pinConfirm")} />
              </Field>
            </div>
            {error && <p role="alert" className={ERROR_BOX}>{error}</p>}
            <Button type="submit" size="md" className={`${SUBMIT} mt-2`} disabled={busy || !online}>
              {busy ? "Please wait…" : createAccount ? "Create account" : "Set PIN"}
            </Button>
          </form>
        ) : isSignedOut ? (
          <form onSubmit={signIn} className="mt-6 space-y-3.5">
            <Field label="Email">
              <IconInput icon={Mail} type="email" value={form.email} onChange={(e) => set({ email: e.target.value })} autoComplete="email" required />
            </Field>
            <Field label="Password">
              <IconInput icon={Lock} type="password" reveal={show} onReveal={toggleShow} value={form.password} onChange={(e) => set({ password: e.target.value })} autoComplete="current-password" required />
            </Field>
            {error && <p role="alert" className={ERROR_BOX}>{error}</p>}
            <Button type="submit" size="md" className={`${SUBMIT} mt-2`} disabled={busy || !online}>
              {busy ? "Signing in…" : "Sign in"}
            </Button>
            <p className="pt-1 text-center text-[12px] text-muted-foreground">Stays signed in for 10 hours. Forgot your password? Ask the farm owner to set a new one in Settings › People.</p>
          </form>
        ) : null}

        {isSignedOut && (
          <Button type="button" variant="outline" size="md" className="mt-4 w-full rounded-full" onClick={() => { setError(""); setCreating((value) => !value); }}>
            {creating ? "Already have an account? Sign in" : "Create account"}
          </Button>
        )}
      </div>
    </main>
  );
}