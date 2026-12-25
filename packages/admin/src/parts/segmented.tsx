import { ToggleGroup, ToggleGroupItem } from "@sphere/ui/toggle-group";

/** Picks one of a few short options, all of them visible. */
export function Segmented<T extends string>(props: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <ToggleGroup
      type="single"
      aria-label={props.label}
      value={props.value}
      // Pressing the selected option again reports an empty value.
      onValueChange={(value) => value && props.onChange(value as T)}
      spacing={0.5}
      className="h-9 rounded-lg border bg-muted p-0.5"
    >
      {props.options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          className="h-full rounded-md px-3 text-muted-foreground hover:text-foreground data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-xs"
        >
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
