import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { renderPage } from "../test-app";
import { PageHeader } from "./app-shell";

test("the actions of a page stay in one line on a narrow screen", async () => {
  await page.viewport(390, 844);
  await renderPage(
    <PageHeader title="Products" description="Everything that the shop has on sale.">
      <button type="button">Export</button>
      <button type="button">New product</button>
    </PageHeader>,
  );
  const top = (name: string) =>
    page.getByRole("button", { name }).element().getBoundingClientRect().top;
  await expect.element(page.getByRole("button", { name: "Export" })).toBeVisible();
  expect(top("Export")).toBe(top("New product"));
});
