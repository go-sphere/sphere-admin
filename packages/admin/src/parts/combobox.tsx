import { Badge } from "@sphere/ui/badge";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@sphere/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@sphere/ui/popover";
import { cn } from "@sphere/ui/utils";
import { keepPreviousData, type QueryKey, useQuery } from "@tanstack/react-query";
import { Check, ChevronsUpDown } from "lucide-react";
import { type ComponentProps, type ReactNode, useEffect, useState } from "react";
import { messages } from "../locale";
import { errorMessage } from "./error-message";
import type { Option } from "./options";
import { Spinner } from "./spinner";

const DEBOUNCE_MS = 250;

/** Where the options come from: a list, or the server, which gets what the user typed. */
export type OptionSource<T extends string | number> =
  | { options: readonly Option<T>[] }
  | {
      /** The key of the query, without the text. */
      optionsKey: QueryKey;
      loadOptions: (text: string) => Promise<Option<T>[]>;
      /** The options already chosen. The server's first answer may not contain them. */
      chosen?: readonly Option<T>[];
    };

type ButtonProps = Omit<ComponentProps<"button">, "value" | "onChange" | "children">;

interface PickerProps<T extends string | number> extends ButtonProps {
  source: OptionSource<T>;
  values: readonly T[];
  onPick: (value: T) => void;
  closeOnPick: boolean;
  placeholder: string;
  show: (chosen: Option<T>[]) => ReactNode;
}

function Picker<T extends string | number>(props: PickerProps<T>) {
  const { source, values, onPick, closeOnPick, placeholder, show, className, ...button } = props;
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text]);

  const remote = "loadOptions" in source ? source : undefined;
  const query = useQuery({
    queryKey: [...(remote?.optionsKey ?? ["local-options"]), "options", search],
    queryFn: async () => remote?.loadOptions(search) ?? [],
    enabled: remote !== undefined && open,
    placeholderData: keepPreviousData,
  });
  const options = "options" in source ? source.options : (query.data ?? []);

  // Remembers the labels of what was picked, because the next search no longer returns them.
  const [picked, setPicked] = useState<readonly Option<T>[]>([]);
  const known = [...options, ...picked, ...(remote?.chosen ?? [])];
  const chosen = values.map(
    (value) => known.find((option) => option.value === value) ?? { value, label: String(value) },
  );

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setText("");
        setSearch("");
      }}
      modal
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "flex min-h-9 w-full items-center gap-2 rounded-md border border-input px-3 py-1.5 text-left text-sm shadow-xs outline-none transition-[color,box-shadow]",
            "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
            "aria-invalid:border-destructive aria-invalid:ring-destructive/20",
            "disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30",
            className,
          )}
          {...button}
        >
          <span className="min-w-0 flex-1">
            {chosen.length > 0 ? (
              show(chosen)
            ) : (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
          </span>
          <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) min-w-56 p-0">
        {/* The server has already searched, so cmdk must not filter its answer again. */}
        <Command shouldFilter={!remote}>
          <CommandInput placeholder={messages().search} value={text} onValueChange={setText} />
          <CommandList>
            {query.isLoading ? (
              <div className="flex justify-center p-6 text-muted-foreground">
                <Spinner />
              </div>
            ) : (
              <CommandEmpty>
                {query.error ? errorMessage(query.error) : messages().nothingFound}
              </CommandEmpty>
            )}
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  value={String(option.value)}
                  keywords={[option.label]}
                  disabled={option.disabled}
                  onSelect={() => {
                    setPicked((current) => [...current, option]);
                    onPick(option.value);
                    if (closeOnPick) setOpen(false);
                  }}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{option.label}</span>
                    {option.description && (
                      <span className="block truncate text-muted-foreground text-xs">
                        {option.description}
                      </span>
                    )}
                  </span>
                  {values.includes(option.value) && <Check className="text-primary" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

/** A select with a search field, for more options than fit a glance or for those of the server. */
export function Combobox<T extends string | number>(
  props: ButtonProps & {
    source: OptionSource<T>;
    value: T | null;
    onChange: (value: T | null) => void;
    placeholder?: string;
  },
) {
  const { value, onChange, placeholder = messages().select, ...rest } = props;
  return (
    <Picker
      {...rest}
      placeholder={placeholder}
      values={value === null || value === "" ? [] : [value]}
      // Picking the chosen one again clears it.
      onPick={(picked) => onChange(picked === value ? null : picked)}
      closeOnPick
      show={([option]) => <span className="block truncate">{option?.label}</span>}
    />
  );
}

/** A Combobox for several values. */
export function MultiCombobox<T extends string | number>(
  props: ButtonProps & {
    source: OptionSource<T>;
    value: readonly T[];
    onChange: (value: T[]) => void;
    placeholder?: string;
  },
) {
  const { value, onChange, placeholder = messages().select, ...rest } = props;
  return (
    <Picker
      {...rest}
      placeholder={placeholder}
      values={value}
      onPick={(picked) =>
        onChange(
          value.includes(picked) ? value.filter((item) => item !== picked) : [...value, picked],
        )
      }
      closeOnPick={false}
      show={(chosen) => (
        <span className="-ml-1 flex flex-wrap gap-1">
          {chosen.map((option) => (
            <Badge key={option.value} variant="secondary">
              {option.label}
            </Badge>
          ))}
        </span>
      )}
    />
  );
}
