import { Button } from "@sphere/ui/button";
import { Checkbox } from "@sphere/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@sphere/ui/field";
import { Input } from "@sphere/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from "@sphere/ui/input-group";
import { RadioGroup, RadioGroupItem } from "@sphere/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@sphere/ui/select";
import { Spinner } from "@sphere/ui/spinner";
import { Switch } from "@sphere/ui/switch";
import { Textarea } from "@sphere/ui/textarea";
import { cn } from "@sphere/ui/utils";
import { createFormHookContexts } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { Eye, EyeOff, ImageUp, Plus, Trash2 } from "lucide-react";
import { type ComponentProps, type ReactNode, useId, useState } from "react";
import { Combobox, MultiCombobox, type OptionSource } from "./combobox";
import { DatePicker } from "./date-picker";
import type { Option } from "./options";
import { TagsInput } from "./tags-input";

export const { fieldContext, formContext, useFieldContext } = createFormHookContexts();

/** Marks the uploads of a form. FormCard does not save while one is running. */
export const UPLOAD_KEY = ["sphere-form-upload"];

interface FieldProps {
  label: string;
  description?: ReactNode;
  /** Spans both columns of a FieldGrid. */
  wide?: boolean;
}

/** The field of the surrounding AppField, with the props that tie its control to label and error. */
function useField<T>({ description }: Pick<FieldProps, "description">) {
  const field = useFieldContext<T>();
  const id = useId();
  const errors: { message?: string }[] = field.state.meta.errors;
  const invalid = errors.length > 0;
  return {
    field,
    value: field.state.value,
    errors,
    invalid,
    control: {
      id,
      name: field.name,
      onBlur: field.handleBlur,
      "aria-invalid": invalid || undefined,
      "aria-describedby":
        [description && `${id}-description`, invalid && `${id}-error`].filter(Boolean).join(" ") ||
        undefined,
    },
  };
}

type FieldState = Pick<ReturnType<typeof useField>, "errors" | "invalid"> & { id: string };

const wideClass = "xl:col-span-2";

function Notes({ id, errors, description }: FieldState & Pick<FieldProps, "description">) {
  return (
    <>
      {description && <FieldDescription id={`${id}-description`}>{description}</FieldDescription>}
      <FieldError id={`${id}-error`} errors={errors} />
    </>
  );
}

/** Label, control, description and error of a field with one control. */
function Frame(props: FieldProps & { state: FieldState; children: ReactNode }) {
  const { label, description, wide, state, children } = props;
  return (
    <Field data-invalid={state.invalid} className={cn(wide && wideClass)}>
      <FieldLabel htmlFor={state.id}>{label}</FieldLabel>
      {children}
      <Notes {...state} description={description} />
    </Field>
  );
}

/** The same for a field with a control per option, which a legend names. */
function GroupFrame(props: FieldProps & { state: FieldState; children: ReactNode }) {
  const { label, description, wide, state, children } = props;
  return (
    <FieldSet className={cn("gap-3", wide && wideClass)} data-invalid={state.invalid}>
      <FieldLegend variant="label" className="mb-3">
        {label}
      </FieldLegend>
      {children}
      <Notes {...state} description={description} />
    </FieldSet>
  );
}

type InputProps = Omit<ComponentProps<"input">, keyof FieldProps | "value" | "onChange" | "type">;

/** A string. */
export function TextField({
  label,
  description,
  wide,
  ...input
}: FieldProps & InputProps & { type?: "text" | "email" | "url" | "tel" }) {
  const { field, value, control, ...state } = useField<string>({ description });
  return (
    <Frame {...{ label, description, wide }} state={{ ...state, id: control.id }}>
      <Input
        autoComplete="off"
        {...input}
        {...control}
        value={value}
        onChange={(event) => field.handleChange(event.target.value)}
      />
    </Frame>
  );
}

/** A string that is hidden until the user asks to see it. */
export function PasswordField({ label, description, wide, ...input }: FieldProps & InputProps) {
  const { field, value, control, ...state } = useField<string>({ description });
  const [visible, setVisible] = useState(false);
  return (
    <Frame {...{ label, description, wide }} state={{ ...state, id: control.id }}>
      <InputGroup>
        <InputGroupInput
          autoComplete="new-password"
          {...input}
          {...control}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => field.handleChange(event.target.value)}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            aria-label="Show password"
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </Frame>
  );
}

/** A number, or null while the field is empty. */
export function NumberField({
  label,
  description,
  wide,
  unit,
  ...input
}: FieldProps & InputProps & { unit?: string }) {
  const { field, value, control, ...state } = useField<number | null>({ description });
  return (
    <Frame {...{ label, description, wide }} state={{ ...state, id: control.id }}>
      <InputGroup>
        <InputGroupInput
          step="any"
          {...input}
          {...control}
          type="number"
          className="tabular-nums"
          value={value ?? ""}
          onChange={(event) => {
            const { valueAsNumber } = event.target;
            field.handleChange(Number.isNaN(valueAsNumber) ? null : valueAsNumber);
          }}
          // The wheel would change the value of a focused field while the page scrolls.
          onWheel={(event) => event.currentTarget.blur()}
        />
        {unit && (
          <InputGroupAddon align="inline-end">
            <InputGroupText>{unit}</InputGroupText>
          </InputGroupAddon>
        )}
      </InputGroup>
    </Frame>
  );
}

