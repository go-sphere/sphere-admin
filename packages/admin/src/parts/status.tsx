import { Button } from "@sphere/ui/button";
import { Compass, Lock, type LucideIcon, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { useRouteError } from "react-router";
import { messages } from "../locale";
import { errorMessage } from "./error-message";

/** Says why there is nothing to see here, and offers what to do about it as children. */
export function EmptyState(props: {
  icon: LucideIcon;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  const { icon: Icon, title, description, children } = props;
  return (
    <div className="flex min-h-80 flex-col items-center justify-center p-6 text-center">
      <span className="mb-4 flex size-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
        <Icon className="size-5" />
      </span>
      <h2 className="font-medium">{title}</h2>
      {description && <p className="mt-1 max-w-sm text-muted-foreground text-sm">{description}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

export function Forbidden() {
  const t = messages();
  return <EmptyState icon={Lock} title={t.noAccess} description={t.noAccessHint} />;
}

export function NotFound() {
  const t = messages();
  return <EmptyState icon={Compass} title={t.notFound} description={t.notFoundHint} />;
}

/** For a route's errorElement. A new deployment also ends up here: the old page's chunks are gone. */
export function RouteError() {
  const t = messages();
  const error = useRouteError();
  return (
    <EmptyState
      icon={TriangleAlert}
      title={t.crashed}
      description={error instanceof Error ? errorMessage(error) : t.crashedHint}
    >
      <Button onClick={() => window.location.reload()}>{t.reload}</Button>
    </EmptyState>
  );
}
