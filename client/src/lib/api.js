import { cacheClear, cacheGet, cachePut } from "./offlineDb";
import { setOnline } from "./network";

/* The one place the app talks to the server. Adds the sign-in token, keeps a copy of every answer it reads so the
   app still opens offline, turns failures into readable errors and tells the app when the session has ended. */

const BASE = (import.meta.env.VITE_API_URL ?? "/api").replace(/\/$/, "");
const SESSION_KEY = "sandhu-farm:session";

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
  /** { field: message } for highlighting a form. */
  get fields() {
    return Object.fromEntries((this.details ?? []).map((d) => [d.field, d.message]));
  }
}

/** The server could not be reached (as opposed to it answering "no"). */
export const unreachable = (err) => err instanceof ApiError && [0, 502, 503, 504].includes(err.status);

/** The saved sign-in: { token, expiresAt, user, offline }. */
export function getSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}
export function setSession(session) {
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    /* private mode */
  }
}
export const getToken = () => getSession()?.token ?? null;

let onExpired = () => {};
export const onSessionExpired = (fn) => {
  onExpired = fn;
};
/** The copies of answers are thrown away when someone signs out for good. */
export const forgetCopies = cacheClear;

function query(params) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params ?? {})) if (v !== undefined && v !== null && v !== "") q.set(k, v);
  const s = q.toString();
  return s ? `?${s}` : "";
}

const NO_COPY = /^\/(?:auth\/|settings\/backup)/;

export async function request(method, path, { body, params, signal, headers } = {}) {
  const url = `${path}${query(params)}`;
  const copyKey = method === "GET" && !NO_COPY.test(path) ? url : null;
  const token = getToken();
  /** Offline, a read gives the last answer this phone had; anything else is an error. */
  const offline = async (err) => {
    setOnline(false);
    if (copyKey) {
      const copy = await cacheGet(copyKey);
      if (copy !== undefined) return copy;
    }
    throw err;
  };
  let res;
  try {
    res = await fetch(`${BASE}${url}`, {
      method,
      signal,
      headers: { ...(body !== undefined && { "Content-Type": "application/json" }), ...(token && { Authorization: `Bearer ${token}` }), ...headers },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    return offline(new ApiError(0, "No internet. Showing what this phone has saved."));
  }
  if ([502, 503, 504].includes(res.status)) return offline(new ApiError(res.status, "The server is not reachable right now."));
  setOnline(true);
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // a wrong password or PIN is just a wrong answer; only a dead token ends the session
    if (res.status === 401 && token && !/^\/auth\/(login|unlock)/.test(path)) onExpired();
    throw new ApiError(res.status, data?.error ?? `The server answered ${res.status}`, data?.details);
  }
  if (copyKey && data !== null) cachePut(copyKey, data);
  return data;
}

export const api = {
  get: (path, params, opts) => request("GET", path, { params, ...opts }),
  post: (path, body, opts) => request("POST", path, { body: body ?? {}, ...opts }),
  put: (path, body, opts) => request("PUT", path, { body: body ?? {}, ...opts }),
  patch: (path, body, opts) => request("PATCH", path, { body: body ?? {}, ...opts }),
  delete: (path, opts) => request("DELETE", path, opts),
};
