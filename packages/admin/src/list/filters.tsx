import { Button } from "@sphere/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@sphere/ui/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@sphere/ui/select";
import { cn } from "@sphere/ui/utils";
import { Search, X } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { messages } from "../locale";
import { DateRangePicker } from "../parts/date-picker";
import type { Option } from "../parts/options";

export interface Filters<N extends string = string> {
  /** "" for a filter that is not set. */
  values: Readonly<Record<N, string>>;
  /** Whether any filter is set. */
  active: boolean;
  /** Goes back to the first page as well. */
  set: (name: N, value: string) => void;
  reset: () => void;
}

/**
 * Keeps the filters of a list in the URL, so a reload, a shared link and the way back from a record keep
 * them. Pass the values to the API and to the key of usePagedList.
 */
export function useFilters<const N extends string>(names: readonly N[]): Filters<N> {
  const [params, setParams] = useSearchParams();
  const values = Object.fromEntries(names.map((name) => [name, params.get(name) ?? ""])) as Record<
    N,
    string
  >;
  const change = (update: (params: URLSearchParams) => void) =>
    setParams(
      (current) => {
        update(current);
        current.delete("page");
        return current;
      },
      { replace: true },
    );
  return {
    values,
    active: names.some((name) => values[name] !== ""),
    set: (name, value) =>
      change((current) => (value ? current.set(name, value) : current.delete(name))),
    reset: () =>
      change((current) => {
        for (const name of names) current.delete(name);
      }),
  };
}

/** The controls above a list, with a button that clears them. DataTable shows them in one by itself. */
export function FilterBar(props: {
  filters: Pick<Filters, "active" | "reset">;
  children: ReactNode;
}) {
  const { filters, children } = props;
  return (
    <div className="flex flex-1 flex-wrap items-center gap-2">
      {children}
      {filters.active && (
        <Button variant="ghost" onClick={filters.reset}>
          <X />
          {messages().reset}
        </Button>
      )}
    </div>
  );
}

interface FilterProps<N extends string> {
  filters: Filters<N>;
  name: NoInfer<N>;
  label: string;
}

const DEBOUNCE_MS = 300;

/** A text to search for. It takes effect when the user pauses. */
export function SearchFilter<N extends string>(props: FilterProps<N> & { className?: string }) {
  const { filters, name, label, className } = props;
  const value = filters.values[name];
  const [text, setText] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** The value this input asked for. Any other one comes from outside, such as Reset or Back. */
  const own = useRef(value);
  /** The filters of now, for the timer: what else changed in the URL while it ran must stay. */
  const latest = useRef(filters);

  useEffect(() => {
    latest.current = filters;
  });
  useEffect(() => {
    if (value === own.current) return;
    own.current = value;
    clearTimeout(timer.current);
    setText(value);
  }, [value]);
  useEffect(() => () => clearTimeout(timer.current), []);

  function schedule(next: string) {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      own.current = next.trim();
      latest.current.set(name, own.current);
    }, DEBOUNCE_MS);
  }

  return (
    <InputGroup className={cn("w-full bg-card sm:w-72", className)}>
      <InputGroupAddon>
        <Search />
      </InputGroupAddon>
      <InputGroupInput
        type="search"
        aria-label={label}
        placeholder={label}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          // An input method, such as Pinyin, reports what is typed before a word is chosen.
          if (!(event.nativeEvent as InputEvent).isComposing) schedule(event.target.value);
        }}
        onCompositionEnd={(event) => schedule(event.currentTarget.value)}
      />
    </InputGroup>
  );
}

/** Radix keeps "" for "nothing chosen". */
const ANY = "__any__";

/** One of a few values, or any of them. */
export function SelectFilter<N extends string>(
  props: FilterProps<N> & { options: readonly Option<string>[] },
) {
  const { filters, name, label, options } = props;
  const value = filters.values[name];
  return (
    <Select value={value} onValueChange={(next) => filters.set(name, next === ANY ? "" : next)}>
      <SelectTrigger aria-label={label} className="bg-card">
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent position="popper">
        <SelectItem value={ANY}>{messages().anyOf(label)}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** From one day to another. Read the value with parseDateRange. */
export function DateRangeFilter<N extends string>({ filters, name, label }: FilterProps<N>) {
  return (
    <DateRangePicker
      label={label}
      value={filters.values[name]}
      onChange={(value) => filters.set(name, value)}
    />
  );
}
