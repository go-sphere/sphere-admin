import { Button } from "@sphere/ui/button";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router";

/** The form of a page: a card with its sections, and Cancel and Save below them. */
export function FormCard(props: {
  onSave: (form: FormData) => void;
  /** Turns Save off, while saving or while a field without native validation is incomplete. */
  disabled: boolean;
  /** Where Cancel leads. */
  cancelTo: string;
  children: ReactNode;
}) {
  const { state } = useLocation();
  return (
    <form
      className="max-w-4xl divide-y rounded-xl border bg-card shadow-xs"
      onSubmit={(event) => {
        event.preventDefault();
        props.onSave(new FormData(event.currentTarget));
      }}
    >
      {props.children}
      <div className="flex justify-end gap-2 px-6 py-4">
        <Button asChild variant="outline">
          <Link to={props.cancelTo} state={state} replace>
            Cancel
          </Link>
        </Button>
        <Button type="submit" disabled={props.disabled}>
          Save
        </Button>
      </div>
    </form>
  );
}

/** Related fields, with what they are about at the left, or above them on a narrow screen. */
export function FormSection(props: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-8 gap-y-5 p-6 md:grid-cols-3">
      <div>
        <h2 className="font-medium text-sm">{props.title}</h2>
        {props.description && (
          <p className="mt-1 text-muted-foreground text-sm">{props.description}</p>
        )}
      </div>
      <div className="min-w-0 md:col-span-2">{props.children}</div>
    </section>
  );
}
