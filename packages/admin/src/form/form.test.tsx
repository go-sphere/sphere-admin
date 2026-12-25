import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { z } from "zod";
import { renderPage } from "../test-app";
import { FieldGrid, FormCard, FormDialog } from "./form";
import { jsonProblem } from "./json";
import { useAdminForm } from "./use-admin-form";

const schema = z.object({
  name: z.string().trim().min(1, "Enter a name"),
  price: z.number("Enter a price"),
  kind: z.enum(["a", "b"], "Choose a kind"),
  owner: z.number("Choose an owner"),
  tags: z.array(z.string()),
  image: z.string(),
  links: z.array(z.object({ url: z.url("Enter a full URL") })),
});
type Values = z.infer<typeof schema>;

interface Props {
  onSave: (values: Values) => Promise<unknown>;
  upload?: (file: File) => Promise<string>;
}

function Form({ onSave, upload = async () => "" }: Props) {
  const form = useAdminForm({
    defaultValues: {
      name: "",
      price: null as number | null,
      kind: null as "a" | "b" | null,
      owner: null as number | null,
      tags: [] as string[],
      image: "",
      links: [] as Values["links"],
    },
    schema,
    onSave,
  });
  return (
    <FormCard form={form} cancelTo="/elsewhere">
      <FieldGrid>
        <form.AppField name="name">{(field) => <field.TextField label="Name" />}</form.AppField>
        <form.AppField name="price">{(field) => <field.NumberField label="Price" />}</form.AppField>
        <form.AppField name="kind">
          {(field) => (
            <field.SelectField
              label="Kind"
              options={[
                { value: "a", label: "Kind A" },
                { value: "b", label: "Kind B" },
              ]}
            />
          )}
        </form.AppField>
        <form.AppField name="owner">
          {(field) => (
            <field.ComboboxField
              label="Owner"
              source={{
                optionsKey: ["owners"],
                loadOptions: async (text) =>
                  [
                    { value: 1, label: "Ann" },
                    { value: 2, label: "Bob" },
                  ].filter(({ label }) => label.toLowerCase().includes(text)),
              }}
            />
          )}
        </form.AppField>
        <form.AppField name="tags">{(field) => <field.TagsField label="Tags" />}</form.AppField>
        <form.AppField name="image">
          {(field) => <field.ImageField label="Image" upload={upload} />}
        </form.AppField>
        <form.AppField name="links" mode="array">
          {(links) => (
            <links.RowsField label="Links" addLabel="Add link" empty={{ url: "" }}>
              {(index) => (
                <form.AppField name={`links[${index}].url`}>
                  {(field) => <field.TextField label={`URL ${index + 1}`} />}
                </form.AppField>
              )}
            </links.RowsField>
          )}
        </form.AppField>
      </FieldGrid>
    </FormCard>
  );
}

const save = page.getByRole("button", { name: "Save" });

test("a wrong form is not saved: it says why and goes to the first problem", async () => {
  const onSave = vi.fn();
  await renderPage(<Form onSave={onSave} />);
  await save.click();
  await expect.element(page.getByText("Enter a name")).toBeVisible();
  await expect.element(page.getByText("Choose an owner")).toBeVisible();
  await expect.element(page.getByLabelText("Name")).toHaveFocus();
  await expect.element(page.getByLabelText("Name")).toHaveAccessibleDescription("Enter a name");

  // From now on every change is checked.
  await userEvent.type(page.getByLabelText("Name"), "x");
  await expect.element(page.getByText("Enter a name")).not.toBeInTheDocument();
  expect(onSave).not.toHaveBeenCalled();
});

