import { PageHeader, Segmented } from "@sphere/admin";
import { Button } from "@sphere/ui/button";
import { Input } from "@sphere/ui/input";
import { cn } from "@sphere/ui/utils";
import { useMutation } from "@tanstack/react-query";
import { ArrowDown, History, Search } from "lucide-react";
import { Fragment, useLayoutEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { formatLatency, toAccess } from "./access";
import { matches, text } from "./filter";
import type { LogEntry } from "./log-buffer";
import { TailBadge } from "./TailBadge";
import { useLogTail } from "./useLogTail";

const levels = [
  { value: "debug", label: "All" },
  { value: "info", label: "Info" },
  { value: "warn", label: "Warn" },
  { value: "error", label: "Error" },
];

/** On the navy panel, which is the same in both themes. */
const levelColor: Record<string, string> = {
  debug: "text-sidebar-muted",
  info: "text-sky-300",
  warn: "text-amber-300",
  error: "text-red-300",
};

const rowColor: Record<string, string> = {
  warn: "border-amber-300 bg-amber-300/10",
  error: "border-red-400 bg-red-400/15",
};

const clock = new Intl.DateTimeFormat(undefined, {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  fractionalSecondDigits: 3,
  hourCycle: "h23",
});

const count = new Intl.NumberFormat();

/** The filters live in the URL, so other pages can link to a filtered log. */
function useFilters() {
  const [params, setParams] = useSearchParams();
  const level = params.get("level") ?? "";
  return {
    query: params.get("q") ?? "",
    minLevel: levels.some(({ value }) => value === level) ? level : "debug",
    setFilter: (name: "q" | "level", value: string) =>
      setParams(
        (current) => {
          if (value) current.set(name, value);
          else current.delete(name);
          return current;
        },
        { replace: true },
      ),
  };
}

export function LogsPage() {
  const { query, minLevel, setFilter } = useFilters();
  const { entries, gap, status, error, hasOlder, loadOlder } = useLogTail(minLevel);
  const older = useMutation({ mutationFn: loadOlder });
  const box = useRef<HTMLDivElement>(null);
  /** Whether the view follows new entries. Scrolling up stops it, scrolling to the end resumes it. */
  const [following, setFollowing] = useState(true);
  const visible = entries.filter((entry) => matches(entry, query));

  function updateFollowing() {
    if (!box.current) return;
    const { scrollTop, scrollHeight, clientHeight } = box.current;
    setFollowing(scrollHeight - scrollTop - clientHeight < 24);
  }

  // Entries and the query are dependencies because they move the end.
  useLayoutEffect(() => {
    if (following) box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [entries, query, following]);

  return (
    <div className="flex h-full flex-col">
      <PageHeader title="Logs" description="What the server still holds in memory, then live.">
        <TailBadge status={status} />
      </PageHeader>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative min-w-60 flex-1 sm:max-w-md">
          <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Filter loaded entries"
            placeholder="Filter, such as status=500 or a request ID"
            className="bg-card pl-9"
            value={query}
            onChange={(event) => setFilter("q", event.target.value)}
          />
        </div>
        <Segmented
          label="Minimum level"
          options={levels}
          value={minLevel}
          onChange={(level) => setFilter("level", level)}
        />
        <span className="ml-auto hidden text-muted-foreground text-xs tabular-nums sm:inline">
          {query && `${count.format(visible.length)} of `}
          {count.format(entries.length)} loaded
        </span>
        <Button
          variant="outline"
          disabled={!hasOlder || older.isPending || entries.length === 0}
          onClick={() => {
            setFollowing(false);
            older.mutate();
          }}
        >
          <History />
          Load older
        </Button>
      </div>
      {error && <p className="mb-2 text-destructive text-sm">{error}</p>}
      {gap && (
        <p className="mb-2 text-muted-foreground text-sm">Some entries were lost along the way.</p>
      )}
      <div className="relative min-h-60 flex-1 overflow-hidden rounded-xl bg-sidebar">
        <div
          ref={box}
          className="h-full overflow-auto py-3 font-mono text-sidebar-foreground text-xs leading-relaxed"
          onScroll={updateFollowing}
        >
          {visible.length === 0 && (
            <p className="px-4 text-sidebar-muted">
              {entries.length === 0 ? "No entries yet." : "No loaded entry matches."}
            </p>
          )}
          {visible.map((entry) => (
            <Line
              key={entry.seq}
              entry={entry}
              // Opening one at the end pushes the end away, so new ones do not scroll it out of sight.
              onToggle={updateFollowing}
            />
          ))}
        </div>
        {!following && (
          <Button
            size="sm"
            className="absolute right-4 bottom-4 shadow-lg"
            onClick={() => setFollowing(true)}
          >
            <ArrowDown />
            Latest
          </Button>
        )}
      </div>
    </div>
  );
}

function statusColor(status: number): string {
  if (status >= 500) return "text-red-300";
  if (status >= 400) return "text-amber-300";
  return "text-emerald-300";
}

/** One entry on one line. It opens to the whole message and one attribute per line. */
function Line({ entry, onToggle }: { entry: LogEntry; onToggle: () => void }) {
  const attrs = Object.entries(entry.attrs);
  const access = toAccess(entry);
  return (
    <details
      className={cn("group border-transparent border-l-2", rowColor[entry.level])}
      onToggle={onToggle}
    >
      <summary className="flex cursor-pointer list-none gap-3 px-4 py-1 outline-none hover:bg-sidebar-accent/50 focus-visible:bg-sidebar-accent [&::-webkit-details-marker]:hidden">
        <span className="shrink-0 text-sidebar-muted">{clock.format(entry.time)}</span>
        <span className={cn("w-10 shrink-0 font-medium", levelColor[entry.level])}>
          {entry.level.toUpperCase()}
        </span>
        {access && (
          <>
            <span className={cn("shrink-0 font-medium", statusColor(access.status))}>
              {access.status}
            </span>
            <span className="hidden w-14 shrink-0 text-sidebar-muted sm:inline">
              {access.method}
            </span>
          </>
        )}
        <span className="min-w-0 flex-1 truncate group-open:whitespace-pre-wrap group-open:break-all">
          {entry.name && <span className="text-sidebar-muted">[{entry.name}] </span>}
          {entry.message}
          {/* A request says the rest in its own columns, except why it failed. */}
          <span className="text-sidebar-muted group-open:hidden">
            {attrs
              .filter(([key]) => !access || key === "error")
              .map(([key, value]) => `  ${key}=${text(value)}`)}
          </span>
        </span>
        {access && (
          <span className="hidden shrink-0 text-sidebar-muted sm:inline">
            {formatLatency(access.latencyMs)}
          </span>
        )}
      </summary>
      {attrs.length > 0 && (
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 px-4 pt-1 pb-3 sm:pl-44">
          {attrs.map(([key, value]) => (
            <Fragment key={key}>
              <dt className="text-sidebar-muted">{key}</dt>
              <dd className="whitespace-pre-wrap break-all">{text(value)}</dd>
            </Fragment>
          ))}
        </dl>
      )}
    </details>
  );
}
