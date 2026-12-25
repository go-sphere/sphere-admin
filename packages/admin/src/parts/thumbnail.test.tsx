import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@sphere/ui/dialog";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { renderPage } from "../test-app";
import { Thumbnail } from "./thumbnail";

const picture = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="${color}"/></svg>`)}`;
const pictures = [picture("red"), picture("green")];

const viewer = page.getByRole("region", { name: "Photo gallery" });

test("a picture opens in full size among the others, and closing goes back to it", async () => {
  await renderPage(<Thumbnail src={pictures[1]} alt="Lamp" gallery={pictures} />);
  const thumbnail = page.getByRole("button", { name: "View Lamp" });
  await thumbnail.click();
  await expect.element(viewer).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Next" })).toBeDisabled();
  await page.getByRole("button", { name: "Previous" }).click();
  await expect.element(page.getByRole("button", { name: "Previous" })).toBeDisabled();
  await userEvent.keyboard("{Escape}");
  await expect.element(viewer).not.toBeInTheDocument();
  await expect.element(thumbnail).toHaveFocus();
});

test("one picture has nothing to page through", async () => {
  await renderPage(<Thumbnail src={pictures[0]} alt="Lamp" />);
  await page.getByRole("button", { name: "View Lamp" }).click();
  await expect.element(page.getByRole("button", { name: "Zoom in" })).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Next" })).not.toBeInTheDocument();
});

test("it says when there is no picture or it cannot be loaded", async () => {
  await renderPage(
    <>
      <Thumbnail src="" alt="Lamp" />
      <Thumbnail src="data:image/png,broken" alt="Desk" />
    </>,
  );
  await expect.element(page.getByRole("img", { name: "Lamp: no picture" })).toBeVisible();
  await expect
    .element(page.getByRole("img", { name: "Desk: the picture could not be loaded" }))
    .toBeVisible();
});

test("a picture in a dialog opens above it, and Escape closes only the picture", async () => {
  await renderPage(
    <Dialog defaultOpen>
      <DialogContent>
        <DialogTitle>Question</DialogTitle>
        <DialogDescription>About a picture</DialogDescription>
        <Thumbnail src={pictures[0]} alt="Lamp" gallery={pictures} />
      </DialogContent>
    </Dialog>,
  );
  await page.getByRole("button", { name: "View Lamp" }).click();
  await expect.element(viewer).toBeVisible();
  await userEvent.keyboard("{ArrowRight}");
  await expect.element(page.getByRole("button", { name: "Next" })).toBeDisabled();
  await page.getByRole("button", { name: "Zoom in" }).click();
  await userEvent.keyboard("{Escape}");
  await expect.element(viewer).not.toBeInTheDocument();
  await expect.element(page.getByText("Question")).toBeVisible();
});
