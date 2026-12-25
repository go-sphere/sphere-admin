import { useSearchParams } from "react-router";

export const PAGE_SIZE = 20;

/** Page numbers start at 1 in the URL and at 0 in the API. Anything else means the first page. */
export function parsePage(value: string | null): number {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page - 1 : 0;
}

export interface Pagination {
  /** The API's page index, from 0. */
  page: number;
  pageSize: number;
  setPage: (page: number) => void;
}

/** Keeps the page number in the URL, so a reload or a shared link opens the same page. */
export function usePagination(pageSize = PAGE_SIZE): Pagination {
  const [params, setParams] = useSearchParams();
  return {
    page: parsePage(params.get("page")),
    pageSize,
    setPage: (page) =>
      setParams((current) => {
        current.set("page", String(page + 1));
        return current;
      }),
  };
}
