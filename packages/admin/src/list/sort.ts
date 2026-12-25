import { useSearchParams } from "react-router";

export interface Sort {
  /** The field the list is sorted by, or "" for the order of the server. */
  field: string;
  descending: boolean;
  /** The same as an `order_by` of the Google API guidelines: "", "price" or "price desc". */
  orderBy: string;
  /** Ascending first, then descending, then not at all. */
  toggle: (field: string) => void;
}

/** "price" sorts ascending and "-price" descending, as in the URL. */
export function parseSort(value: string | null): Omit<Sort, "toggle"> {
  const descending = value?.startsWith("-") ?? false;
  const field = (descending ? value?.slice(1) : value) ?? "";
  return { field, descending, orderBy: field && descending ? `${field} desc` : field };
}

export function nextSort({ field, descending }: Omit<Sort, "toggle">, clicked: string): string {
  if (field !== clicked) return clicked;
  return descending ? "" : `-${clicked}`;
}

/** Keeps the order of a list in the URL. Give the result to DataTable and orderBy to the API. */
export function useSort(): Sort {
  const [params, setParams] = useSearchParams();
  const sort = parseSort(params.get("sort"));
  return {
    ...sort,
    toggle: (field) =>
      setParams((current) => {
        const next = nextSort(sort, field);
        if (next) current.set("sort", next);
        else current.delete("sort");
        current.delete("page");
        return current;
      }),
  };
}
