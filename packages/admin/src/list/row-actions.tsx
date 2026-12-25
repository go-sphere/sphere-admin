import { Button } from "@sphere/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@sphere/ui/dropdown-menu";
import { useMutation } from "@tanstack/react-query";
import { Ellipsis, type LucideIcon } from "lucide-react";
import { useRef, useState } from "react";
import { Link } from "react-router";
import { messages } from "../locale";
import { type Confirmation, ConfirmDialog } from "../parts/confirm-button";

export type RowAction = { label: string; icon?: LucideIcon; disabled?: boolean } & (
  | { to: string }
  | {
      /** A failure shows a toast. */
      run: () => unknown;
      /** Asks first. */
      confirm?: Confirmation;
      destructive?: boolean;
    }
);

/** The actions of a table row behind one "…" button. False entries are left out. */
export function RowActions(props: {
  /** What the actions are for, such as the name of the row. */
  label: string;
  actions: readonly (RowAction | false)[];
}) {
  const [asking, setAsking] = useState<{ confirm: Confirmation; run: () => unknown } | null>(null);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const action = useMutation({ mutationFn: async (run: () => unknown) => run() });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            ref={trigger}
            variant="ghost"
            size="icon"
            aria-label={messages().actionsFor(props.label)}
          >
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-40">
          {props.actions
            .filter((entry) => entry !== false)
            .map((entry) => {
              const { label, icon: Icon, disabled } = entry;
              const content = (
                <>
                  {Icon && <Icon />}
                  {label}
                </>
              );
              if ("to" in entry) {
                return (
                  <DropdownMenuItem key={label} disabled={disabled} asChild>
                    <Link to={entry.to}>{content}</Link>
                  </DropdownMenuItem>
                );
              }
              const { run, confirm, destructive } = entry;
              return (
                <DropdownMenuItem
                  key={label}
                  disabled={disabled}
                  variant={destructive ? "destructive" : "default"}
                  onSelect={() => {
                    if (!confirm) return action.mutate(run);
                    setAsking({ confirm, run });
                    setOpen(true);
                  }}
                >
                  {content}
                </DropdownMenuItem>
              );
            })}
        </DropdownMenuContent>
      </DropdownMenu>
      {asking && (
        <ConfirmDialog
          {...asking.confirm}
          open={open}
          onOpenChange={setOpen}
          opener={trigger}
          onConfirm={async () => asking.run()}
        />
      )}
    </>
  );
}
