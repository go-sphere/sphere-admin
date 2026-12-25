import { ApiError } from "@sphere/client";
import { Button } from "@sphere/ui/button";
import { Skeleton } from "@sphere/ui/skeleton";
import { cn } from "@sphere/ui/utils";
import type { UseQueryResult } from "@tanstack/react-query";
import { ArrowLeft, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { Link, type LinkProps, useLocation } from "react-router";
import { errorMessage } from "./query";
import { EmptyState, NotFound } from "./status";

/**
 * The address of a list with the page number the user came from. The list and the pages below it hand
 * it on as `state={{ list }}` of their links; without that it is the list's first page.
 */
export function useListPath(path: string): string {
  const { pathname, search, state } = useLocation();
  if (pathname === path) return path + search;
  return typeof state?.list === "string" ? state.list : path;
}

/** Leads from a page to the list above it. */
export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="mb-3 inline-flex items-center gap-1.5 rounded-sm text-muted-foreground text-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
    >
      <ArrowLeft className="size-4" />
      {children}
    </Link>
  );
}

/** The name of a table row, which opens its page. */
export function RowLink({ className, ...props }: LinkProps) {
  return (
    <Link
      className={cn(
        "rounded-sm font-medium outline-none hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
      {...props}
    />
  );
}

/** Shows one record once it is loaded, and until then its loading, error or not-found state. */
export function QueryView<T>(props: {
  query: UseQueryResult<T>;
  /** Waits for the server even if the record is cached. For forms, which would save old values. */
  fresh?: boolean;
  children: (data: T) => ReactNode;
}) {
  const { query, fresh, children } = props;
  const { data, error } = query;
  if (error instanceof ApiError && error.status === 404) return <NotFound />;
  if (data !== undefined && (!fresh || query.isFetchedAfterMount)) return children(data);
  if (error && !query.isFetching) {
    return (
      <EmptyState
        icon={TriangleAlert}
        title="This could not be loaded"
        description={errorMessage(error)}
      >
        <Button variant="outline" onClick={() => query.refetch()}>
          Try again
        </Button>
      </EmptyState>
    );
  }
  return (
    <div className="grid gap-6">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-56 rounded-xl" />
    </div>
  );
}

/** Labelled values of one record, for a Panel. */
export function Facts({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-8 gap-y-5 px-5 pt-3 pb-5 lg:grid-cols-4">
      {items.map(({ label, value }) => (
        <div key={label} className="min-w-0">
          <dt className="text-muted-foreground text-xs">{label}</dt>
          <dd className="mt-1 break-words text-sm tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
