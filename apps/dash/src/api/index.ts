import { createAuth, createSessionStore, newSession, type Session, unwrap } from "@sphere/client";
import { Api, type ApiDashV1LoginWithPasswordResponse, HttpClient } from "./generated";

export type { EntpbAdmin, EntpbAdminSession, EntpbKeyValueStore } from "./generated";

export const sessionStore = createSessionStore("sphere-dash-session");

/** For the auth endpoints, which must not go through the refresh logic they implement. */
const publicApi = new Api(new HttpClient({ baseUrl: "" })).api;

function toSession(tokens: ApiDashV1LoginWithPasswordResponse): Session {
  return newSession(tokens.access_token ?? "", tokens.refresh_token ?? "");
}

const auth = createAuth({
  store: sessionStore,
  refresh: async (refreshToken) =>
    toSession(await unwrap(publicApi.authRefreshCreate({ refresh_token: refreshToken }))),
});

/** The dash API. Call it as unwrap(api.xxx()) to get the payload or an ApiError. */
export const api = new Api(new HttpClient({ baseUrl: "", customFetch: auth.fetch })).api;

export async function login(username: string, password: string): Promise<void> {
  sessionStore.set(toSession(await unwrap(publicApi.authLoginCreate({ username, password }))));
}

export function logout(): Promise<void> {
  return auth.logout((refreshToken) =>
    unwrap(publicApi.authLogoutCreate({ refresh_token: refreshToken })),
  );
}
