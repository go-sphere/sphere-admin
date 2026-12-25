import { Toaster } from "@sphere/ui/sonner";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { z } from "zod";
import { renderPage } from "../test-app";
import { FormCard } from "./form";
import type { UploadedFile } from "./upload-fields";
import { useAdminForm } from "./use-admin-form";

const image = (name: string) => new File(["x"], name, { type: "image/png" });

/** Pretends to store a file, slower the shorter its name is, so that they finish out of order. */
async function upload(file: File) {
  await new Promise((resolve) => setTimeout(resolve, 60 - file.name.length * 5));
  if (file.name.startsWith("bad")) throw new Error("The disk is full");
  return `data:,${file.name}`;
}

interface Values {
  cover: string;
  photos: string[];
  documents: UploadedFile[];
}

function Form({ onSave }: { onSave: (values: Values) => Promise<unknown> }) {
  const form = useAdminForm({
    defaultValues: { cover: "", photos: [] as string[], documents: [] as UploadedFile[] },
    schema: z.object({
      cover: z.string(),
      photos: z.array(z.string()),
      documents: z.array(z.object({ name: z.string(), url: z.string() })),
    }),
    onSave,
  });
  return (
    <>
      <FormCard form={form} cancelTo="/elsewhere">
        <form.AppField name="cover">
          {(field) => <field.ImageField label="Cover" upload={upload} />}
        </form.AppField>
        <form.AppField name="photos">
          {(field) => <field.ImagesField label="Photos" upload={upload} max={3} />}
        </form.AppField>
        <form.AppField name="documents">
          {(field) => <field.FilesField label="Documents" upload={upload} maxSize={2048} />}
        </form.AppField>
      </FormCard>
      <Toaster />
    </>
  );
}

async function saved(onSave: ReturnType<typeof vi.fn>) {
  await page.getByRole("button", { name: "Save" }).click();
  await expect.poll(() => onSave.mock.calls.length).toBe(1);
  return onSave.mock.calls[0]?.[0] as Values;
}

function files(...list: File[]) {
  const data = new DataTransfer();
  for (const file of list) data.items.add(file);
  return data;
}

const init = { bubbles: true, cancelable: true };
const drop = (target: Element, ...list: File[]) =>
  target.dispatchEvent(new DragEvent("drop", { ...init, dataTransfer: files(...list) }));
const paste = (target: Element, file: File) =>
  target.dispatchEvent(new ClipboardEvent("paste", { ...init, clipboardData: files(file) }));

test("several pictures keep their order, and one that fails does not hold up the others", async () => {
  const onSave = vi.fn(async () => {});
  await renderPage(<Form onSave={onSave} />);
  await userEvent.upload(page.getByLabelText("Photos"), [
    image("a.png"),
    image("bad.png"),
    image("longer.png"),
  ]);
  await expect.element(page.getByText("1 of 3 failed: The disk is full")).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Remove Photos 2" })).toBeVisible();
  expect((await saved(onSave)).photos).toEqual(["data:,a.png", "data:,longer.png"]);
});

test("a full field takes no more files until one is removed", async () => {
  await renderPage(<Form onSave={async () => {}} />);
  await userEvent.upload(page.getByLabelText("Photos"), [image("1.png"), image("2.png")]);
  await expect.element(page.getByRole("button", { name: "Remove Photos 2" })).toBeVisible();
  drop(page.getByLabelText("Photos").element(), image("3.png"), image("4.png"));
  await expect.element(page.getByText("Only one more file fits")).toBeVisible();
  // Not with userEvent.upload: the input goes away with the last picture, maybe before that is done.
  drop(page.getByLabelText("Photos").element(), image("3.png"));
  await expect.element(page.getByRole("button", { name: "Remove Photos 3" })).toBeVisible();
  await expect.element(page.getByLabelText("Photos", { exact: true })).not.toBeInTheDocument();
  await page.getByRole("button", { name: "Remove Photos 1" }).click();
  await expect.element(page.getByLabelText("Photos", { exact: true })).toBeInTheDocument();
});

test("files can be dropped and pasted, and are checked first", async () => {
  const onSave = vi.fn(async () => {});
  await renderPage(<Form onSave={onSave} />);
  const documents = page.getByLabelText("Documents").element();
  const large = new File(["x".repeat(3000)], "large.pdf");

  drop(documents, large);
  await expect.element(page.getByText("large.pdf is larger than 2.0 KB")).toBeVisible();
  drop(documents, new File(["x"], "a.pdf"));
  await expect.element(page.getByRole("link", { name: "a.pdf" })).toBeVisible();

  const cover = page.getByLabelText("Cover").element();
  paste(cover, new File(["x"], "b.txt"));
  await expect.element(page.getByText("b.txt is not a file of the right type")).toBeVisible();
  paste(cover, image("shot.png"));
  await expect.element(page.getByRole("button", { name: "Remove", exact: true })).toBeVisible();

  expect(await saved(onSave)).toEqual({
    cover: "data:,shot.png",
    photos: [],
    documents: [{ name: "a.pdf", url: "data:,a.pdf" }],
  });
});
