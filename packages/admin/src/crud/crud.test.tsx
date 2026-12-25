import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { z } from "zod";
import { NumberField, TextField } from "../form/fields";
import { renderPage } from "../test-app";
import { type CrudApi, type CrudFilter, type CrudQuery, createCrud } from "./crud";
import { crudPages } from "./crud-pages";

interface Item {
  id: number;
  name: string;
  price: number;
}
const filters = {
  search: { type: "search", label: "Search items" },
  created: { type: "dates", label: "Created" },
} satisfies Record<string, CrudFilter>;
type Api = CrudApi<Item, typeof filters, { name: string; price: number }>;

/** A server with 25 items, and the pages for them. */
function setup(change: Partial<Api> = {}, options: { bulkRemove?: boolean; locked?: number } = {}) {
  let items: Item[] = Array.from({ length: 25 }, (_, index) => ({
    id: index + 1,
    name: `Item ${index + 1}`,
    price: index,
  }));
  const api = {
    list: vi.fn(
      async ({ page: at, page_size, filters: { search = "" } }: CrudQuery<typeof filters>) => {
        const found = items.filter(({ name }) => name.includes(search));
        return { rows: found.slice(at * page_size, (at + 1) * page_size), total: found.length };
      },
    ),
    get: vi.fn(async (id: string) => {
      const item = items.find((one) => one.id === Number(id));
      if (!item) throw new Error("There is no such item");
      return item;
    }),
    create: vi.fn(async (output: { name: string; price: number }) => {
      items = [{ ...output, id: 100 }, ...items];
    }),
    update: vi.fn(async (row: Item, output: { name: string; price: number }) => {
      items = items.map((item) => (item.id === row.id ? { ...item, ...output } : item));
    }),
    remove: vi.fn(async (row: Item) => {
      items = items.filter((item) => item.id !== row.id);
    }),
    ...change,
  } satisfies Api;
  const crud = createCrud({
    key: "items",
    title: "Items",
    name: "item",
    filters,
    api: api as Api,
    record: { header: "Item", id: (item) => item.id, title: (item) => item.name, sortBy: "name" },
    columns: [{ header: "Price", cell: (item) => `$${item.price}` }],
    form: {
      schema: z.object({ name: z.string().trim().min(1, "Enter a name"), price: z.number() }),
      values: (item) => ({ name: item?.name ?? "", price: item?.price ?? 0 }),
      fields: { name: <TextField label="Name" />, price: <NumberField label="Price" /> },
    },
    details: (item) => <p>Number {item.id}</p>,
    canUpdate: (item) => item.id !== options.locked,
    canRemove: (item) => item.id !== options.locked,
    bulkRemove: options.bulkRemove,
  });
  const open = (address?: string) =>
    renderPage(<crud.List />, address, { new: <crud.New />, ":id": <crud.Record /> });
  return { api, open };
}

const heading = (name: string) => page.getByRole("heading", { name, level: 1 });
const confirm = () => page.getByRole("alertdialog").getByRole("button", { name: "Confirm" });

test("filters, sorts and pages the list through its API", async () => {
  const { api, open } = setup();
  const { router } = await open("/items?created=2026-01-01~2026-01-01");
  await expect.element(page.getByText("1–20 of 25")).toBeVisible();
  const day = new Date(2026, 0, 1).getTime() / 1000;
  expect(api.list).toHaveBeenLastCalledWith({
    page: 0,
    page_size: 20,
    order_by: undefined,
    filters: { search: undefined, created: { from: day, to: day + 86_399 } },
  });

  await page.getByRole("button", { name: "Item", exact: true }).click();
  await page.getByRole("searchbox", { name: "Search items" }).fill("Item 2");
  await expect.element(page.getByText("7 total")).toBeVisible();
  expect(api.list).toHaveBeenLastCalledWith(
    expect.objectContaining({
      order_by: "name",
      filters: expect.objectContaining({ search: "Item 2" }),
    }),
  );
  expect(router.state.location.search).toContain("search=Item+2");
});

