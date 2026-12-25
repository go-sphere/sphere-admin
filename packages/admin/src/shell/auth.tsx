import { decodeJwt, type Session, type SessionStore } from "@sphere/client";
import { useQuery } from "@tanstack/react-query";
import { createContext, Fragment, type ReactNode, useContext, useSyncExternalStore } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { Forbidden } from "../parts/status";
import type { Login } from "./login-form";
import { ReloginDialog } from "./relogin-dialog";

/** Who is logged in, as the access token tells it. */
export interface User {
  id: number;
  username: string;
  roles: string[];
}

export function userOf(session: Session | null): User | null {
  if (!session) return null;
  const { uid = 0, sub = "", roles = [] } = decodeJwt(session.accessToken);
  return { id: uid, username: sub, roles };
}

/** Says what a session may do, from its token or by asking the server. */
export type PermissionSource = (session: Session) => readonly string[] | Promise<readonly string[]>;

/** The first part of the key under which the answer of a PermissionSource is kept. */
export const PERMISSIONS_KEY = "sphere-permissions";

interface AuthValue {
  user: User | null;
  /** Decides what to show. The server decides what is allowed. */
  can: (permission: string) => boolean;
}

interface AuthState extends AuthValue {
  /** Set until the permissions are known. The error is that of the last try, and null while it runs. */
  waiting: { error: Error | null; retry: () => void } | null;
  /** Set when the server has ended the session and the page should ask for a new login. */
  relogin: { login: Login; logout: () => void } | null;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider(props: {
  store: SessionStore;
  /** Without it the permissions of the session count, which came with the tokens. */
  permissions?: PermissionSource;
  /**
   * Lets the page stay when the server ends the session: a dialog asks for a new login over it. Without
   * it RequireAuth goes to /login.
   */
  relogin?: Login;
  children: ReactNode;
}) {
  const { store, permissions: source, relogin, children } = props;
  const live = useSyncExternalStore(store.subscribe, store.get);
  const ended = useSyncExternalStore(store.subscribe, store.ended);
  const session = live ?? (relogin ? ended : null);
  const user = userOf(session);
  // By user, not by token: a refresh keeps the last answer until the next one is there.
  const query = useQuery({
    queryKey: [PERMISSIONS_KEY, user?.id],
    queryFn: async () => {
      const current = store.get() ?? session;
      return current && source ? await source(current) : [];
    },
    enabled: source !== undefined && user !== null,
    staleTime: Number.POSITIVE_INFINITY,
  });
  const permissions = source ? query.data : session?.permissions;
  const value: AuthState = {
    user,
    can: (permission) => permissions?.includes(permission) ?? false,
    waiting:
      user && !permissions
        ? { error: query.isFetching ? null : query.error, retry: () => void query.refetch() }
        : null,
    relogin: !live && session && relogin ? { login: relogin, logout: () => store.set(null) } : null,
  };
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuthState(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}

export function useAuth(): AuthValue {
  return useAuthState();
}

/**
 * Renders children for a logged-in user, and otherwise goes to /login and back afterwards. A session
 * that the server ended counts as logged in when AuthProvider has relogin.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, relogin } = useAuthState();
  const location = useLocation();
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  // The key drops the page's state when someone else logs in, here or in another tab.
  return (
    <Fragment key={user.id}>
      {children}
      {relogin && (
        <ReloginDialog username={user.username} login={relogin.login} onLogout={relogin.logout} />
      )}
    </Fragment>
  );
}

/** A layout route that renders its child route only with permission, or with null for every user. */
export function RequirePermission({ permission }: { permission: string | null }) {
  const { can } = useAuth();
  return permission === null || can(permission) ? <Outlet /> : <Forbidden />;
}

/** Renders children only with permission. */
export function Can({ permission, children }: { permission: string; children: ReactNode }) {
  return useAuth().can(permission) ? children : null;
}
