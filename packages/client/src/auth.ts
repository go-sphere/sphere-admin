import { ApiError } from "./error";
import type { Session, SessionStore } from "./session";

/** Refresh this long before the access token expires. */
const REFRESH_AHEAD_MS = 30_000;
/** Without a lock, how long a tab that lost the refresh race waits for the winner's session. */
const RACE_GRACE_MS = 500;

export interface AuthOptions {
  store: SessionStore;
  /** Exchanges a refresh token for a new session. Must reject with ApiError. */
  refresh: (refreshToken: string) => Promise<Session>;
  fetch?: typeof fetch;
  /** Undefined outside a secure context, such as plain HTTP on an intranet address. */
  locks?: LockManager | undefined;
}

export interface Auth {
  /**
   * fetch with the access token attached. It refreshes an expiring token first, and on 401 refreshes
   * and sends the request once more, so a body must be replayable: not a stream.
   */
  fetch: typeof fetch;
  /**
   * Runs revoke with the current refresh token, then forgets the session. When revoke fails the
   * session is kept, because the server still accepts its cookie.
   */
  logout(revoke: (refreshToken: string | undefined) => Promise<unknown>): Promise<void>;
}

/**
 * A refresh token works once, and all tabs share one session. Two refreshes with the same token
 * would log one of them out, so a refresh is shared within the tab and locked across tabs.
 */
export function createAuth(options: AuthOptions): Auth {
  const { store, refresh } = options;
  const send = options.fetch ?? ((input, init) => fetch(input, init));
  const locks = "locks" in options ? options.locks : globalThis.navigator?.locks;
  let renewal: Promise<Session | null> | null = null;

  function exclusive<T>(task: () => Promise<T>): Promise<T> {
    return locks ? locks.request("sphere-session", task) : task();
  }

  /** The session another tab stored in place of the one holding refreshToken, or undefined. */
  function replaced(refreshToken: string): Session | null | undefined {
    const latest = store.reload();
    return latest?.refreshToken === refreshToken ? undefined : latest;
  }

  async function renewLocked(used: Session): Promise<Session | null> {
    const newer = replaced(used.refreshToken);
    if (newer !== undefined) return newer;
    try {
      const next = await refresh(used.refreshToken);
      store.set(next);
      return next;
    } catch (cause) {
      // Only a refused token ends the session. An outage or a rate limit does not.
      if (!(cause instanceof ApiError) || (cause.status !== 401 && cause.status !== 403)) {
        throw cause;
      }
      if (!locks) await new Promise((resolve) => setTimeout(resolve, RACE_GRACE_MS));
      const winner = replaced(used.refreshToken);
      if (winner !== undefined) return winner;
      store.set(null);
      return null;
    }
  }

  function renew(used: Session): Promise<Session | null> {
    renewal ??= exclusive(() => renewLocked(used)).finally(() => {
      renewal = null;
    });
    return renewal;
  }

  async function current(): Promise<Session | null> {
    const session = store.get();
    if (!session || session.expiresAt - Date.now() > REFRESH_AHEAD_MS) return session;
    try {
      return await renew(session);
    } catch (cause) {
      if (session.expiresAt > Date.now()) return session;
      throw cause;
    }
  }

  function sendAs(session: Session | null, input: RequestInfo | URL, init?: RequestInit) {
    const headers = new Headers(init?.headers);
    if (session) headers.set("Authorization", `Bearer ${session.accessToken}`);
    return send(input, { ...init, headers });
  }

  return {
    async fetch(input, init) {
      const session = await current();
      const response = await sendAs(session, input, init);
      if (response.status !== 401 || !session) return response;
      const renewed = await renew(session);
      return renewed ? sendAs(renewed, input, init) : response;
    },
    logout: (revoke) =>
      exclusive(async () => {
        await revoke(store.reload()?.refreshToken);
        store.set(null);
      }),
  };
}
