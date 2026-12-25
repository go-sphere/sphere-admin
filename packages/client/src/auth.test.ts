import { describe, expect, it, vi } from "vitest";
import { createAuth } from "./auth";
import { ApiError } from "./error";
import { createSessionStore, type Session } from "./session";

const KEY = "session";
const HOUR = 3_600_000;

class MemoryStorage {
  private readonly items = new Map<string, string>();
  getItem = (key: string) => this.items.get(key) ?? null;
  setItem = (key: string, value: string) => void this.items.set(key, value);
  removeItem = (key: string) => void this.items.delete(key);
}

/** A mutex with the one LockManager method createAuth uses, shared by the "tabs" of a test. */
function fakeLocks() {
  let tail: Promise<unknown> = Promise.resolve();
  return {
    request(_name: string, task: () => Promise<unknown>) {
      const run = tail.then(task);
      tail = run.catch(() => {});
      return run;
    },
  } as unknown as LockManager;
}

const session = (n: number, expiresAt = Date.now() + HOUR): Session => ({
  accessToken: `access-${n}`,
  refreshToken: `refresh-${n}`,
  expiresAt,
  permissions: [],
});

/** A server that rotates tokens like the dash API: a refresh token works once. */
function fakeServer(valid = 1) {
  const state = { valid, requests: [] as string[] };
  return {
    state,
    fetch: vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const token = new Headers(init?.headers).get("Authorization") ?? "";
      state.requests.push(token);
      return new Response(null, { status: token === `Bearer access-${state.valid}` ? 200 : 401 });
    }),
    refresh: vi.fn(async (refreshToken: string) => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      if (refreshToken !== `refresh-${state.valid}`) throw new ApiError(401, 1000, "revoked");
      state.valid += 1;
      return session(state.valid);
    }),
  };
}

function openTab(
  storage: MemoryStorage,
  server: ReturnType<typeof fakeServer>,
  locks: LockManager | undefined,
) {
  const store = createSessionStore(KEY, storage as unknown as Storage);
  return { store, ...createAuth({ store, refresh: server.refresh, fetch: server.fetch, locks }) };
}

function storageWith(initial: Session) {
  const storage = new MemoryStorage();
  storage.setItem(KEY, JSON.stringify(initial));
  return storage;
}

describe("auth fetch", () => {
  it("sends no Authorization header and does not refresh when logged out", async () => {
    const server = fakeServer();
    const tab = openTab(new MemoryStorage(), server, fakeLocks());
    expect((await tab.fetch("/x")).status).toBe(401);
    expect(server.state.requests).toEqual([""]);
    expect(server.refresh).not.toHaveBeenCalled();
  });

  it("refreshes before sending when the token is about to expire", async () => {
    const server = fakeServer();
    const tab = openTab(storageWith(session(1, Date.now() + 1000)), server, fakeLocks());
    expect((await tab.fetch("/x")).status).toBe(200);
    expect(server.state.requests).toEqual(["Bearer access-2"]);
  });

  it("refreshes once for concurrent 401s and replays every request", async () => {
    const server = fakeServer();
    const tab = openTab(storageWith(session(1)), server, fakeLocks());
    // The server no longer accepts access-1, but refresh-1 is still good.
    server.fetch.mockImplementation(async (_input, init) => {
      const token = new Headers(init?.headers).get("Authorization");
      return new Response(init?.body as string, {
        status: token === "Bearer access-2" ? 200 : 401,
      });
    });
    const responses = await Promise.all(
      ["a", "b", "c"].map((body) => tab.fetch("/x", { method: "POST", body })),
    );
    expect(responses.map((response) => response.status)).toEqual([200, 200, 200]);
    expect(await Promise.all(responses.map((response) => response.text()))).toEqual([
      "a",
      "b",
      "c",
    ]);
    expect(server.refresh).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["with locks", fakeLocks()],
    ["without locks", undefined],
  ])("keeps two tabs logged in when both refresh at once, %s", async (_name, locks) => {
    const server = fakeServer();
    const storage = storageWith(session(1, Date.now() + 1000));
    const tabs = [openTab(storage, server, locks), openTab(storage, server, locks)];
    const responses = await Promise.all(tabs.map((tab) => tab.fetch("/x")));
    expect(responses.map((response) => response.status)).toEqual([200, 200]);
    expect(tabs.map((tab) => tab.store.get()?.accessToken)).toEqual(["access-2", "access-2"]);
    if (locks) expect(server.refresh).toHaveBeenCalledTimes(1);
  });

  it.each([401, 403])("ends the session when the refresh answers %i", async (status) => {
    const server = fakeServer();
    const tab = openTab(storageWith(session(9)), server, fakeLocks());
    server.refresh.mockRejectedValue(new ApiError(status, 1000, "revoked"));
    expect((await tab.fetch("/x")).status).toBe(401);
    expect(tab.store.get()).toBeNull();
    expect(tab.store.ended()?.accessToken).toBe("access-9");
  });

  it.each([0, 429, 500])("keeps the session when the refresh fails with %i", async (status) => {
    const server = fakeServer();
    const tab = openTab(storageWith(session(9)), server, fakeLocks());
    server.refresh.mockRejectedValue(new ApiError(status, 0, "try later"));
    await expect(tab.fetch("/x")).rejects.toMatchObject({ status });
    expect(tab.store.get()?.accessToken).toBe("access-9");
  });

  it("uses a token that is still valid when the early refresh fails", async () => {
    const server = fakeServer();
    const tab = openTab(storageWith(session(1, Date.now() + 5000)), server, fakeLocks());
    server.refresh.mockRejectedValue(new ApiError(500, 0, "down"));
    expect((await tab.fetch("/x")).status).toBe(200);
  });
});

describe("logout", () => {
  it("revokes the token a running refresh produced, not the one it replaced", async () => {
    const server = fakeServer();
    const tab = openTab(storageWith(session(1, Date.now() + 1000)), server, fakeLocks());
    const revoke = vi.fn(async () => {});
    await Promise.all([tab.fetch("/x"), Promise.resolve().then(() => tab.logout(revoke))]);
    expect(revoke).toHaveBeenCalledWith("refresh-2");
    expect(tab.store.get()).toBeNull();
  });

  it("keeps the session when the server cannot be reached", async () => {
    const tab = openTab(storageWith(session(1)), fakeServer(), fakeLocks());
    await expect(tab.logout(() => Promise.reject(new ApiError(0, 0, "offline")))).rejects.toThrow();
    expect(tab.store.get()).not.toBeNull();
  });
});
