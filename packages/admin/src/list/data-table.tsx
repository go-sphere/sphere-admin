import { Button } from "@sphere/ui/button";
import { Checkbox } from "@sphere/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@sphere/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@sphere/ui/select";
import { Skeleton } from "@sphere/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@sphere/ui/table";
import { cn } from "@sphere/ui/utils";
import type { UseQueryResult } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Columns3,
  RefreshCw,
  SearchX,
  TriangleAlert,
  X,
} from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { useLocation } from "react-router";
import { messages } from "../locale";
import { errorMessage } from "../parts/error-message";
import { IconButton } from "../parts/icon-button";
import { EmptyState } from "../parts/status";
import { type AutoRefresh, REFRESH_INTERVALS } from "./auto-refresh";
import { FilterBar, type Filters } from "./filters";
import { PAGE_SIZE, PAGE_SIZES, type Pagination } from "./pagination";
import type { Sort } from "./sort";

/** One page of a list. The API leaves out empty lists and zero totals, so queries fill them in. */
export interface Page<T> {
  rows: T[];
  total: number;
}

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  /** For the heading and the cells. */
  className?: string;
  /** The API's name for the field, if it can sort by it. Needs `sort` on the table. */
  sortBy?: string;
  /** Lets the user hide the column. "hidden" starts without it. The browser remembers the choice. */
  optional?: true | "hidden";
}

type RowKey = string | number;

export interface DataTableProps<T> {
  query: UseQueryResult<Page<T>>;
  columns: readonly Column<T>[];
  rowKey: (row: T) => RowKey;
  pagination: Pagination;
  /** From usePagedList with autoRefresh. Adds the choice of an interval. */
  autoRefresh?: AutoRefresh;
  /** Shown instead of the table when the list has no rows at all. */
  empty: ReactNode;
  /** From useFilters, with their controls in `toolbar`. */
  filters?: Pick<Filters, "active" | "reset">;
  /** SearchFilter, SelectFilter and DateRangeFilter, above the table. */
  toolbar?: ReactNode;
  /** From useSort. Columns with sortBy get a heading to press. */
  sort?: Sort;
  /** Adds checkboxes, and these actions for the rows on this page that are checked. */
  bulkActions?: (rows: T[]) => ReactNode;
  /** Whether a row can be checked. */
  selectable?: (row: T) => boolean;
  /** Lower rows, for cells with one line of text and no picture. */
  compact?: boolean;
}

/**
 * A server-paged table with its loading, error and empty states. Filters, sorting, hidden columns and
 * bulk actions appear when their props are given.
 */
