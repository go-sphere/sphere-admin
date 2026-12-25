import type { AdminPage } from "@sphere/admin";
import { Database, KeyRound, LayoutDashboard, ScrollText, Settings, Users } from "lucide-react";
import type { Permission } from "./acl";

/** Every page of the dashboard. A line here adds both the route and the menu entry; the first is home. */
export const pages: AdminPage<Permission>[] = [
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
