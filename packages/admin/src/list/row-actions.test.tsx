import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { SaveSwitch } from "../parts/save-switch";
import { renderPage } from "../test-app";
import { RowActions } from "./row-actions";

test("a dangerous action asks first and gives the focus back", async () => {
  const run = vi.fn(async () => {});
  await renderPage(
    <RowActions
      label="Lamp"
      actions={[
        false,
        { label: "Delete", run, confirm: { title: "Delete Lamp?", description: "For good." } },
      ]}
    />,
  );
  const trigger = page.getByRole("button", { name: "Actions for Lamp" });
  await trigger.click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await expect.element(page.getByText("Delete Lamp?")).toBeVisible();
  expect(run).not.toHaveBeenCalled();
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect.element(page.getByText("Delete Lamp?")).not.toBeInTheDocument();
  expect(run).toHaveBeenCalledOnce();
  await expect.element(trigger).toHaveFocus();
});

test("a switch goes back when saving fails", async () => {
  const { promise, reject } = Promise.withResolvers<void>();
  await renderPage(<SaveSwitch label="Active" checked={false} onSave={() => promise} />);
  const control = page.getByRole("switch", { name: "Active" });
  await control.click();
  await expect.element(control).toBeChecked();
  await expect.element(control).toBeDisabled();
  reject(new Error("No"));
  await expect.element(control).not.toBeChecked();
  await expect.element(control).toBeEnabled();
});