test("every kind of field reaches onSave, as the schema returns it", async () => {
  const onSave = vi.fn(async (_: Values) => {});
  await renderPage(<Form onSave={onSave} />);
  await userEvent.type(page.getByLabelText("Name"), "  Lamp ");
  await userEvent.type(page.getByLabelText("Price"), "-1.5");
  await page.getByRole("combobox", { name: "Kind" }).click();
  await page.getByRole("option", { name: "Kind B" }).click();
  await page.getByRole("combobox", { name: "Owner" }).click();
  await userEvent.type(page.getByPlaceholder("Search"), "bo");
  await expect.element(page.getByRole("option", { name: "Ann" })).not.toBeInTheDocument();
  await page.getByRole("option", { name: "Bob" }).click();
  await expect.element(page.getByRole("combobox", { name: "Owner" })).toHaveTextContent("Bob");
  await userEvent.type(page.getByLabelText("Tags"), "one,two{Enter}two{Enter}");
  for (const url of ["https://a.example", "https://b.example"]) {
    await page.getByRole("button", { name: "Add link" }).click();
    await userEvent.type(page.getByLabelText(/^URL/).last(), url);
  }
  await page.getByRole("button", { name: "Remove row 1" }).click();
  await expect.element(page.getByLabelText("URL 1")).toHaveValue("https://b.example");
  await save.click();

  await expect.poll(() => onSave.mock.calls.length).toBe(1);
  expect(onSave.mock.calls[0]?.[0]).toEqual({
    name: "Lamp",
    price: -1.5,
    kind: "b",
    owner: 2,
    tags: ["one", "two"],
    image: "",
    links: [{ url: "https://b.example" }],
  });
});

test("an upload holds back Save until its URL is there", async () => {
  const { promise, resolve } = Promise.withResolvers<string>();
  await renderPage(<Form onSave={async () => {}} upload={() => promise} />);
  await userEvent.upload(page.getByLabelText("Image"), new File(["x"], "x.png"));
  await expect.element(save).toBeDisabled();
  resolve("data:,x");
  await expect.element(save).toBeEnabled();
  await expect.element(page.getByRole("button", { name: "Remove" })).toBeVisible();
});

test("leaving asks only while there are unsaved changes", async () => {
  const { router } = await renderPage(<Form onSave={async () => {}} />);
  await userEvent.type(page.getByLabelText("Name"), "x");
  await router.navigate("/elsewhere");
  await expect.element(page.getByText("Discard your changes?")).toBeVisible();
  await page.getByRole("button", { name: "Keep editing" }).click();
  expect(router.state.location.pathname).toBe("/items");

  await userEvent.clear(page.getByLabelText("Name"));
  await router.navigate("/elsewhere");
  await expect.element(page.getByText("Elsewhere")).toBeVisible();
});

function Dialog({ onSave }: { onSave: () => Promise<unknown> }) {
  const form = useAdminForm({
    defaultValues: { reason: "" },
    schema: z.object({ reason: z.string().min(1, "Say why") }),
    onSave,
  });
  return (
    <FormDialog
      form={form}
      title="Reject?"
      description="The user is told."
      submitLabel="Reject"
      open
      onOpenChange={(open) => {
        document.title = String(open);
      }}
    >
      <form.AppField name="reason">{(field) => <field.TextField label="Reason" />}</form.AppField>
    </FormDialog>
  );
}

test("a dialog stays open when saving fails and closes when it works", async () => {
  document.title = "";
  const onSave = vi.fn(async () => {}).mockRejectedValueOnce(new Error("No"));
  await renderPage(<Dialog onSave={onSave} />);
  await userEvent.type(page.getByLabelText("Reason"), "late");
  const reject = page.getByRole("button", { name: "Reject" });
  await reject.click();
  await expect.element(reject).toBeEnabled();
  expect(onSave).toHaveBeenCalledOnce();
  expect(document.title).toBe("");
  await expect.element(page.getByLabelText("Reason")).toHaveValue("late");
  await reject.click();
  await expect.poll(() => document.title).toBe("false");
});

function Json({ onSave }: { onSave: (values: { config: string }) => Promise<unknown> }) {
  const form = useAdminForm({
    defaultValues: { config: '{"a":1,}' },
    schema: z.object({
      config: z.string().superRefine((text, context) => {
        const problem = jsonProblem(text);
        if (problem) context.addIssue(problem);
      }),
    }),
    onSave,
  });
  return (
    <FormCard form={form} cancelTo="/elsewhere">
      <form.AppField name="config">{(field) => <field.JsonField label="Config" />}</form.AppField>
    </FormCard>
  );
}

test("JSON is checked by the schema and indented on demand", async () => {
  const onSave = vi.fn(async (_: { config: string }) => {});
  await renderPage(<Json onSave={onSave} />);
  const format = page.getByRole("button", { name: "Format JSON" });
  await expect.element(format).toBeDisabled();
  await save.click();
  await expect.element(page.getByText(/position 7/)).toBeVisible();
  await userEvent.fill(page.getByLabelText("Config"), '{"a":1}');
  await format.click();
  await save.click();
  await expect.poll(() => onSave.mock.calls[0]?.[0]).toEqual({ config: '{\n  "a": 1\n}' });
});