export function DataTable<T>(props: DataTableProps<T>) {
  const { query, rowKey, pagination, empty, filters, toolbar, sort, bulkActions } = props;
  const { selectable = () => true } = props;
  const cellClass = props.compact ? "h-12 px-5 py-1" : "h-16 px-5";
  const t = messages();
  const { data, error } = query;
  const { columns, menu } = useColumns(props.columns);
  const [checked, setChecked] = useState<ReadonlySet<RowKey>>(new Set());

  const candidates = bulkActions ? (data?.rows.filter(selectable) ?? []) : [];
  // Only rows on the screen count, so an action never reaches one that the user no longer sees.
  const selected = candidates.filter((row) => checked.has(rowKey(row)));

  function check(rows: T[], on: boolean) {
    const next = new Set(checked);
    for (const row of rows) {
      if (on) next.add(rowKey(row));
      else next.delete(rowKey(row));
    }
    setChecked(next);
  }

  function table() {
    if (!data && error) {
      return (
        <EmptyState icon={TriangleAlert} title={t.listFailed} description={errorMessage(error)}>
          <Button variant="outline" onClick={() => query.refetch()}>
            {t.tryAgain}
          </Button>
        </EmptyState>
      );
    }
    if (data?.total === 0) {
      if (!filters?.active) return empty;
      return (
        <EmptyState icon={SearchX} title={t.noMatches}>
          <Button variant="outline" onClick={filters.reset}>
            {t.resetFilters}
          </Button>
        </EmptyState>
      );
    }
    return (
      <>
        <Table>
          <TableHeader className="bg-muted/60">
            <TableRow className="hover:bg-transparent">
              {bulkActions && (
                <TableHead scope="col" className="w-0 pl-5">
                  <Checkbox
                    aria-label={t.selectAll}
                    disabled={candidates.length === 0}
                    checked={
                      selected.length > 0 &&
                      (selected.length === candidates.length || "indeterminate")
                    }
                    onCheckedChange={(on) => check(candidates, on === true)}
                  />
                </TableHead>
              )}
              {columns.map((column) => (
                <Heading key={column.header} column={column} sort={sort} />
              ))}
            </TableRow>
          </TableHeader>
          <TableBody className={cn("transition-opacity", query.isPlaceholderData && "opacity-50")}>
            {data
              ? data.rows.map((row) => (
                  <TableRow
                    key={rowKey(row)}
                    data-state={selected.includes(row) ? "selected" : undefined}
                  >
                    {bulkActions && (
                      <TableCell className="w-0 pl-5">
                        <Checkbox
                          aria-label={t.selectRow}
                          disabled={!selectable(row)}
                          checked={selected.includes(row)}
                          onCheckedChange={(on) => check([row], on === true)}
                        />
                      </TableCell>
                    )}
                    {columns.map((column) => (
                      <TableCell key={column.header} className={cn(cellClass, column.className)}>
                        {column.cell(row)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              : [0.9, 0.6, 0.3].map((opacity) => (
                  <TableRow key={opacity} style={{ opacity }}>
                    {bulkActions && <TableCell />}
                    {columns.map((column) => (
                      <TableCell key={column.header} className={cellClass}>
                        <Skeleton className="h-4 w-24 max-w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
          </TableBody>
        </Table>
        {data && (
          <Pager
            pagination={pagination}
            total={data.total}
            query={query}
            autoRefresh={props.autoRefresh}
          />
        )}
      </>
    );
  }

  return (
    <>
      {(toolbar || menu) && (
        <div className="mb-3 flex items-start gap-2">
          {filters ? (
            <FilterBar filters={filters}>{toolbar}</FilterBar>
          ) : (
            <div className="flex-1">{toolbar}</div>
          )}
          {menu}
        </div>
      )}
      {/*
        Clip, because the pager could not stick to the bottom of the screen inside overflow-hidden. Sticky
        starts from the inside of the page's padding, which the offsets below take off again.
      */}
      <div className="overflow-clip rounded-xl border bg-card shadow-xs">{table()}</div>
      {selected.length > 0 && (
        <section
          aria-label={t.selectedActions}
          className="sticky bottom-[calc(4rem-var(--page-padding,0px))] z-10 mx-auto mt-4 mb-12 flex w-fit max-w-full flex-wrap items-center gap-2 rounded-xl border bg-popover py-2 pr-2 pl-4 shadow-lg"
        >
          <span className="mr-2 text-sm tabular-nums">{t.selected(selected.length)}</span>
          {bulkActions?.(selected)}
          <IconButton label={t.clearSelection} icon={X} onClick={() => setChecked(new Set())} />
        </section>
      )}
    </>
  );
}

function Heading<T>({ column, sort }: { column: Column<T>; sort?: Sort }) {
  const { header, sortBy, className } = column;
  const head = cn("px-5 text-muted-foreground text-xs", className);
  if (!sort || !sortBy)
    return (
      <TableHead scope="col" className={head}>
        {header}
      </TableHead>
    );
  const active = sort.field === sortBy;
  const direction = sort.descending ? "descending" : "ascending";
  const Icon = active ? (sort.descending ? ArrowDown : ArrowUp) : ChevronsUpDown;
  return (
    <TableHead scope="col" className={head} aria-sort={active ? direction : "none"}>
      <button
        type="button"
        className={cn(
          "inline-flex items-center gap-1 rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
          active && "text-foreground",
        )}
        onClick={() => sort.toggle(sortBy)}
      >
        {header}
        <Icon className={cn("size-3.5", !active && "opacity-60")} />
      </button>
    </TableHead>
  );
}

const columnsKey = (path: string) => `sphere-columns:${path}`;

function readColumns(path: string): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(columnsKey(path)) ?? "{}");
  } catch {
    return {};
  }
}

/** The columns to show, and the menu that changes them if any column is optional. */
function useColumns<T>(all: readonly Column<T>[]) {
  const { pathname } = useLocation();
  const [choices, setChoices] = useState(() => readColumns(pathname));
  const isShown = ({ header, optional }: Column<T>) =>
    !optional || (choices[header] ?? optional !== "hidden");
  const optional = all.filter((column) => column.optional);

  function choose(header: string, shown: boolean) {
    const next = { ...choices, [header]: shown };
    setChoices(next);
    localStorage.setItem(columnsKey(pathname), JSON.stringify(next));
  }

  const menu = optional.length > 0 && (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="bg-card">
          <Columns3 />
          {messages().columns}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {optional.map((column) => (
          <DropdownMenuCheckboxItem
            key={column.header}
            checked={isShown(column)}
            // Keeps the menu open for the next column.
            onSelect={(event) => event.preventDefault()}
            onCheckedChange={(shown) => choose(column.header, shown)}
          >
            {column.header}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
  return { columns: all.filter(isShown), menu };
}

function Pager(props: {
  pagination: Pagination;
  total: number;
  query: Pick<UseQueryResult, "isFetching" | "isError" | "refetch">;
  autoRefresh?: AutoRefresh;
}) {
  const { pagination, total, query, autoRefresh } = props;
  const { page, pageSize, setPage, setPageSize } = pagination;
  const t = messages();
  const last = Math.max(0, Math.ceil(total / pageSize) - 1);
  // Deleting the last row of the last page leaves the URL past the end.
  useEffect(() => {
    if (page > last) setPage(last);
  });
  const first = page * pageSize;
  return (
    <div className="sticky bottom-[calc(-1*var(--page-padding,0px))] flex h-12 items-center gap-1 border-t bg-card px-5 text-muted-foreground text-sm tabular-nums">
      <span>
        {last === 0 ? t.total(total) : t.range(first + 1, Math.min(first + pageSize, total), total)}
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t.refresh}
        disabled={query.isFetching}
        onClick={() => query.refetch()}
      >
        <RefreshCw className={cn(query.isFetching && "animate-spin")} />
      </Button>
      {autoRefresh && <RefreshMenu {...autoRefresh} />}
      {query.isError && (
        <span role="status" className="ml-1 flex items-center gap-1.5 text-warning">
          <TriangleAlert className="size-4" />
          {t.refreshFailed}
        </span>
      )}
      {total > PAGE_SIZE && (
        <Select value={String(pageSize)} onValueChange={(size) => setPageSize(Number(size))}>
          <SelectTrigger size="sm" aria-label={t.rowsPerPage} className="ml-auto max-sm:hidden">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            {PAGE_SIZES.map((size) => (
              <SelectItem key={size} value={String(size)}>
                {t.perPage(size)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {last > 0 && (
        <div className="flex items-center gap-1 max-sm:ml-auto">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t.previousPage}
            disabled={page <= 0}
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft />
          </Button>
          <span>
            {page + 1} / {last + 1}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t.nextPage}
            disabled={page >= last}
            onClick={() => setPage(page + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      )}
    </div>
  );
}

const duration = (every: number) =>
  every < 60 ? messages().seconds(every) : messages().minutes(every / 60);

function RefreshMenu({ every, setEvery }: AutoRefresh) {
  const t = messages();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="-ml-1 gap-1 px-1.5!"
          aria-label={every ? t.autoRefreshOn(duration(every)) : t.autoRefresh}
        >
          {every > 0 && duration(every)}
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuLabel className="text-muted-foreground text-xs">
          {t.autoRefresh}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={String(every)}
          onValueChange={(choice) => setEvery(Number(choice))}
        >
          <DropdownMenuRadioItem value="0">{t.autoRefreshOff}</DropdownMenuRadioItem>
          {REFRESH_INTERVALS.map((interval) => (
            <DropdownMenuRadioItem key={interval} value={String(interval)}>
              {t.autoRefreshEvery(duration(interval))}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
