import { Badge } from "@sphere/ui/badge";
import { cn } from "@sphere/ui/utils";
import { X } from "lucide-react";
import { type ComponentProps, useState } from "react";
import { messages } from "../locale";

/** A list of short texts. Enter, a comma or leaving the field adds one, Backspace removes the last. */
export function TagsInput(
  props: Omit<ComponentProps<"input">, "value" | "onChange"> & {
    value: readonly string[];
    onChange: (value: string[]) => void;
  },
) {
  const { value, onChange, onBlur, className, disabled, ...input } = props;
  const [text, setText] = useState("");

  function add(entered: string) {
    const added = entered.split(",").map((tag) => tag.trim());
    const next = [...new Set([...value, ...added])].filter(Boolean);
    if (next.length > value.length) onChange(next);
    setText("");
  }

  return (
    <div
      className={cn(
        "flex min-h-9 flex-wrap items-center gap-1 rounded-md border border-input px-2 py-1 shadow-xs transition-[color,box-shadow] dark:bg-input/30",
        "has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-[3px] has-[input:focus-visible]:ring-ring/50",
        "has-aria-invalid:border-destructive",
        disabled && "opacity-50",
        className,
      )}
    >
      {value.map((tag) => (
        <Badge key={tag} variant="secondary" className="pr-1">
          {tag}
          <button
            type="button"
            aria-label={messages().removeNamed(tag)}
            disabled={disabled}
            className="rounded-full p-0.5 outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => onChange(value.filter((other) => other !== tag))}
          >
            <X className="size-3" />
          </button>
        </Badge>
      ))}
      <input
        {...input}
        disabled={disabled}
        className="h-6 min-w-24 flex-1 bg-transparent px-1 text-base outline-none placeholder:text-muted-foreground md:text-sm"
        value={text}
        onChange={(event) => {
          // A comma ends a tag, also when several are pasted at once.
          if (event.target.value.includes(",")) add(event.target.value);
          else setText(event.target.value);
        }}
        onKeyDown={(event) => {
          // Enter also picks a word in an input method such as Pinyin.
          if (event.key === "Enter" && !event.nativeEvent.isComposing && text.trim()) {
            event.preventDefault();
            add(text);
          } else if (event.key === "Backspace" && text === "") {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={(event) => {
          add(text);
          onBlur?.(event);
        }}
      />
    </div>
  );
}
