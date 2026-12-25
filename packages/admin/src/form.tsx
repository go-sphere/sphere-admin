import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@sphere/ui/alert-dialog";
import { Button } from "@sphere/ui/button";
import { type ReactNode, useRef } from "react";
import { Link, useBeforeUnload, useBlocker } from "react-router";
import { listPath } from "./pagination";

/**
 * The form of a page: a card with its sections, and Cancel and Save below them. Leaving the page with
 * unsaved changes asks first; Cancel does not. The router allows one such form per page.
 */
export function FormCard(props: {
  onSave: (form: FormData) => void;
  /** Whether a save is running, until the page has moved on. It turns Save off. */
  saving: boolean;
  /** Turns Save off for another reason, such as a field without native validation. */
  disabled?: boolean;
  /** Where Cancel leads. A list opens at the page number the user came from. */
  cancelTo: string;
  children: ReactNode;
}) {
  const { onSave, saving, disabled = false, cancelTo, children } = props;
  const changed = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      changed.current && !saving && currentLocation.pathname !== nextLocation.pathname,
  );
  useBeforeUnload((event) => {
    if (changed.current) event.preventDefault();
  });

  return (
    <form
      className="divide-y rounded-xl border bg-card shadow-xs"
      onChange={() => {
        changed.current = true;
      }}
      onSubmit={(event) => {
        event.preventDefault();
        onSave(new FormData(event.currentTarget));
      }}
    >
      {children}
      <div className="flex justify-end gap-2 px-6 py-4">
        <Button asChild variant="outline">
          <Link
            to={listPath(cancelTo)}
            replace
            onClick={() => {
              changed.current = false;
            }}
          >
            Cancel
          </Link>
        </Button>
        <Button type="submit" disabled={saving || disabled}>
          Save
        </Button>
      </div>
      <AlertDialog
        open={blocker.state === "blocked"}
        onOpenChange={(open) => !open && blocker.reset?.()}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard your changes?</AlertDialogTitle>
            <AlertDialogDescription>They have not been saved.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <Button type="button" variant="destructive" onClick={() => blocker.proceed?.()}>
              Discard
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}

/** Related fields, with what they are about at the left, or above them on a narrow screen. */
export function FormSection(props: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="grid grid-cols-1 gap-x-8 gap-y-5 p-6 md:grid-cols-[16rem_minmax(0,1fr)]">
      <div>
        <h2 className="font-medium text-sm">{props.title}</h2>
        {props.description && (
          <p className="mt-1 text-muted-foreground text-sm">{props.description}</p>
        )}
      </div>
      <div>{props.children}</div>
    </section>
  );
}
