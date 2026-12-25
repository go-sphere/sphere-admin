import { decodeJwt, type Grants, isAllowed, type Session, type SessionStore } from "@sphere/client";
import {
  createContext,
  Fragment,
  type ReactNode,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { Forbidden } from "./status";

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

interface AuthValue {
  user: User | null;
  /** Decides what to show. The server decides what is allowed. */
  can: (permission: string) => boolean;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider(props: { store: SessionStore; grants: Grants; children: ReactNode }) {
  const { store, grants, children } = props;
  const session = useSyncExternalStore(store.subscribe, store.get);
  const value = useMemo<AuthValue>(() => {
    const user = userOf(session);
    return {
      user,
      can: (permission) => user !== null && isAllowed(grants, user.roles, permission),
    };
  }, [session, grants]);
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}

/** Renders children for a logged-in user, and otherwise goes to /login and back afterwards. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  // The key drops the page's state when another tab logs in as someone else.
  return <Fragment key={user.id}>{children}</Fragment>;
}

/** A layout route that renders its child route only with permission. */
export function RequirePermission({ permission }: { permission: string }) {
  return useAuth().can(permission) ? <Outlet /> : <Forbidden />;
}

/** Renders children only with permission. */
export function Can({ permission, children }: { permission: string; children: ReactNode }) {
  return useAuth().can(permission) ? children : null;
}
