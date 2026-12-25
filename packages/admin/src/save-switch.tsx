import { Switch } from "@sphere/ui/switch";
import { useMutation } from "@tanstack/react-query";

/**
 * A switch that saves at once, for a table row or a settings line. It shows the new state while
 * onSave runs and goes back when that fails. Let onSave wait for the query it invalidates.
 */
export function SaveSwitch(props: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onSave: (checked: boolean) => Promise<unknown>;
}) {
  const save = useMutation({ mutationFn: props.onSave });
  return (
    <Switch
      className="align-middle"
      aria-label={props.label}
      checked={save.isPending ? save.variables : props.checked}
      disabled={props.disabled || save.isPending}
      onCheckedChange={(checked) => save.mutate(checked)}
    />
  );
}
