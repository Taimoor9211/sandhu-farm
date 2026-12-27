import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/Dialog";
import { PinPad } from "@/components/PinPad";
import { useAuth } from "@/context/AuthContext";

/** Sets or changes this person's PIN after they have authenticated. */
export function SetPinDialog({ open, onOpenChange, required = false }) {
  const { user, setPin } = useAuth();
  const hasPin = Boolean(user?.hasPin);
  const [step, setStep] = useState("first");
  const [first, setFirst] = useState("");
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (open) {
      setStep("first");
      setFirst("");
      setValue("");
      setError("");
      setSaved(false);
    }
  }, [open]);

  const changeOpen = (next) => {
    if (!next && required && !saved) return;
    onOpenChange(next);
  };

  const type = async (v) => {
    setError("");
    setValue(v);
    if (v.length < 4) return;
    if (step === "first") {
      setFirst(v);
      setValue("");
      setStep("again");
      return;
    }
    if (v !== first) {
      setError("The two PINs are not the same. Start again.");
      setValue("");
      setFirst("");
      setStep("first");
      return;
    }
    setBusy(true);
    try {
      await setPin(v);
      setSaved(true);
      toast.success("PIN saved", { description: "The app now locks itself when left alone, and opens with this PIN." });
      onOpenChange(false);
    } catch (err) {
      setError(err.message);
      setValue("");
      setStep("first");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader className="items-center pt-3 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-fern-100 text-fern-700 dark:bg-fern-900/50 dark:text-fern-300">
            <ShieldCheck className="size-6" />
          </span>
          <DialogTitle className="mt-1 text-[19px] font-bold">{hasPin ? "Change your PIN" : "Set your PIN"}</DialogTitle>
          <DialogDescription>{step === "again" ? "Type the same 4 digits again." : "Choose a unique 4-digit PIN to open the app."}</DialogDescription>
        </DialogHeader>
        <div className="pb-3">
          <PinPad value={value} wrong={Boolean(error)} message={busy ? "Saving…" : error} onChange={type} disabled={busy} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
