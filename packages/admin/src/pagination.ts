import { keepPreviousData, type QueryKey, useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useLocation, useSearchParams } from "react-router";
import type { Page } from "./data-table";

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

const storageKey = (path: string) => `sphere-list:${path}`;

/** The address of a list as this tab last showed it, with its page number. */
export function listPath(path: string): string {
  return path + (sessionStorage.getItem(storageKey(path)) ?? "");
}

/**
 * Keeps the page number in the URL, so a reload or a shared link opens the same page. The tab
 * remembers the list's address for the way back from the pages below it, see listPath.
 */
export function usePagination(pageSize = PAGE_SIZE): Pagination {
  const [params, setParams] = useSearchParams();
  const { pathname, search } = useLocation();
  useEffect(() => sessionStorage.setItem(storageKey(pathname), search), [pathname, search]);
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

/**
 * One page of a list, for DataTable: `<DataTable {...list} />`. Everything load uses apart from the
 * page belongs in key, which is also what a change of the data invalidates. The API leaves out empty
 * lists and zero totals, so load may return undefined for both.
 */
export function usePagedList<T>(
  key: QueryKey,
  load: (params: { page: number; page_size: number }) => Promise<{
    rows: T[] | undefined;
    total: number | undefined;
  }>,
) {
  const pagination = usePagination();
  const { page, pageSize } = pagination;
  const query = useQuery({
    queryKey: [...key, "list", page, pageSize],
    queryFn: async (): Promise<Page<T>> => {
      const { rows = [], total = 0 } = await load({ page, page_size: pageSize });
      return { rows, total };
    },
    placeholderData: keepPreviousData,
  });
  return { query, pagination };
}
