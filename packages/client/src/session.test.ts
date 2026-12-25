import { expect, it } from "vitest";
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
