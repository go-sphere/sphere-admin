import {
  AppShell,
  errorMessage,
  type NavItem,
  NotFound,
  RequireAuth,
  RequirePermission,
  RouteError,
} from "@sphere/admin";
import { Database, KeyRound, LayoutDashboard, ScrollText, Settings, Users } from "lucide-react";
import type { ComponentType } from "react";
import { createHashRouter, Navigate } from "react-router";
import { toast } from "sonner";
import type { Permission } from "./acl";
import { logout } from "./api";
import logo from "./assets/logo.webp";

type Load = () => Promise<ComponentType>;

interface PageRoute extends NavItem {
  permission: Permission;
  load: Load;
  /** The pages below it by relative path. They share its permission and its menu entry. */
  children?: Record<string, Load>;
}

/** Every page of the dashboard. A line here adds both the route and the menu entry; the first is home. */
const pages: PageRoute[] = [
  {
    path: "/overview",
    title: "Overview",
    group: "Operations",
    icon: LayoutDashboard,
    permission: "admin",
    load: async () => (await import("./features/overview/OverviewPage")).OverviewPage,
  },
  {
    path: "/logs",
    title: "Logs",
    group: "Operations",
    icon: ScrollText,
    permission: "admin",
    load: async () => (await import("./features/logs/LogsPage")).LogsPage,
  },
  {
    path: "/system",
    title: "System",
    group: "Operations",
    icon: Settings,
    permission: "admin",
    load: async () => (await import("./features/system/SystemPage")).SystemPage,
  },
  {
    path: "/admins",
    title: "Admins",
    group: "Access",
    icon: Users,
    permission: "admin",
    load: async () => (await import("./features/admins/AdminsPage")).AdminsPage,
    children: {
      new: async () => (await import("./features/admins/AdminFormPage")).NewAdminPage,
      ":id": async () => (await import("./features/admins/AdminPage")).AdminPage,
      ":id/edit": async () => (await import("./features/admins/AdminFormPage")).EditAdminPage,
    },
  },
  {
    path: "/sessions",
    title: "My sessions",
    group: "Access",
    icon: KeyRound,
    permission: "admin",
    load: async () => (await import("./features/sessions/SessionsPage")).SessionsPage,
  },
  {
    path: "/key-values",
    title: "Key values",
    group: "Data",
    icon: Database,
    permission: "admin",
    load: async () => (await import("./features/key-values/KeyValuesPage")).KeyValuesPage,
    children: {
      new: async () => (await import("./features/key-values/KeyValueFormPage")).NewKeyValuePage,
      ":id": async () => (await import("./features/key-values/KeyValuePage")).KeyValuePage,
      ":id/edit": async () =>
        (await import("./features/key-values/KeyValueFormPage")).EditKeyValuePage,
    },
  },
];

function onLogout() {
  logout().catch((error) => toast.error(`Could not log out: ${errorMessage(error)}`));
}

/** A hash router, because the Go server has no fallback to index.html for unknown paths. */
export const router = createHashRouter([
  {
    errorElement: <RouteError />,
    HydrateFallback: () => null,
    children: [
      {
        path: "/login",
        lazy: async () => ({ Component: (await import("./features/auth/LoginPage")).LoginPage }),
      },
      {
        element: (
          <RequireAuth>
            <AppShell title="Sphere Dashboard" logo={logo} items={pages} onLogout={onLogout} />
          </RequireAuth>
        ),
        children: [
          { index: true, element: <Navigate to={pages[0]?.path ?? "/login"} replace /> },
          ...pages.map(({ path, permission, load, children = {} }) => ({
            path,
            element: <RequirePermission permission={permission} />,
            errorElement: <RouteError />,
            children: [
              { index: true, lazy: async () => ({ Component: await load() }) },
              ...Object.entries(children).map(([child, loadChild]) => ({
                path: child,
                lazy: async () => ({ Component: await loadChild() }),
              })),
            ],
          })),
          { path: "*", element: <NotFound /> },
        ],
      },
    ],
  },
]);
