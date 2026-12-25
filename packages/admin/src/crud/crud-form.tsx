import type { StandardSchemaV1 } from "@tanstack/react-form";
import { Fragment, type ReactNode } from "react";
import { FieldGrid, FormCard, FormSection } from "../form/form";
import { useAdminForm } from "../form/use-admin-form";

export type CrudForm<Values extends object> = ReturnType<typeof useAdminForm<Values, unknown>>;

/**
 * The field of each value, such as `{ name: <TextField label="Name" /> }`. A field that needs the form,
 * such as a RowsField, is a function: `(form) => <form.AppField name="links" mode="array">…`.
 */
export type CrudFields<Values extends object> = {
  [Name in keyof Values]?: ReactNode | ((form: CrudForm<Values>) => ReactNode);
};

export interface CrudSection<Values extends object> {
  title: string;
  description?: string;
  fields: CrudFields<Values>;
}

export interface CrudFormOptions<Row, Values extends object, Output> {
  /** Checks the values, and says what create and update get. From Zod or another Standard Schema library. */
  schema: StandardSchemaV1<{ [Name in keyof Values]?: unknown }, Output>;
  /** What the form starts with: the values of a record, or for a new one the defaults. */
  values: (row: Row | undefined) => Values;
  /** In two columns on a wide screen. Write `sections` instead to give them titles. */
  fields?: CrudFields<NoInfer<Values>>;
  sections?: readonly CrudSection<NoInfer<Values>>[];
}

/** The form of a new record, or of the given one. */
export function RecordForm<Row, Values extends object, Output>(props: {
  options: CrudFormOptions<Row, Values, Output>;
  row?: Row;
  cancelTo: string;
  onSave: (output: Output) => Promise<unknown>;
}) {
  const { options, row, cancelTo, onSave } = props;
  const { fields, sections = [] } = options;
  const form = useAdminForm({
    defaultValues: options.values(row),
    schema: options.schema,
    onSave,
  });
  return (
    <FormCard form={form} cancelTo={cancelTo}>
      {fields && (
        <div className="p-6">
          <Fields form={form} fields={fields} />
        </div>
      )}
      {sections.map(({ title, description, fields: part }) => (
        <FormSection key={title} title={title} description={description}>
          <Fields form={form} fields={part} />
        </FormSection>
      ))}
    </FormCard>
  );
}

function Fields<Values extends object>(props: {
  form: CrudForm<Values>;
  fields: CrudFields<Values>;
}) {
  const { form, fields } = props;
  const names = Object.keys(fields) as (keyof Values)[];
  return (
    <FieldGrid>
      {names.map((name) => {
        const field: ReactNode | ((form: CrudForm<Values>) => ReactNode) = fields[name];
        if (typeof field === "function")
          return <Fragment key={String(name)}>{field(form)}</Fragment>;
        return (
          <form.AppField key={String(name)} name={name as never}>
            {() => field}
          </form.AppField>
        );
      })}
    </FieldGrid>
  );
}
