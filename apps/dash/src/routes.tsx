import { type AdminPage, crudPages } from "@sphere/admin";
import { CircleUser, Database, LayoutDashboard, ScrollText, Settings, Users } from "lucide-react";
import type { Permission } from "./acl";

/** Every page of the dashboard. A line here adds both the route and the menu entry; the first is home. */
export const pages: AdminPage<Permission>[] = [
  {
    path: "/overview",
    title: "Overview",
    group: "Operations",
    icon: LayoutDashboard,
    permission: "logs",
    load: async () => (await import("./features/overview/OverviewPage")).OverviewPage,
  },
  {
    path: "/logs",
    title: "Logs",
    group: "Operations",
    icon: ScrollText,
    permission: "logs",
    load: async () => (await import("./features/logs/LogsPage")).LogsPage,
  },
  {
    path: "/system",
    title: "System",
    group: "Operations",
    icon: Settings,
    permission: "system",
    load: async () => (await import("./features/system/SystemPage")).SystemPage,
  },
  {
    path: "/admins",
    title: "Admins",
    group: "Access",
    icon: Users,
    permission: "admins",
    load: async () => (await import("./features/admins/AdminsPage")).AdminsPage,
    children: {
      new: async () => (await import("./features/admins/AdminFormPage")).NewAdminPage,
      ":id": async () => (await import("./features/admins/AdminPage")).AdminPage,
      ":id/edit": async () => (await import("./features/admins/AdminFormPage")).EditAdminPage,
    },
  },
  {
    path: "/key-values",
    title: "Key values",
    group: "Data",
    icon: Database,
    permission: "key-values",
    ...crudPages(async () => (await import("./features/key-values/key-values")).keyValues),
  },
  {
    // The account menu leads here, see AccountMenu. Last, so it is home only for a user without a role.
    path: "/account",
    title: "My account",
    group: "Access",
    icon: CircleUser,
    permission: null,
    menu: false,
    load: async () => (await import("./features/account/AccountPage")).AccountPage,
  },
];
