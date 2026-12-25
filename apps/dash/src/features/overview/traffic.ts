import { type AccessEntry, toAccess } from "../logs/access";
import type { LogEntry } from "../logs/log-buffer";

export interface Bucket {
  start: number;
  ok: number;
  clientErrors: number;
  serverErrors: number;
  /** It ended before the oldest entry the server still has. */
  unknown: boolean;
}

export interface RouteStats {
  name: string;
  method: string;
  route: string;
  requests: number;
  serverErrors: number;
  p95: number;
}

/** Entries that say the same, such as every failure of one endpoint for one reason. */
export interface Problem {
  /** The route of a request, the message of anything else. */
  title: string;
  latest: LogEntry;
  count: number;
}

export interface Traffic {
  requests: number;
  serverErrors: number;
  p50: number | undefined;
  p95: number | undefined;
  buckets: Bucket[];
  /** The busiest first. */
  routes: RouteStats[];
  /** Logged errors, whether they belong to a request or not. */
  errors: number;
  warnings: number;
  /** Those errors and warnings, the latest first. */
  problems: Problem[];
  /** When the known part of the period starts, in milliseconds. */
  since: number;
}

/** The dashboard's own log streams, which would count as the slowest requests. */
const isLogRequest = ({ route }: AccessEntry) => route.startsWith("/api/logs/");

/** The smallest value that at least the given share of values does not exceed. */
export function percentile(values: number[], share: number): number | undefined {
  const sorted = values.toSorted((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(sorted.length * share) - 1)];
}

/** Sums up the entries of the last `count` buckets of `size` milliseconds, the current one included. */
export function summarize(entries: LogEntry[], now: number, size: number, count: number): Traffic {
  const start = (Math.floor(now / size) + 1 - count) * size;
  const since = Math.max(start, entries[0]?.time.getTime() ?? now);
  const buckets: Bucket[] = Array.from({ length: count }, (_, index) => ({
    start: start + index * size,
    ok: 0,
    clientErrors: 0,
    serverErrors: 0,
    unknown: start + (index + 1) * size <= since,
  }));
  const latencies: number[] = [];
  const routes = new Map<string, { access: AccessEntry; latencies: number[]; failed: number }>();
  const problems = new Map<string, Problem>();
  const logged = { error: 0, warn: 0 };

  for (const entry of entries) {
    const bucket = buckets[Math.floor((entry.time.getTime() - start) / size)];
    if (!bucket) continue;
    const access = toAccess(entry);
    if (entry.level === "warn" || entry.level === "error") {
      logged[entry.level]++;
      const title = access?.route ?? entry.message;
      const key = JSON.stringify([entry.level, title, entry.attrs.error]);
      const count = (problems.get(key)?.count ?? 0) + 1;
      // Deleting first moves it to the end, where the latest are.
      problems.delete(key);
      problems.set(key, { title, latest: entry, count });
    }
    if (!access || isLogRequest(access)) continue;

    const failed = access.status >= 500;
    if (failed) bucket.serverErrors++;
    else if (access.status >= 400) bucket.clientErrors++;
    else bucket.ok++;
    latencies.push(access.latencyMs);

    const name = `${access.method} ${access.route}`;
    const route = routes.get(name) ?? { access, latencies: [], failed: 0 };
    route.latencies.push(access.latencyMs);
    if (failed) route.failed++;
    routes.set(name, route);
  }

  return {
    requests: latencies.length,
    serverErrors: buckets.reduce((sum, bucket) => sum + bucket.serverErrors, 0),
    p50: percentile(latencies, 0.5),
    p95: percentile(latencies, 0.95),
    buckets,
    routes: [...routes]
      .map(([name, { access, latencies, failed }]) => ({
        name,
        method: access.method,
        route: access.route,
        requests: latencies.length,
        serverErrors: failed,
        p95: percentile(latencies, 0.95) ?? 0,
      }))
      .sort((a, b) => b.requests - a.requests),
    errors: logged.error,
    warnings: logged.warn,
    problems: [...problems.values()].reverse(),
    since,
  };
}
