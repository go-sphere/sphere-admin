import { ApiError } from "@sphere/client";
import { Button } from "@sphere/ui/button";
import { Skeleton } from "@sphere/ui/skeleton";
import { cn } from "@sphere/ui/utils";
import type { UseQueryResult } from "@tanstack/react-query";
import { TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { Link, type LinkProps } from "react-router";
import { messages } from "../locale";
import { errorMessage } from "./error-message";
import { EmptyState, NotFound } from "./status";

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
    return <LoadFailed error={error} retry={() => query.refetch()} />;
  }
  return <PageSkeleton />;
}

/** Stands in for a page that could not be loaded. */
export function LoadFailed({ error, retry }: { error: Error; retry: () => void }) {
  const t = messages();
  return (
    <EmptyState icon={TriangleAlert} title={t.loadFailed} description={errorMessage(error)}>
      <Button variant="outline" onClick={retry}>
        {t.tryAgain}
      </Button>
    </EmptyState>
  );
}

export function PageSkeleton() {
  return (
    <div className="grid gap-6">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-56 rounded-xl" />
    </div>
  );
}

/** Labelled values of one record, one per line, for a Panel. The columns match those of FormSection. */
export function Facts({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="mt-2 divide-y border-t text-sm">
      {items.map(({ label, value }) => (
        <div
          key={label}
          className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-8 px-5 py-3.5 md:grid-cols-[16rem_minmax(0,1fr)]"
        >
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="break-words tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
