import { keepPreviousData, type QueryKey, useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useLocation, useSearchParams } from "react-router";
import { useAutoRefresh } from "./auto-refresh";
import type { Page } from "./data-table";

export const PAGE_SIZE = 20;
/** The most rows the API returns at once. */
export const MAX_PAGE_SIZE = 500;
/** What the user can choose from. */
export const PAGE_SIZES: readonly number[] = [PAGE_SIZE, 50, 100];

/** Page numbers start at 1 in the URL and at 0 in the API. Anything else means the first page. */
export function parsePage(value: string | null): number {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page - 1 : 0;
}

export function parsePageSize(value: string | null): number {
  const size = Number(value);
  return PAGE_SIZES.includes(size) ? size : PAGE_SIZE;
}

export interface Pagination {
  /** The API's page index, from 0. */
  page: number;
  pageSize: number;
  setPage: (page: number) => void;
  /** Goes back to the first page as well. */
  setPageSize: (size: number) => void;
}

const storageKey = (path: string) => `sphere-list:${path}`;

/** The address of a list as this tab last showed it, with its page number and its filters. */
export function listPath(path: string): string {
  return path + (sessionStorage.getItem(storageKey(path)) ?? "");
}

/**
 * Keeps the page number and the page size in the URL, so a reload or a shared link opens the same
 * page. The tab remembers the list's address for the way back from the pages below it, see listPath.
 */
export function usePagination(): Pagination {
  const [params, setParams] = useSearchParams();
  const { pathname, search } = useLocation();
  useEffect(() => sessionStorage.setItem(storageKey(pathname), search), [pathname, search]);
  return {
    page: parsePage(params.get("page")),
    pageSize: parsePageSize(params.get("size")),
    setPage: (page) =>
      setParams((current) => {
        current.set("page", String(page + 1));
        return current;
      }),
    setPageSize: (size) =>
      setParams((current) => {
        current.set("size", String(size));
        current.delete("page");
        return current;
      }),
  };
}

type LoadPage<T> = (params: { page: number; page_size: number }) => Promise<{
  rows: T[] | undefined;
  total: number | undefined;
}>;

/**
 * One page of a list, for DataTable: `<DataTable {...list} />`. Everything load uses apart from the
 * page belongs in key, which is also what a change of the data invalidates: `["orders", filters.values,
 * sort.orderBy]`. The API leaves out empty lists and zero totals, so load may return undefined for both.
 *
 * With autoRefresh the user can have the list reloaded every so often, while its tab is visible.
 */
export function usePagedList<T>(
  key: QueryKey,
  load: LoadPage<T>,
  options: { autoRefresh?: boolean } = {},
) {
  const pagination = usePagination();
  const refresh = useAutoRefresh();
  const autoRefresh = options.autoRefresh ? refresh : undefined;
  const { page, pageSize } = pagination;
  const query = useQuery({
    queryKey: [...key, "list", page, pageSize],
    queryFn: async (): Promise<Page<T>> => {
      const { rows = [], total = 0 } = await load({ page, page_size: pageSize });
      return { rows, total };
    },
    placeholderData: keepPreviousData,
    refetchInterval: autoRefresh?.every ? autoRefresh.every * 1000 : false,
  });
  return { query, pagination, autoRefresh };
}

/** Reads every page of a list, for an export or a select with all entries. */
export async function loadAllPages<T>(load: LoadPage<T>): Promise<T[]> {
  const all: T[] = [];
  for (let page = 0; ; page++) {
    const { rows = [], total = 0 } = await load({ page, page_size: MAX_PAGE_SIZE });
    all.push(...rows);
    if (rows.length === 0 || all.length >= total) return all;
  }
}
