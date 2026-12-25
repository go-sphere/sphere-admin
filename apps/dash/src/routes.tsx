import { type AdminPage, crudPages } from "@sphere/admin";
import {
  Blocks,
  Building2,
  Database,
  KeyRound,
  LayoutDashboard,
  ScrollText,
  Settings,
  Users,
} from "lucide-react";
import type { Permission } from "./acl";

/** Show the building blocks at work, with pretend data. Copy from here; a production build leaves them out. */
const examples: AdminPage<Permission>[] = import.meta.env.DEV
  ? [
      {
        path: "/examples",
        title: "Examples",
        group: "Development",
        icon: Blocks,
        permission: "admin",
        load: async () => (await import("./features/examples/ProductsPage")).ProductsPage,
        children: {
          new: async () => (await import("./features/examples/ProductFormPage")).NewProductPage,
          ":id": async () => (await import("./features/examples/ProductPage")).ProductPage,
          ":id/edit": async () =>
            (await import("./features/examples/ProductFormPage")).EditProductPage,
        },
      },
      {
        path: "/example-crud",
        title: "Quick CRUD",
        group: "Development",
        icon: Building2,
        permission: "admin",
        ...crudPages(async () => (await import("./features/examples/customers")).customers),
      },
    ]
  : [];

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
    ...crudPages(async () => (await import("./features/key-values/key-values")).keyValues),
  },
  ...examples,
];
