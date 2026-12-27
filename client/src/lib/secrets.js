/* PINs already verified online are kept as salted hashes for offline app unlock on this phone. */

const KEY = "sandhu-farm:offline-keys";
const ROUNDS = 150_000;

const bytes = (hex) => Uint8Array.from(hex.match(/../g) ?? [], (h) => parseInt(h, 16));
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

async function hash(secret, saltHex) {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", salt: bytes(saltHex), iterations: ROUNDS, hash: "SHA-256" }, material, 256));
}

const read = () => {
  try {
    const all = JSON.parse(localStorage.getItem(KEY)) ?? {};
    let cleaned = false;
    for (const entry of Object.values(all)) {
      if (!entry || typeof entry !== "object") continue;
      if ("password" in entry) {
        delete entry.password;
        cleaned = true;
      }
      if ("salt" in entry) {
        delete entry.salt;
        cleaned = true;
      }
    }
    if (cleaned) localStorage.setItem(KEY, JSON.stringify(all));
    return all;
  } catch {
    return {};
  }
};
const write = (all) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* private mode */
  }
};
const usable = () => Boolean(globalThis.crypto?.subtle);

export async function rememberPin(email, pin, user) {
  if (!usable()) return;
  const all = read();
  const key = email.toLowerCase();
  const existing = all[key] ?? {};
  const pinSalt = hex(crypto.getRandomValues(new Uint8Array(16)));
  all[key] = { ...existing, user: user ?? existing.user, pinSalt, pin: await hash(pin, pinSalt) };
  write(all);
}

export function updateKnownUser(email, user) {
  const all = read();
  const key = email.toLowerCase();
  if (!all[key]) return;
  all[key] = { ...all[key], user };
  write(all);
}

/** true / false when this phone knows the PIN, null when it cannot tell. */
export async function checkPin(email, pin) {
  const e = read()[email.toLowerCase()];
  if (!usable() || !e?.pin) return null;
  return (await hash(pin, e.pinSalt)) === e.pin;
}

export const forgetSecrets = (email) => {
  const all = read();
  delete all[email?.toLowerCase()];
  write(all);
};
