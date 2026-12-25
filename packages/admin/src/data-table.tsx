import { Button } from "@sphere/ui/button";
import { Skeleton } from "@sphere/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@sphere/ui/table";
import { cn } from "@sphere/ui/utils";
import type { UseQueryResult } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, TriangleAlert } from "lucide-react";
import { type ReactNode, useEffect } from "react";
import type { Pagination } from "./pagination";
import { errorMessage } from "./query";
import { EmptyState } from "./status";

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
}

/** A server-paged table with its loading, error and empty states. */
export function DataTable<T>(props: {
  query: UseQueryResult<Page<T>>;
  columns: Column<T>[];
  rowKey: (row: T) => string | number;
  pagination: Pagination;
  /** Shown instead of the table when the list has no rows at all. */
  empty: ReactNode;
}) {
  const { query, columns, rowKey, pagination, empty } = props;
  const { data, error } = query;

  function content() {
    if (!data && error) {
      return (
        <EmptyState
          icon={TriangleAlert}
          title="The list could not be loaded"
          description={errorMessage(error)}
        >
          <Button variant="outline" onClick={() => query.refetch()}>
            Try again
          </Button>
        </EmptyState>
      );
    }
    if (data?.total === 0) return empty;
    return (
      <>
        <Table>
          <TableHeader className="bg-muted/60">
            <TableRow className="hover:bg-transparent">
              {columns.map((column) => (
                <TableHead
                  key={column.header}
                  className={cn("px-5 text-muted-foreground text-xs", column.className)}
                >
                  {column.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody className={cn("transition-opacity", query.isPlaceholderData && "opacity-50")}>
            {data
              ? data.rows.map((row) => (
                  <TableRow key={rowKey(row)}>
                    {columns.map((column) => (
                      <TableCell key={column.header} className={cn("h-16 px-5", column.className)}>
                        {column.cell(row)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              : [0.9, 0.6, 0.3].map((opacity) => (
                  <TableRow key={opacity} style={{ opacity }}>
                    {columns.map((column) => (
                      <TableCell key={column.header} className="h-16 px-5">
                        <Skeleton className="h-4 w-24 max-w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
          </TableBody>
        </Table>
        {data && <Pager pagination={pagination} total={data.total} />}
      </>
    );
  }

  return <div className="overflow-hidden rounded-xl border bg-card shadow-xs">{content()}</div>;
}

function Pager({ pagination, total }: { pagination: Pagination; total: number }) {
  const { page, pageSize, setPage } = pagination;
  const last = Math.max(0, Math.ceil(total / pageSize) - 1);
  // Deleting the last row of the last page leaves the URL past the end.
  useEffect(() => {
    if (page > last) setPage(last);
  });
  const first = page * pageSize;
  return (
    <div className="flex h-12 items-center gap-1 border-t px-5 text-muted-foreground text-sm tabular-nums">
      {last === 0 ? (
        `${total} total`
      ) : (
        <>
          <span className="mr-auto">
            {first + 1}–{Math.min(first + pageSize, total)} of {total}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Previous page"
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
            aria-label="Next page"
            disabled={page >= last}
            onClick={() => setPage(page + 1)}
          >
            <ChevronRight />
          </Button>
        </>
      )}
    </div>
  );
}
