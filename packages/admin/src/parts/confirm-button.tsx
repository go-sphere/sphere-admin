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
import { useMutation } from "@tanstack/react-query";
import { type ComponentProps, type RefObject, useRef, useState } from "react";
import { messages } from "../locale";
import { Hint } from "./icon-button";
import { Spinner } from "./spinner";

/** What to ask before something that cannot be undone. */
export interface Confirmation {
  title: string;
  description: string;
}

/** Asks before it runs onConfirm. It stays open when onConfirm fails. */
export function ConfirmDialog(
  props: Confirmation & {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: () => Promise<unknown>;
    /** The control that opened it, which gets the focus back. */
    opener: RefObject<HTMLElement | null>;
  },
) {
  const { title, description, open, onOpenChange, onConfirm, opener } = props;
  const t = messages();
  const action = useMutation({ mutationFn: onConfirm, onSuccess: () => onOpenChange(false) });
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          opener.current?.focus();
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={action.isPending}>{t.cancel}</AlertDialogCancel>
          <Button variant="destructive" disabled={action.isPending} onClick={() => action.mutate()}>
            {action.isPending && <Spinner />}
            {t.confirm}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** A button that asks before it runs onConfirm. An aria-label is also its tooltip. */
export function ConfirmButton({
  title,
  description,
  onConfirm,
  ...button
}: ComponentProps<typeof Button> & Confirmation & { onConfirm: () => Promise<unknown> }) {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Hint text={button["aria-label"]}>
        <Button type="button" {...button} ref={opener} onClick={() => setOpen(true)} />
      </Hint>
      <ConfirmDialog {...{ title, description, onConfirm, open, opener }} onOpenChange={setOpen} />
    </>
  );
}
