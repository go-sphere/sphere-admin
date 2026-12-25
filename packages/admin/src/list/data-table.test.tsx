import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { renderPage } from "../test-app";
import { DataTable } from "./data-table";
import { SearchFilter, SelectFilter, useFilters } from "./filters";
import { usePagedList } from "./pagination";
import { useSort } from "./sort";

interface Item {
  id: number;
  name: string;
}
interface Request {
  page: number;
  page_size: number;
  search: string;
  order_by: string;
}

const items: Item[] = Array.from({ length: 45 }, (_, index) => ({
  id: index + 1,
  name: `Item ${index + 1}`,
}));

function Items({
  load,
  onAct,
}: {
  load: (request: Request) => void;
  onAct?: (ids: number[]) => void;
}) {
  const filters = useFilters(["search", "kind"]);
  const sort = useSort();
  const { search } = filters.values;
  const list = usePagedList(
    ["items", filters.values, sort.orderBy],
    async (params) => {
      load({ ...params, search, order_by: sort.orderBy });
      const found = items.filter(({ name }) => name.includes(search));
      const start = params.page * params.page_size;
      return { rows: found.slice(start, start + params.page_size), total: found.length };
    },
    { autoRefresh: true },
  );
  return (
    <DataTable
      {...list}
      columns={[
        { header: "Name", sortBy: "name", cell: (item) => item.name },
        { header: "ID", optional: "hidden", cell: (item) => `#${item.id}` },
      ]}
      rowKey={(item) => item.id}
      filters={filters}
      toolbar={
        <>
          <SearchFilter filters={filters} name="search" label="Search" />
          <SelectFilter
            filters={filters}
            name="kind"
            label="Kind"
            options={[{ value: "a", label: "Kind A" }]}
          />
        </>
      }
      sort={sort}
      selectable={(item) => item.id !== 2}
      bulkActions={(rows) => (
        <button type="button" onClick={() => onAct?.(rows.map(({ id }) => id))}>
          Act
        </button>
      )}
      empty="No items"
    />
  );
}

afterEach(() => {
  vi.useRealTimers();
});

test("a search waits for a pause, goes back to the first page and can be reset", async () => {
  const load = vi.fn();
  const { router } = await renderPage(<Items load={load} />, "/items?page=2");
  await expect.element(page.getByText("21–40 of 45")).toBeVisible();

  await userEvent.type(page.getByRole("searchbox"), "Item 4");
  await expect.element(page.getByText("7 total")).toBeVisible();
  expect(router.state.location.search).toBe("?search=Item+4");
  expect(load.mock.calls.map(([request]) => request.search)).toEqual(["", "Item 4"]);

  await page.getByRole("button", { name: "Reset" }).click();
  await expect.element(page.getByText("1–20 of 45")).toBeVisible();
  await expect.element(page.getByRole("searchbox")).toHaveValue("");
});

test("filters without a match offer a way out instead of the empty state", async () => {
  await renderPage(<Items load={() => {}} />, "/items?search=nothing");
  await expect.element(page.getByText("Nothing matches these filters")).toBeVisible();
  await page.getByRole("button", { name: "Reset filters" }).click();
  await expect.element(page.getByText("1–20 of 45")).toBeVisible();
});

test("a select filter can be taken back", async () => {
  const { router } = await renderPage(<Items load={() => {}} />);
  await page.getByRole("combobox", { name: "Kind" }).click();
  await page.getByRole("option", { name: "Kind A" }).click();
  await expect.poll(() => router.state.location.search).toBe("?kind=a");
  await page.getByRole("combobox", { name: "Kind" }).click();
  await page.getByRole("option", { name: "Any kind" }).click();
  await expect.poll(() => router.state.location.search).toBe("");
});

test("a heading sorts through the server", async () => {
  const load = vi.fn();
  await renderPage(<Items load={load} />, "/items?page=2");
  const heading = page.getByRole("columnheader", { name: "Name" });
  await heading.getByRole("button").click();
  await expect.element(heading).toHaveAttribute("aria-sort", "ascending");
  await heading.getByRole("button").click();
  await expect.element(heading).toHaveAttribute("aria-sort", "descending");
  expect(load).toHaveBeenLastCalledWith({
    page: 0,
    page_size: 20,
    search: "",
    order_by: "name desc",
  });
});

