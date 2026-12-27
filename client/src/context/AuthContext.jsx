import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, forgetCopies, getSession, onSessionExpired, setSession, unreachable } from "@/lib/api";
import { setLocked } from "@/lib/lock";
import { isOnline, onNetworkChange, setOnline } from "@/lib/network";
import { flush, setQueueTenant } from "@/lib/offlineQueue";
import { checkPin, rememberPin, updateKnownUser } from "@/lib/secrets";

const AuthContext = createContext(null);

/** How long a sign-in lasts. The server's token says the same. */
export const SESSION_HOURS = 10;

/**
 * People sign in with their email and password; PINs are only used to unlock an active session.
 */
export function AuthProvider({ children }) {
  const [phase, setPhase] = useState("loading");
  const [session, setSessionState] = useState(null);
  const [ended, setEnded] = useState(null);

  const keep = useCallback((s) => {
    if (s?.user?.farmId) setQueueTenant(s.user.farmId, s.user.email);
    setSession(s);
    setSessionState(s);
  }, []);

  const signOut = useCallback(
    (reason) => {
      keep(null);
      setLocked(false);
      setEnded(typeof reason === "string" ? reason : null);
      setPhase("signedOut");
    },
    [keep],
  );

  const accept = useCallback(
    (res) => {
      forgetCopies();
      keep({ token: res.token, expiresAt: res.expiresAt, user: res.user });
      setLocked(false);
      setEnded(null);
      setPhase("signedIn");
      setTimeout(flush, 300);
    },
    [keep],
  );

  // first look: a saved sign-in still within its 10 hours opens the app at once, even offline
  useEffect(() => {
    onSessionExpired(() => signOut("Your 10-hour session has ended. Sign in with your email and password again."));
    const saved = getSession();
    if (saved?.token && saved.expiresAt > Date.now()) {
      setSessionState(saved);
      setLocked(Boolean(saved.user?.hasPin));
      setPhase("signedIn");
      api.get("/auth/me").then((user) => keep({ ...getSession(), user })).catch(() => {});
      return;
    }
    if (saved) {
      setEnded(saved.expiresAt > Date.now() ? "Sign in with your email and password to continue." : `Your ${SESSION_HOURS}-hour session has ended. Sign in with your email and password again.`);
    }
    setSession(null);
    api
      .get("/auth/status")
      .then(({ needsSetup, needsPinSetup }) => setPhase(needsSetup ? "setup" : needsPinSetup ? "pinSetup" : "signedOut"))
      .catch(() => setPhase("signedOut"));
  }, [signOut, keep]);

  // the 10 hours run out: sign out, wherever the person is in the app
  useEffect(() => {
    if (phase !== "signedIn" || !session?.expiresAt) return;
    const end = () => signOut(`Your ${SESSION_HOURS}-hour session has ended. Sign in with your email and password again.`);
    const left = session.expiresAt - Date.now();
    if (left <= 0) {
      end();
      return;
    }
    const t = setTimeout(end, left);
    // a phone that slept through the end notices when it wakes
    const wake = () => document.visibilityState === "visible" && (getSession()?.expiresAt ?? 0) <= Date.now() && end();
    document.addEventListener("visibilitychange", wake);
    return () => {
      clearTimeout(t);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [phase, session?.expiresAt, signOut]);

  useEffect(
    () =>
      onNetworkChange(() => {
        const current = getSession();
        if (isOnline() && current?.token && !current.user?.farmId) {
          api.get("/auth/me").then((user) => keep({ ...getSession(), user })).catch(() => {});
        }
      }),
    [keep],
  );

  const value = useMemo(() => {
    const user = session?.user ?? null;
    return {
      phase,
      user,
      session,
      ended,
      offlineSession: Boolean(session && !session.token),
      async setupPin(body) {
        const res = await api.post("/auth/pin-setup", body);
        await rememberPin(res.user.email, body.pin, res.user);
        accept(res);
      },
      async setup(body) {
        const res = await api.post("/auth/setup", body);
        await rememberPin(body.email, body.pin, res.user);
        accept(res);
      },
      async passwordSignIn(body) {
        accept(await api.post("/auth/login", body));
      },
      signOut: () => {
        signOut();
        forgetCopies();
      },
      lock: () => setLocked(true),
      /** Opens the lock screen. Online the server checks the PIN; offline this phone does. */
      async unlock(pin) {
        if (session?.token && isOnline()) {
          try {
            await api.post("/auth/unlock", { pin });
            await rememberPin(user.email, pin, user);
            setLocked(false);
            return;
          } catch (err) {
            if (err.status === 401) {
              signOut("Too many incorrect PIN attempts. Sign in with your email and password.");
              throw err;
            }
            if (!unreachable(err)) throw err;
            setOnline(false);
          }
        }
        const ok = await checkPin(user.email, pin);
        if (ok === null) throw new Error("This phone cannot check this PIN offline yet. Connect once to verify it.");
        if (!ok) throw new Error("That PIN is not right.");
        setLocked(false);
      },
      async setPin(pin) {
        const updated = await api.post("/auth/set-pin", { pin });
        await rememberPin(updated.email, pin, updated);
        const current = getSession();
        if (!current) throw new Error("Your session ended. Enter your PIN again.");
        keep({ ...current, user: updated });
        return updated;
      },
      async updateProfile(profile) {
        const updated = await api.patch("/auth/profile", profile);
        const current = getSession();
        if (!current) throw new Error("Your session ended. Enter your PIN again.");
        keep({ ...current, user: updated });
        updateKnownUser(updated.email, updated);
        return updated;
      },
      isOwner: user?.role === "owner",
      canWrite: user?.role === "owner" || user?.role === "manager",
    };
  }, [phase, session, ended, accept, keep, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
