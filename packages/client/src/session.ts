import { decodeJwt } from "./jwt";

export interface Session {
  accessToken: string;
  refreshToken: string;
  /** When the access token expires, in milliseconds on this machine's clock. */
  expiresAt: number;
  /** What the server allows the user, as it said when it issued the token. */
  permissions: readonly string[];
}

/**
 * Builds a session from a login or refresh response, which leaves out an empty list of permissions. The
 * expiry comes from the token's lifetime rather than its absolute time: with a clock that runs ahead,
 * the latter would make every request refresh first.
 */
export function newSession(
  accessToken: string,
  refreshToken: string,
  permissions: readonly string[] = [],
): Session {
  const { exp = 0, iat = 0 } = decodeJwt(accessToken);
  return { accessToken, refreshToken, expiresAt: Date.now() + (exp - iat) * 1000, permissions };
}

/** The one place that knows whether the user is logged in. Fits useSyncExternalStore. */
export interface SessionStore {
  get(): Session | null;
  set(session: Session | null): void;
  /** Reads storage again, for a change made by another tab that has not been announced yet. */
  reload(): Session | null;
  subscribe(listener: () => void): () => void;
}

function parse(raw: string | null): Session | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    const valid =
      typeof value?.accessToken === "string" &&
      typeof value.refreshToken === "string" &&
      typeof value.expiresAt === "number" &&
      Array.isArray(value.permissions);
    return valid ? value : null;
  } catch {
    return null;
  }
}

/** Keeps the session in storage under key and follows changes made by other tabs. */
export function createSessionStore(key: string, storage: Storage = localStorage): SessionStore {
  const listeners = new Set<() => void>();
  let raw = storage.getItem(key);
  let current = parse(raw);

  function update(next: string | null) {
    if (next === raw) return;
    raw = next;
    current = parse(next);
    for (const listener of listeners) listener();
  }

  const store: SessionStore = {
    get: () => current,
    set(session) {
      const next = session && JSON.stringify(session);
      if (next === null) storage.removeItem(key);
      else storage.setItem(key, next);
      update(next);
    },
    reload() {
      update(storage.getItem(key));
      return current;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  // "storage" fires only in the other tabs. The store lives as long as the page.
  globalThis.addEventListener?.("storage", () => store.reload());
  return store;
}
