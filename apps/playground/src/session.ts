import { createSessionStore, newSession } from "@sphere/client";

export type Permission = "products" | "customers";

export const sessionStore = createSessionStore("sphere-playground-session");

/** A token as the server makes it, but without a signature, since nobody checks this one. */
function pretendToken(uid: number, username: string, roles: string[]) {
  const iat = Math.floor(Date.now() / 1000);
  const claims = JSON.stringify({ uid, sub: username, roles, iat, exp: iat + 3600 });
  return `header.${btoa(String.fromCharCode(...new TextEncoder().encode(claims)))}.signature`;
}

/** Lets everyone in. The name "viewer" shows what a user with fewer permissions sees. */
export async function login(username: string, password: string) {
  if (password === "wrong") throw new Error("The username or the password is wrong");
  const [token, permissions]: [string, Permission[]] =
    username === "viewer"
      ? [pretendToken(2, username, ["viewer"]), ["products"]]
      : [pretendToken(1, username, ["all"]), ["products", "customers"]];
  sessionStore.set(newSession(token, "refresh-token", permissions));
}

export async function logout() {
  sessionStore.set(null);
}
