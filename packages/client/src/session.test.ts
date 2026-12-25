import { describe, expect, it } from "vitest";
import { decodeJwt } from "./jwt";
import { createSessionStore, newSession } from "./session";

function token(claims: object) {
  const bytes = new TextEncoder().encode(JSON.stringify(claims));
  const payload = btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_");
  return `header.${payload}.signature`;
}

it("decodes non-ASCII claims", () => {
  expect(decodeJwt(token({ sub: "管理员", uid: 346705428234309, roles: ["all"] }))).toEqual({
    sub: "管理员",
    uid: 346705428234309,
    roles: ["all"],
  });
});

it("rejects a malformed token", () => {
  expect(() => decodeJwt("nope")).toThrow();
});

it("derives the expiry from the token's lifetime, whatever the server's clock says", () => {
  const { expiresAt } = newSession(token({ iat: 1000, exp: 4600 }), "refresh");
  expect(Math.abs(expiresAt - (Date.now() + 3_600_000))).toBeLessThan(1000);
});

it("ends a session that was stored before sessions had permissions", () => {
  const stored = { accessToken: "a", refreshToken: "r", expiresAt: Date.now() + 1000 };
  const open = (value: object) => {
    const storage = { getItem: () => JSON.stringify(value) } as unknown as Storage;
    return createSessionStore("session", storage).get();
  };
  expect(open(stored)).toBeNull();
  expect(open({ ...stored, permissions: ["admin"] })?.permissions).toEqual(["admin"]);
});

describe("a session that the server ended", () => {
  const session = { accessToken: "a", refreshToken: "r", expiresAt: 1, permissions: [] };

  /** Tabs that share one storage. Call reload for the "storage" event. */
  function tabs() {
    const items = new Map<string, string>();
    const storage = {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => items.set(key, value),
      removeItem: (key: string) => items.delete(key),
    } as unknown as Storage;
    return () => createSessionStore("session", storage);
  }

  it("is known to every tab that had it, and to no page that starts later", () => {
    const open = tabs();
    const first = open();
    first.set(session);
    const second = open();
    first.end();
    second.reload();
    for (const store of [first, second]) {
      expect(store.get()).toBeNull();
      expect(store.ended()).toEqual(session);
    }
    expect(open().ended()).toBeNull();
  });

  it("is over after a login or a logout", () => {
    const store = tabs()();
    store.set(session);
    store.end();
    store.set(session);
    expect([store.get(), store.ended()]).toEqual([session, null]);
    store.end();
    store.set(null);
    expect([store.get(), store.ended()]).toEqual([null, null]);
  });
});
