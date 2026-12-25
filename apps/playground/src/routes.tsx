import { type AdminEntry, crudPages, type LoadPage } from "@sphere/admin";
import { BookOpen, House, Store } from "lucide-react";
import type { Permission } from "./session";

export const pages: AdminEntry<Permission>[] = [
  {
    path: "/start",
    title: "Start",
    group: "Playground",
    icon: House,
    permission: null,
    load: async () => (await import("./features/start/StartPage")).StartPage,
  },
  {
    // A folder of the menu. What is in it has no icon and no group of its own.
    title: "Shop",
    group: "Examples",
    icon: Store,
    pages: [
      {
        // Written by hand, from usePagedList, DataTable and FormCard.
        path: "/products",
        title: "Products",
        permission: "products",
        load: async () => (await import("./features/products/ProductsPage")).ProductsPage,
        children: {
          new: async () => (await import("./features/products/ProductFormPage")).NewProductPage,
          ":id": async () => (await import("./features/products/ProductPage")).ProductPage,
          ":id/edit": async () =>
            (await import("./features/products/ProductFormPage")).EditProductPage,
        },
      },
      {
        // Made by createCrud, with most of its options.
        path: "/customers",
        title: "Customers",
        permission: "customers",
        ...crudPages(async () => (await import("./features/customers/customers")).customers),
      },
    ],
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
