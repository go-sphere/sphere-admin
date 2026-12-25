import {
  createAuth,
  createHttp,
  createSessionStore,
  type HttpInterceptor,
  newSession,
  type Session,
  unwrap,
  uploadFile,
} from "@sphere/client";
import { Api, type ApiDashV1LoginWithPasswordResponse, HttpClient } from "./generated";

export type { EntpbAdmin, EntpbAdminSession, EntpbKeyValueStore } from "./generated";

export const sessionStore = createSessionStore("sphere-dash-session");

/**
 * What every call passes through, in this order. This is the place for a header, a log of slow calls, or
 * an error status that means the same on every page. The access token is not one of them: see createAuth.
 */
const interceptors: HttpInterceptor[] = [];

function connect(send?: typeof fetch) {
  const customFetch = createHttp({ fetch: send, timeout: 30_000, interceptors });
  return new Api(new HttpClient({ baseUrl: "", customFetch })).api;
}

/** For the auth endpoints, which must not go through the refresh logic they implement. */
const publicApi = connect();

function toSession(tokens: ApiDashV1LoginWithPasswordResponse): Session {
  return newSession(tokens.access_token ?? "", tokens.refresh_token ?? "", tokens.permissions);
}

const auth = createAuth({
  store: sessionStore,
  refresh: async (refreshToken) =>
    toSession(await unwrap(publicApi.authRefreshCreate({ refresh_token: refreshToken }))),
});

/** The dash API. Call it as unwrap(api.xxx()) to get the payload or an ApiError. */
export const api = connect(auth.fetch);

export async function login(username: string, password: string): Promise<void> {
  sessionStore.set(toSession(await unwrap(publicApi.authLoginCreate({ username, password }))));
}

/** Ends the other sessions and goes on with a new one here. */
export async function changePassword(current: string, next: string): Promise<void> {
  const passwords = { old_password: current, new_password: next };
  sessionStore.set(toSession(await unwrap(api.accountPasswordCreate(passwords))));
}

/** Returns the URL of the image. Everyone who is logged in may upload. */
export async function uploadImage(file: File): Promise<string> {
  return uploadFile(await unwrap(api.uploadTokenCreate({ filename: file.name })), file);
}

export function logout(): Promise<void> {
  return auth.logout((refreshToken) =>
    unwrap(publicApi.authLogoutCreate({ refresh_token: refreshToken })),
  );
}
