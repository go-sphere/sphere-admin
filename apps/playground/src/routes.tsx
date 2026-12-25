import { type AdminLink, type AdminPage, crudPages, type LoadPage } from "@sphere/admin";
import { BookOpen, Building2, House, Package } from "lucide-react";
import type { Permission } from "./session";

export const pages: (AdminPage<Permission> | AdminLink<Permission>)[] = [
  {
    path: "/start",
    title: "Start",
    group: "Playground",
    icon: House,
    permission: null,
    load: async () => (await import("./features/start/StartPage")).StartPage,
  },
  {
    // Written by hand, from usePagedList, DataTable and FormCard.
    path: "/products",
    title: "Products",
    group: "Examples",
    icon: Package,
    permission: "products",
    load: async () => (await import("./features/products/ProductsPage")).ProductsPage,
    children: {
      new: async () => (await import("./features/products/ProductFormPage")).NewProductPage,
      ":id": async () => (await import("./features/products/ProductPage")).ProductPage,
      ":id/edit": async () => (await import("./features/products/ProductFormPage")).EditProductPage,
    },
  },
  {
    // Made by createCrud, with most of its options.
    path: "/customers",
    title: "Customers",
    group: "Examples",
    icon: Building2,
    permission: "customers",
    ...crudPages(async () => (await import("./features/customers/customers")).customers),
  },
  {
    href: "https://go-sphere.github.io",
    title: "Documentation",
    group: "Help",
    icon: BookOpen,
    permission: null,
  },
];

export const publicPages: Record<string, LoadPage> = {
  "/terms": async () => (await import("./features/start/TermsPage")).TermsPage,
};
