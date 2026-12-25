import { createFormHook, revalidateLogic, type StandardSchemaV1 } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import {
  CheckboxesField,
  ComboboxField,
  DateField,
  fieldContext,
  formContext,
  JsonField,
  MultiComboboxField,
  NumberField,
  PasswordField,
  RadioField,
  RowsField,
  SelectField,
  SwitchField,
  TagsField,
  TextareaField,
  TextField,
} from "./fields";
import { FilesField, ImageField, ImagesField } from "./upload-fields";

const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    TextField,
    PasswordField,
    NumberField,
    TextareaField,
    SelectField,
    ComboboxField,
    MultiComboboxField,
    RadioField,
    CheckboxesField,
    SwitchField,
    DateField,
    TagsField,
    ImageField,
    ImagesField,
    FilesField,
    JsonField,
    RowsField,
  },
  formComponents: {},
});

/**
 * The state of a form, for FormCard or FormDialog and `<form.AppField name="…">`. The schema, from Zod or
 * another Standard Schema library, checks the fields when the user saves and from then on with every
 * change. onSave gets what the schema returns. When it fails, a toast says why and the form stays.
 */
export function useAdminForm<Values extends object, Output>(options: {
  /** One value per field. Use "" for a text and null for a number, date or choice not made yet. */
  defaultValues: Values;
  schema: StandardSchemaV1<{ [Name in keyof Values]?: unknown }, Output>;
  onSave: (value: Output) => Promise<unknown>;
}) {
  const { defaultValues, schema, onSave } = options;
  const save = useMutation({ mutationFn: onSave });
  return useAppForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    // Before it is checked, a value may be null where the output has none.
    validators: { onDynamic: schema as unknown as StandardSchemaV1<Values, unknown> },
    onSubmit: async ({ value }) => {
      const result = await schema["~standard"].validate(value);
      if (!result.issues) await save.mutateAsync(result.value);
    },
  });
}
