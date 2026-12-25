import { Skeleton } from "@sphere/ui/skeleton";
import { cn } from "@sphere/ui/utils";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** A card with a small heading, for one chart or one list. */
export function Panel(props: {
  title: string;
  /** At the right of the heading: a legend, a count or a link. */
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("rounded-xl border bg-card shadow-xs", props.className)}>
      <header className="flex min-h-12 flex-wrap items-center gap-x-4 gap-y-1 px-5 pt-2">
        <h2 className="mr-auto font-medium text-sm">{props.title}</h2>
        <div className="flex items-center gap-4 text-muted-foreground text-xs">{props.aside}</div>
      </header>
      {props.children}
    </section>
  );
}

export interface Stat {
  label: string;
  icon: LucideIcon;
  /** Undefined while it loads. */
  value: string | undefined;
  /** One short fact that puts the value in context, such as "3 of 240". */
  context?: string;
  /** Colors the value when it needs attention. */
  tone?: "warning" | "destructive";
}

/** The headline numbers of a page, in one card. */
export function StatStrip({ stats }: { stats: Stat[] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border shadow-xs lg:grid-cols-4">
      {stats.map(({ label, icon: Icon, value, context, tone }) => (
        <div key={label} className="bg-card p-5">
          <dt className="flex items-center gap-2 text-muted-foreground text-sm">
            <Icon className="size-4" />
            {label}
          </dt>
          <dd className="mt-3">
            {value === undefined ? (
              <Skeleton className="h-9 w-24" />
            ) : (
              <span
                className={cn(
                  "font-semibold text-3xl tabular-nums tracking-tight",
                  tone === "warning" && "text-warning",
                  tone === "destructive" && "text-destructive",
                )}
              >
                {value}
              </span>
            )}
            <span className="mt-1 block min-h-4 text-muted-foreground text-xs tabular-nums">
              {value !== undefined && context}
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
