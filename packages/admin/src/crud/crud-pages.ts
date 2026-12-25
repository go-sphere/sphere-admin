import type { AdminSubpage } from "../shell/app";
import type { Crud } from "./crud";

/**
 * The routes of a createCrud, for an entry of the menu:
 * `{ path: "/suppliers", …, ...crudPages(async () => (await import("./features/suppliers")).suppliers) }`.
 * To replace one of its pages, or to add one, write `children` after it and spread these into them.
 */
export function crudPages(load: () => Promise<Crud>): Pick<AdminSubpage, "load"> & {
  children: NonNullable<AdminSubpage["children"]>;
} {
  return {
    load: async () => (await load()).List,
    children: {
      new: async () => (await load()).New,
      ":id": async () => (await load()).Record,
    },
  };
}
