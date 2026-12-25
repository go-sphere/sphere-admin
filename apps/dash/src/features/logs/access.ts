import type { LogEntry } from "./log-buffer";

/** An access log entry, which the logger middleware of sphere writes after each request. */
export interface AccessEntry {
  method: string;
  /** The matched pattern, so all requests of one endpoint share it. */
  route: string;
  status: number;
  latencyMs: number;
}

/** Reads the access log attributes of an entry, or returns null for any other entry. */
export function toAccess({ attrs }: LogEntry): AccessEntry | null {
  const { method, route, status, latency } = attrs;
  if (typeof method !== "string" || typeof route !== "string") return null;
  if (typeof status !== "number" || typeof latency !== "number") return null;
  // A Go duration, in nanoseconds.
  return { method, route, status, latencyMs: latency / 1e6 };
}

export function formatLatency(ms: number): string {
  if (ms >= 1000) return `${(ms / 1000).toFixed(1)} s`;
  return `${ms < 10 ? ms.toFixed(1) : Math.round(ms)} ms`;
}
