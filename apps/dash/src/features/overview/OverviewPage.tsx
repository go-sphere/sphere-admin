import {
  BarChart,
  EmptyState,
  Legend,
  localeTag,
  PageHeader,
  Panel,
  Segmented,
  type Series,
  StatStrip,
} from "@sphere/admin";
import { Badge } from "@sphere/ui/badge";
import { Skeleton } from "@sphere/ui/skeleton";
import { cn } from "@sphere/ui/utils";
import {
  Activity,
  CircleCheck,
  CircleX,
  Timer,
  TriangleAlert,
  Unplug,
  Waypoints,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { formatLatency } from "../logs/access";
import { MAX_ENTRIES } from "../logs/log-buffer";
import { logsPath } from "../logs/path";
import { TailBadge } from "../logs/TailBadge";
import { useLogTail } from "../logs/useLogTail";
import { summarize, type Traffic } from "./traffic";

const SECOND = 1000;
const MINUTE = 60 * SECOND;

const ranges = {
  "15m": { label: "15 min", size: 30 * SECOND, count: 30 },
  "1h": { label: "1 hour", size: MINUTE, count: 60 },
  "6h": { label: "6 hours", size: 5 * MINUTE, count: 72 },
};
type Range = keyof typeof ranges;
const rangeOptions = Object.entries(ranges).map(([value, { label }]) => ({
  value: value as Range,
  label,
}));

/** Problems at the bottom, where all bars share a baseline. */
const series: Series[] = [
  { label: "5xx", color: "bg-destructive" },
  { label: "4xx", color: "bg-warning" },
  { label: "OK", color: "bg-chart" },
];

const LIST_LENGTH = 8;
/** p95 above this is worth a look. Set it to what your service promises. */
const SLOW_MS = 1000;

const clock = new Intl.DateTimeFormat(localeTag(), { timeStyle: "short", hourCycle: "h23" });
const clockSeconds = new Intl.DateTimeFormat(localeTag(), {
  timeStyle: "medium",
  hourCycle: "h23",
});
const percent = new Intl.NumberFormat(localeTag(), { style: "percent", maximumFractionDigits: 1 });
const count = new Intl.NumberFormat(localeTag());
const amount = (n: number, noun: string) => `${count.format(n)} ${noun}${n === 1 ? "" : "s"}`;

/** The current time, updated every interval while it is running. */
function useNow(interval: number, running: boolean): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(timer);
  }, [interval, running]);
  return now;
}

/**
 * Answers "is the server fine right now?" from the access log it keeps in memory, so it covers this
 * process and at most its last 2000 entries. Use a metrics system for anything longer.
 */
export function OverviewPage() {
  const [range, setRange] = useState<Range>("1h");
  const { entries, status, error } = useLogTail("info", MAX_ENTRIES);
  // Without a connection the clock stands still, so an outage does not look like a quiet time.
  const now = useNow(5 * SECOND, status === "live");
  const { size, count: buckets } = ranges[range];
  const traffic = useMemo(
    // An entry can be newer than the last tick of the clock.
    () => {
      const latest = entries.at(-1)?.time.getTime() ?? 0;
      return summarize(entries, Math.max(now, latest), size, buckets);
    },
    [entries, now, size, buckets],
  );
  // Nothing is known before the first answer, so it must not look like an all-clear.
  const loading = entries.length === 0 && status !== "live";

  return (
    <>
      <PageHeader title="Overview" description="Traffic and health of this server process.">
        <TailBadge status={status} />
        <Segmented label="Period" options={rangeOptions} value={range} onChange={setRange} />
      </PageHeader>
      {status === "stopped" ? (
        <div className="rounded-xl border bg-card shadow-xs">
          <EmptyState icon={Unplug} title="The log cannot be read" description={error} />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
          <div className="lg:col-span-5">
            <Stats traffic={loading ? undefined : traffic} />
          </div>
          <Panel title="Requests" aside={<Legend series={series} />} className="lg:col-span-5">
            {loading ? (
              <Skeleton className="m-5 h-52" />
            ) : (
              <BarChart
                label={`Requests since ${clock.format(traffic.since)}`}
                series={series}
                bars={traffic.buckets.map((bucket) => ({
                  label: (size < MINUTE ? clockSeconds : clock).format(bucket.start),
                  values: [bucket.serverErrors, bucket.clientErrors, bucket.ok],
                  unknown: bucket.unknown,
                }))}
              />
            )}
          </Panel>
          <Routes traffic={traffic} loading={loading} />
          <Problems traffic={traffic} loading={loading} />
        </div>
      )}
    </>
  );
}

