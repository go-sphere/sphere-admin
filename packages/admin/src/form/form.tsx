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
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@sphere/ui/dialog";
import { FieldGroup } from "@sphere/ui/field";
import { cn } from "@sphere/ui/utils";
import { type AnyFormApi, useSelector } from "@tanstack/react-form";
import { useIsMutating } from "@tanstack/react-query";
import { type ComponentProps, type FormEvent, type ReactNode, useRef } from "react";
import { Link, useBeforeUnload, useBlocker } from "react-router";
import { listPath } from "../list/pagination";
import { messages } from "../locale";
import { Spinner } from "../parts/spinner";
import { UPLOAD_KEY } from "./upload-fields";

/** Saves the form, or goes to the first field that is wrong. The promise says whether it was saved. */
async function submit(form: AnyFormApi, event: FormEvent<HTMLFormElement>): Promise<boolean> {
  event.preventDefault();
  // A dialog's form is a child of the page's form for React, though not in the document.
  event.stopPropagation();
  const element = event.currentTarget;
  try {
    await form.handleSubmit();
  } catch {
    // useAdminForm has shown the error.
    return false;
  }
  if (form.state.isValid) return form.state.isSubmitSuccessful;
  requestAnimationFrame(() => {
    element.querySelector<HTMLElement>("[aria-invalid=true]:not([role=radiogroup])")?.focus();
  });
  return false;
}

function SaveButton({ form, children }: { form: AnyFormApi; children: ReactNode }) {
  const saving = useSelector(form.store, (state) => state.isSubmitting);
  const uploading = useIsMutating({ mutationKey: UPLOAD_KEY }) > 0;
  return (
    <Button type="submit" disabled={saving || uploading}>
      {saving && <Spinner />}
      {children}
    </Button>
  );
}

/**
 * The form of a page: a card with its sections, and Cancel and Save below them. Leaving the page with
 * unsaved changes asks first; Cancel does not. The router allows one such form per page.
 */
export function FormCard(props: {
  /** From useAdminForm. */
  form: AnyFormApi;
  /** Where Cancel leads. A list opens at the page number the user came from. */
  cancelTo: string;
  children: ReactNode;
}) {
  const { form, cancelTo, children } = props;
  const t = messages();
  const cancelled = useRef(false);
  // While it saves, onSave may move on to another page.
  const hasChanges = () =>
    !form.state.isDefaultValue && !form.state.isSubmitting && !cancelled.current;
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasChanges() && currentLocation.pathname !== nextLocation.pathname,
  );
  useBeforeUnload((event) => {
    if (hasChanges()) event.preventDefault();
  });

  return (
    <form
      noValidate
      className="divide-y rounded-xl border bg-card shadow-xs"
      onSubmit={(event) => submit(form, event)}
    >
      {children}
      <div className="flex justify-end gap-2 px-6 py-4">
        <Button asChild variant="outline">
          <Link
            to={listPath(cancelTo)}
            replace
            onClick={() => {
              cancelled.current = true;
            }}
          >
            {t.cancel}
          </Link>
        </Button>
        <SaveButton form={form}>{t.save}</SaveButton>
      </div>
      <AlertDialog
        open={blocker.state === "blocked"}
        onOpenChange={(open) => !open && blocker.reset?.()}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.discardTitle}</AlertDialogTitle>
            <AlertDialogDescription>{t.discardHint}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t.keepEditing}</AlertDialogCancel>
            <Button type="button" variant="destructive" onClick={() => blocker.proceed?.()}>
              {t.discard}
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

/** Fields in two columns on a wide screen. A field with `wide` takes both. */
export function FieldGrid({ className, ...props }: ComponentProps<typeof FieldGroup>) {
  return (
    <FieldGroup
      className={cn("grid grid-cols-1 items-start xl:grid-cols-2", className)}
      {...props}
    />
  );
}

/**
 * A question with one to three fields, such as the reason for a rejection. It closes when onSave is
 * done and forgets what was typed. A form for a record is a page with a FormCard.
 */
export function FormDialog(props: {
  /** From useAdminForm. */
  form: AnyFormApi;
  title: string;
  description: string;
  submitLabel: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  const { form, title, description, submitLabel, open, onOpenChange, children } = props;
  const t = messages();
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (form.state.isSubmitting) return;
        if (!next) form.reset();
        onOpenChange(next);
      }}
    >
      <DialogContent closeLabel={t.close}>
        <form
          noValidate
          onSubmit={async (event) => {
            if (!(await submit(form, event))) return;
            form.reset();
            onOpenChange(false);
          }}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-6">{children}</FieldGroup>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                {t.cancel}
              </Button>
            </DialogClose>
            <SaveButton form={form}>{submitLabel}</SaveButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
