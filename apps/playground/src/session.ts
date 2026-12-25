import { createSessionStore, decodeJwt, newSession, type Session } from "@sphere/client";

export type Permission = "products" | "customers";

export const sessionStore = createSessionStore("sphere-playground-session");

/** A token as the server makes it, but without a signature, since nobody checks this one. */
function pretendToken(uid: number, username: string, roles: string[]) {
  const iat = Math.floor(Date.now() / 1000);
  const claims = JSON.stringify({ uid, sub: username, roles, iat, exp: iat + 3600 });
  return `header.${btoa(String.fromCharCode(...new TextEncoder().encode(claims)))}.signature`;
}

const granted: Record<string, Permission[]> = {
  all: ["products", "customers"],
  viewer: ["products"],
};

/**
 * What a session may do, from the roles in its token. A function that asks the server instead returns a
 * promise. Neither is needed when the login response has the permissions, as in apps/dash.
 */
export function permissionsOf(session: Session): Permission[] {
  const { roles = [] } = decodeJwt(session.accessToken);
  return roles.flatMap((role) => granted[role] ?? []);
}

/** Lets everyone in. The name "viewer" shows what a user with fewer permissions sees. */
export async function login(username: string, password: string) {
  if (password === "wrong") throw new Error("The username or the password is wrong");
  const token =
    username === "viewer"
      ? pretendToken(2, username, ["viewer"])
      : pretendToken(1, username, ["all"]);
  sessionStore.set(newSession(token, "refresh-token"));
}

export async function logout() {
  sessionStore.set(null);
}