function Stats({ traffic }: { traffic: Traffic | undefined }) {
  const { requests = 0, serverErrors = 0, p50, p95, since = 0 } = traffic ?? {};
  const { errors = 0, warnings = 0 } = traffic ?? {};
  const value = (text: string) => (traffic ? text : undefined);
  return (
    <StatStrip
      stats={[
        {
          label: "Requests",
          icon: Activity,
          value: value(count.format(requests)),
          context: `since ${clock.format(since)}`,
        },
        {
          label: "Failed (5xx)",
          icon: CircleX,
          value: value(requests ? percent.format(serverErrors / requests) : "—"),
          context: `${count.format(serverErrors)} of ${count.format(requests)}`,
          tone: serverErrors > 0 ? "destructive" : undefined,
        },
        {
          label: "Latency p95",
          icon: Timer,
          value: value(p95 === undefined ? "—" : formatLatency(p95)),
          context: p50 === undefined ? undefined : `median ${formatLatency(p50)}`,
          tone: p95 !== undefined && p95 > SLOW_MS ? "warning" : undefined,
        },
        {
          label: "Logged problems",
          icon: TriangleAlert,
          value: value(count.format(errors + warnings)),
          context: `${amount(errors, "error")} · ${amount(warnings, "warning")}`,
          tone: errors > 0 ? "destructive" : warnings > 0 ? "warning" : undefined,
        },
      ]}
    />
  );
}

function Rows() {
  return (
    <div className="grid gap-3 p-5">
      {[1, 0.7, 0.4].map((opacity) => (
        <Skeleton key={opacity} className="h-8" style={{ opacity }} />
      ))}
    </div>
  );
}

function Routes({ traffic, loading }: { traffic: Traffic; loading: boolean }) {
  const { routes, requests } = traffic;
  return (
    <Panel
      title="Busiest routes"
      aside={routes.length > LIST_LENGTH && `${LIST_LENGTH} of ${routes.length}`}
      className="lg:col-span-3"
    >
      {loading ? (
        <Rows />
      ) : routes.length === 0 ? (
        <EmptyState icon={Waypoints} title="No requests in this period" />
      ) : (
        <div className="px-2 pt-1 pb-2">
          <div className="flex gap-3 px-3 pb-1 text-muted-foreground text-xs">
            <span className="mr-auto">Route</span>
            <span className="w-16 text-right">Requests</span>
            <span className="hidden w-16 text-right sm:inline">p95</span>
          </div>
          {routes.slice(0, LIST_LENGTH).map((route) => (
            <Link
              key={route.name}
              to={logsPath({ q: route.route })}
              className="relative flex h-11 items-center gap-3 rounded-md px-3 text-sm tabular-nums outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="w-12 shrink-0 font-medium text-muted-foreground text-xs">
                {route.method}
              </span>
              <span className="min-w-0 truncate" title={route.route}>
                {route.route}
              </span>
              <span className="mr-auto shrink-0">
                {route.serverErrors > 0 && (
                  <Badge variant="outline" className="border-destructive/40 text-destructive">
                    {route.serverErrors} failed
                  </Badge>
                )}
              </span>
              <span className="w-16 shrink-0 text-right">{count.format(route.requests)}</span>
              <span
                className={cn(
                  "hidden w-16 shrink-0 text-right text-muted-foreground sm:inline",
                  route.p95 > SLOW_MS && "font-medium text-warning",
                )}
              >
                {formatLatency(route.p95)}
              </span>
              <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-muted">
                <span
                  className="block h-full rounded-full bg-chart"
                  style={{ width: `${(route.requests / requests) * 100}%` }}
                />
              </span>
            </Link>
          ))}
        </div>
      )}
    </Panel>
  );
}

function Problems({ traffic, loading }: { traffic: Traffic; loading: boolean }) {
  const { problems, since } = traffic;
  return (
    <Panel
      title="Latest problems"
      aside={
        problems.length > 0 && (
          <Link
            to={logsPath({ level: "warn" })}
            className="font-medium text-primary hover:underline"
          >
            All in logs
          </Link>
        )
      }
      className="lg:col-span-2"
    >
      {loading ? (
        <Rows />
      ) : problems.length === 0 ? (
        <EmptyState
          icon={CircleCheck}
          title="No warnings or errors"
          description={`Since ${clock.format(since)}`}
        />
      ) : (
        <div className="px-2 pt-1 pb-2">
          {problems.slice(0, LIST_LENGTH).map(({ title, latest, count: times }) => (
            <Link
              key={latest.seq}
              to={logsPath({ level: "warn", q: title })}
              className="flex h-12 items-center gap-3 rounded-md px-3 text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
            >
              {latest.level === "error" ? (
                <CircleX className="size-4 shrink-0 text-destructive" aria-label="Error" />
              ) : (
                <TriangleAlert className="size-4 shrink-0 text-warning" aria-label="Warning" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate">{title}</span>
                {typeof latest.attrs.error === "string" && (
                  <span className="block truncate text-muted-foreground text-xs">
                    {latest.attrs.error}
                  </span>
                )}
              </span>
              {times > 1 && (
                <Badge variant="secondary" className="tabular-nums">
                  {count.format(times)}×
                </Badge>
              )}
              <span className="shrink-0 text-muted-foreground text-xs tabular-nums">
                {clock.format(latest.time)}
              </span>
            </Link>
          ))}
        </div>
      )}
    </Panel>
  );
}