test("creates a record and returns to the list", async () => {
  const { api, open } = setup();
  const { router } = await open();
  await page.getByRole("link", { name: "New item" }).click();
  await expect.element(heading("New item")).toBeVisible();
  await page.getByRole("button", { name: "Save" }).click();
  await expect.element(page.getByText("Enter a name")).toBeVisible();
  expect(api.create).not.toHaveBeenCalled();

  await page.getByRole("textbox", { name: "Name" }).fill("  Lamp ");
  await page.getByRole("button", { name: "Save" }).click();
  await expect.element(page.getByRole("link", { name: "Lamp" })).toBeVisible();
  expect(api.create).toHaveBeenCalledWith({ name: "Lamp", price: 0 });
  expect(router.state.location.pathname).toBe("/items");
});

test("edits a record and returns to the page of the list it came from", async () => {
  const { api, open } = setup();
  const { router } = await open("/items?page=2");
  await page.getByRole("link", { name: "Item 21", exact: true }).click();
  await expect.element(heading("Item 21")).toBeVisible();
  await expect.element(page.getByText("Number 21")).toBeVisible();
  await userEvent.fill(page.getByRole("spinbutton", { name: "Price" }), "7.5");
  await page.getByRole("button", { name: "Save" }).click();
  await expect.element(page.getByText("$7.5")).toBeVisible();
  expect(api.update).toHaveBeenCalledWith(expect.objectContaining({ id: 21 }), {
    name: "Item 21",
    price: 7.5,
  });
  expect(router.state.location.search).toBe("?page=2");
});

test("keeps the form when the server refuses to save", async () => {
  const update = vi.fn(async () => {
    throw new Error("The name is taken");
  });
  const { open } = setup({ update });
  const { router } = await open("/items/3");
  await page.getByRole("textbox", { name: "Name" }).fill("Item 4");
  await page.getByRole("button", { name: "Save" }).click();
  await expect.poll(() => update.mock.calls.length).toBe(1);
  await expect.element(page.getByRole("textbox", { name: "Name" })).toHaveValue("Item 4");
  expect(router.state.location.pathname).toBe("/items/3");
});

test("deletes a record from the list and from its page, after asking", async () => {
  const { api, open } = setup();
  const { router } = await open();
  await page.getByRole("button", { name: "Delete Item 1", exact: true }).click();
  expect(api.remove).not.toHaveBeenCalled();
  await confirm().click();
  await expect.element(page.getByText("1–20 of 24")).toBeVisible();

  await page.getByRole("link", { name: "Item 2", exact: true }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await confirm().click();
  await expect.element(page.getByText("1–20 of 23")).toBeVisible();
  expect(router.state.location.pathname).toBe("/items");
  expect(api.get).toHaveBeenCalledTimes(1);
});

test("deletes the checked records and leaves the locked one alone", async () => {
  const { api, open } = setup({}, { bulkRemove: true, locked: 1 });
  await open();
  await page.getByRole("checkbox", { name: "Select all rows on this page" }).click();
  await expect.element(page.getByText("19 selected")).toBeVisible();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect.element(page.getByText("Delete 19 items?")).toBeVisible();
  await confirm().click();
  await expect.element(page.getByText("6 total")).toBeVisible();
  expect(api.remove).toHaveBeenCalledTimes(19);
});

test("shows a record that cannot be changed without its form", async () => {
  const { open } = setup({}, { locked: 1 });
  await open("/items/1");
  await expect.element(page.getByText("Number 1")).toBeVisible();
  expect(page.getByRole("button", { name: "Save" }).query()).toBeNull();
  expect(page.getByRole("button", { name: "Delete" }).query()).toBeNull();
});

test("offers only what the API has", async () => {
  const { open } = setup({
    get: undefined,
    create: undefined,
    update: undefined,
    remove: undefined,
  });
  await open();
  await expect.element(page.getByText("Item 1", { exact: true })).toBeVisible();
  expect(page.getByRole("link", { name: "New item" }).query()).toBeNull();
  expect(page.getByRole("link", { name: "Item 1", exact: true }).query()).toBeNull();
  expect(page.getByRole("columnheader", { name: "Actions" }).query()).toBeNull();
});

test("crudPages loads each page by its route", async () => {
  const crud = createCrud({
    key: "items",
    title: "Items",
    name: "item",
    api: { list: async () => ({ rows: [{ id: 1 }], total: 1 }) },
    record: { header: "Item", id: (item) => item.id, title: (item) => `#${item.id}` },
    columns: [],
  });
  const { load, children } = crudPages(async () => crud);
  expect(await load()).toBe(crud.List);
  expect(await children.new?.()).toBe(crud.New);
  expect(await children[":id"]?.()).toBe(crud.Record);
});