/** A string of several lines. */
export function TextareaField({
  label,
  description,
  wide,
  ...textarea
}: FieldProps & Omit<ComponentProps<"textarea">, keyof FieldProps | "value" | "onChange">) {
  const { field, value, control, ...state } = useField<string>({ description });
  return (
    <Frame {...{ label, description, wide }} state={{ ...state, id: control.id }}>
      <Textarea
        {...textarea}
        {...control}
        value={value}
        onChange={(event) => field.handleChange(event.target.value)}
      />
    </Frame>
  );
}

/** One of up to about ten options. */
export function SelectField<T extends string | number>(
  props: FieldProps & { options: readonly Option<T>[]; placeholder?: string; disabled?: boolean },
) {
  const { options, placeholder = "Select…", disabled, ...frame } = props;
  const { field, value, control, ...state } = useField<T | null>(frame);
  const { name, onBlur, ...trigger } = control;
  return (
    <Frame {...frame} state={{ ...state, id: control.id }}>
      <Select
        name={name}
        disabled={disabled}
        value={value === null ? "" : String(value)}
        onValueChange={(next) => {
          const option = options.find((candidate) => String(candidate.value) === next);
          // The hidden native select reports "" when the options change.
          if (option) field.handleChange(option.value);
        }}
      >
        <SelectTrigger {...trigger} onBlur={onBlur} className="w-full">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent position="popper">
          {options.map((option) => (
            <SelectItem key={option.value} value={String(option.value)} disabled={option.disabled}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Frame>
  );
}

/** One of many options, which the user can search. They may come from the server. */
export function ComboboxField<T extends string | number>(
  props: FieldProps & { source: OptionSource<T>; placeholder?: string; disabled?: boolean },
) {
  const { source, placeholder, disabled, ...frame } = props;
  const { field, value, control, ...state } = useField<T | null>(frame);
  return (
    <Frame {...frame} state={{ ...state, id: control.id }}>
      <Combobox
        {...control}
        {...{ source, placeholder, disabled, value }}
        onChange={(next) => field.handleChange(next)}
      />
    </Frame>
  );
}

/** Several of many options. */
export function MultiComboboxField<T extends string | number>(
  props: FieldProps & { source: OptionSource<T>; placeholder?: string; disabled?: boolean },
) {
  const { source, placeholder, disabled, ...frame } = props;
  const { field, value, control, ...state } = useField<T[]>(frame);
  return (
    <Frame {...frame} state={{ ...state, id: control.id }}>
      <MultiCombobox
        {...control}
        {...{ source, placeholder, disabled, value }}
        onChange={(next) => field.handleChange(next)}
      />
    </Frame>
  );
}

const choices = "grid gap-3 sm:grid-cols-2";

function Choice(props: { id: string; option: Option; disabled?: boolean; children: ReactNode }) {
  const { id, option, disabled, children } = props;
  return (
    <FieldLabel htmlFor={id}>
      <Field orientation="horizontal" data-disabled={disabled || option.disabled}>
        {children}
        <FieldContent>
          <FieldTitle>{option.label}</FieldTitle>
          {option.description && <FieldDescription>{option.description}</FieldDescription>}
        </FieldContent>
      </Field>
    </FieldLabel>
  );
}

/** One of a few options, all of them visible, with room to explain each. */
export function RadioField<T extends string>(
  props: FieldProps & { options: readonly Option<T>[]; disabled?: boolean },
) {
  const { options, disabled, ...frame } = props;
  const { field, value, control, ...state } = useField<T | null>(frame);
  const { id, ...group } = control;
  return (
    <GroupFrame {...frame} state={{ ...state, id }}>
      <RadioGroup
        {...group}
        aria-label={frame.label}
        className={choices}
        disabled={disabled}
        value={value ?? ""}
        onValueChange={(next) => field.handleChange(next as T)}
      >
        {options.map((option) => (
          <Choice key={option.value} id={`${id}-${option.value}`} {...{ option, disabled }}>
            <RadioGroupItem
              id={`${id}-${option.value}`}
              value={option.value}
              disabled={option.disabled}
              aria-invalid={state.invalid || undefined}
            />
          </Choice>
        ))}
      </RadioGroup>
    </GroupFrame>
  );
}

/** Any of a few options, all of them visible. */
export function CheckboxesField<T extends string>(
  props: FieldProps & { options: readonly Option<T>[]; disabled?: boolean },
) {
  const { options, disabled, ...frame } = props;
  const { field, value, control, ...state } = useField<T[]>(frame);
  const { id } = control;
  return (
    <GroupFrame {...frame} state={{ ...state, id }}>
      <div className={choices}>
        {options.map((option) => (
          <Choice key={option.value} id={`${id}-${option.value}`} {...{ option, disabled }}>
            <Checkbox
              id={`${id}-${option.value}`}
              aria-invalid={state.invalid || undefined}
              disabled={disabled || option.disabled}
              checked={value.includes(option.value)}
              onBlur={control.onBlur}
              onCheckedChange={(checked) =>
                field.handleChange(
                  checked === true
                    ? [...value, option.value]
                    : value.filter((item) => item !== option.value),
                )
              }
            />
          </Choice>
        ))}
      </div>
    </GroupFrame>
  );
}

/** A boolean that takes effect with the form. SaveSwitch is the one that saves at once. */
export function SwitchField(props: FieldProps & { disabled?: boolean }) {
  const { label, description, wide, disabled } = props;
  const { field, value, control, ...state } = useField<boolean>({ description });
  return (
    <Field
      orientation="horizontal"
      data-invalid={state.invalid}
      data-disabled={disabled}
      className={cn(wide && wideClass)}
    >
      <FieldContent>
        <FieldLabel htmlFor={control.id}>{label}</FieldLabel>
        <Notes {...state} id={control.id} description={description} />
      </FieldContent>
      <Switch
        {...control}
        disabled={disabled}
        checked={value}
        onCheckedChange={(checked) => field.handleChange(checked)}
      />
    </Field>
  );
}

/** A day, or with `time` a day and a time, in Unix seconds. Null while it is empty. */
export function DateField(props: FieldProps & { time?: boolean; disabled?: boolean }) {
  const { time, disabled, ...frame } = props;
  const { field, value, control, ...state } = useField<number | null>(frame);
  return (
    <Frame {...frame} state={{ ...state, id: control.id }}>
      <DatePicker
        {...control}
        {...{ time, disabled, value }}
        onChange={(next) => field.handleChange(next)}
      />
    </Frame>
  );
}

/** A list of short texts that the user writes. */
export function TagsField(props: FieldProps & { placeholder?: string; disabled?: boolean }) {
  const { placeholder, disabled, ...frame } = props;
  const { field, value, control, ...state } = useField<string[]>(frame);
  return (
    <Frame {...frame} state={{ ...state, id: control.id }}>
      <TagsInput
        {...control}
        {...{ placeholder, disabled, value }}
        onChange={(next) => field.handleChange(next)}
      />
    </Frame>
  );
}

/** The URL of an image, or "". A chosen file is uploaded at once; the form saves its URL. */
export function ImageField(props: FieldProps & { upload: (file: File) => Promise<string> }) {
  const { upload, ...frame } = props;
  const { field, value, control, ...state } = useField<string>(frame);
  const action = useMutation({
    mutationKey: UPLOAD_KEY,
    mutationFn: upload,
    onSuccess: (url) => field.handleChange(url),
  });
  return (
    <Frame {...frame} state={{ ...state, id: control.id }}>
      <div className="flex items-center gap-4">
        <span className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-secondary text-secondary-foreground">
          {action.isPending ? (
            <Spinner />
          ) : value ? (
            <img src={value} alt="" className="size-full object-cover" />
          ) : (
            <ImageUp className="size-5" />
          )}
        </span>
        <input
          {...control}
          type="file"
          accept="image/*"
          className="peer sr-only"
          disabled={action.isPending}
          onChange={(event) => {
            const file = event.target.files?.[0];
            // Lets the user choose the same file again after a failure.
            event.target.value = "";
            if (file) action.mutate(file);
          }}
        />
        <Button
          asChild
          variant="outline"
          size="sm"
          className="peer-focus-visible:border-ring peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50"
        >
          <label htmlFor={control.id}>{action.isPending ? "Uploading…" : "Choose image"}</label>
        </Button>
        {value && !action.isPending && (
          <Button type="button" variant="ghost" size="sm" onClick={() => field.handleChange("")}>
            Remove
          </Button>
        )}
      </div>
    </Frame>
  );
}

/**
 * A list of rows with fields of their own. Use it with `mode="array"` and render the fields of a row,
 * such as `links[${index}].url`.
 */
export function RowsField<T>(
  props: FieldProps & {
    /** A new row. */
    empty: T;
    addLabel: string;
    children: (index: number) => ReactNode;
  },
) {
  const { empty, addLabel, children, ...frame } = props;
  const { field, value, control, ...state } = useField<T[]>(frame);
  return (
    <GroupFrame {...frame} state={{ ...state, id: control.id }}>
      {value.map((_, index) => (
        <div
          // The rows have no ID, and their values live in the form.
          key={index}
          className="flex items-start gap-3"
        >
          <div className="grid min-w-0 flex-1 gap-3 sm:auto-cols-fr sm:grid-flow-col">
            {children(index)}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="mt-6.5"
            aria-label={`Remove row ${index + 1}`}
            onClick={() => field.removeValue(index)}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-fit"
        onClick={() => field.pushValue(empty as never)}
      >
        <Plus />
        {addLabel}
      </Button>
    </GroupFrame>
  );
}