test("a search keeps the order that was chosen while it waited", async () => {
  const { router } = await renderPage(<Items load={() => {}} />);
  const heading = page.getByRole("columnheader", { name: "Name" }).getByRole("button");
  await expect.element(heading).toBeVisible();
  await userEvent.fill(page.getByRole("searchbox"), "Item 4");
  (heading.element() as HTMLElement).click();
  await expect.element(page.getByText("7 total")).toBeVisible();
  expect(router.state.location.search).toBe("?sort=name&search=Item+4");
});

test("bulk actions get the checked rows of this page only", async () => {
  const onAct = vi.fn();
  await renderPage(<Items load={() => {}} onAct={onAct} />);
  await expect.element(page.getByRole("button", { name: "Act" })).not.toBeInTheDocument();
  await page.getByRole("checkbox", { name: "Select all rows on this page" }).click();
  // One of the 20 rows cannot be checked.
  await expect.element(page.getByText("19 selected")).toBeVisible();

  await page.getByRole("button", { name: "Next page" }).click();
  await expect.element(page.getByText("21–40 of 45")).toBeVisible();
  await expect.element(page.getByText("19 selected")).not.toBeInTheDocument();
  await page.getByRole("checkbox", { name: "Select this row" }).first().click();
  await page.getByRole("button", { name: "Act" }).click();
  expect(onAct).toHaveBeenCalledExactlyOnceWith([21]);
});

test("the pages can be turned without scrolling to the end of the list", async () => {
  await renderPage(<Items load={() => {}} />);
  await expect.element(page.getByText("1–20 of 45")).toBeVisible();
  expect(document.documentElement.scrollHeight).toBeGreaterThan(window.innerHeight);
  await expect.element(page.getByRole("button", { name: "Next page" })).toBeInViewport();
});

test("the browser remembers which columns are shown", async () => {
  const { screen } = await renderPage(<Items load={() => {}} />);
  await expect.element(page.getByRole("columnheader", { name: "ID" })).not.toBeInTheDocument();
  await page.getByRole("button", { name: "Columns" }).click();
  await page.getByRole("menuitemcheckbox", { name: "ID" }).click();
  await expect.poll(() => screen.container.querySelectorAll("th").length).toBe(3);
  expect(localStorage.getItem("sphere-columns:/items")).toBe('{"ID":true}');
});

test("another page size starts at the first page", async () => {
  const { router } = await renderPage(<Items load={() => {}} />, "/items?page=2");
  await page.getByRole("combobox", { name: "Rows per page" }).click();
  await page.getByRole("option", { name: "50 / page" }).click();
  await expect.element(page.getByText("45 total")).toBeVisible();
  expect(router.state.location.search).toBe("?size=50");
});

test("a list can refresh by itself, and says when that fails", async () => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
  const load = vi.fn();
  await renderPage(<Items load={load} />);
  await page.getByRole("button", { name: "Refresh automatically" }).click();
  await page.getByRole("menuitemradio", { name: "Every 30 s" }).click();
  await expect.element(page.getByRole("button", { name: "Refreshes every 30 s" })).toBeVisible();
  expect(localStorage.getItem("sphere-refresh:/items")).toBe("30");
  expect(load).toHaveBeenCalledTimes(1);

  vi.advanceTimersByTime(30_000);
  await expect.poll(() => load.mock.calls.length).toBe(2);
  load.mockImplementation(() => {
    throw new Error("Offline");
  });
  await expect.element(page.getByRole("button", { name: "Refresh", exact: true })).toBeEnabled();
  vi.advanceTimersByTime(30_000);
  await expect.element(page.getByText("Could not refresh")).toBeVisible();
  await expect.element(page.getByText("Item 1", { exact: true })).toBeVisible();
});
