import { expect, it } from "vitest";
import type { LogEntry } from "../logs/log-buffer";
import { percentile, summarize } from "./traffic";

const MINUTE = 60_000;
let seq = 0;

function request(time: number, route: string, status: number, ms: number): LogEntry {
  const attrs = { method: "GET", route, status, latency: ms * 1e6 };
  const level = status >= 500 ? "error" : "info";
  return { seq: ++seq, time: new Date(time), level, name: "", message: route, attrs };
}

function log(time: number, level: string): LogEntry {
  return { seq: ++seq, time: new Date(time), level, name: "", message: level, attrs: {} };
}

// The current minute is the 10th, so five buckets cover the minutes 6 to 10.
const now = 10.5 * MINUTE;
const entries = [
  request(7.2 * MINUTE, "/a", 200, 10),
  request(8.1 * MINUTE, "/a", 404, 20),
  log(8.2 * MINUTE, "warn"),
  request(8.3 * MINUTE, "/b", 500, 900),
  request(10.1 * MINUTE, "/a", 200, 30),
  request(10.2 * MINUTE, "/api/logs/tail", 200, 60_000),
];

it("counts requests by outcome and leaves out the log stream", () => {
  const { requests, serverErrors, p50, p95, buckets } = summarize(entries, now, MINUTE, 5);
  expect({ requests, serverErrors, p50, p95 }).toEqual({
    requests: 4,
    serverErrors: 1,
    p50: 20,
    p95: 900,
  });
  expect(buckets.map((b) => [b.ok, b.clientErrors, b.serverErrors])).toEqual([
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 1],
    [0, 0, 0],
    [1, 0, 0],
  ]);
});

it("ranks routes and lists problems from the newest", () => {
  const { routes, problems } = summarize(entries, now, MINUTE, 5);
  expect(routes.map((r) => [r.name, r.requests, r.serverErrors, r.p95])).toEqual([
    ["GET /a", 3, 0, 30],
    ["GET /b", 1, 1, 900],
  ]);
  expect(problems.map((problem) => problem.title)).toEqual(["/b", "warn"]);
});

it("lists a repeated problem once, at its latest time", () => {
  const { errors, warnings, problems } = summarize(
    [
      request(8 * MINUTE, "/b", 500, 1),
      log(9 * MINUTE, "warn"),
      request(10 * MINUTE, "/b", 500, 1),
    ],
    now,
    MINUTE,
    5,
  );
  expect({ errors, warnings }).toEqual({ errors: 2, warnings: 1 });
  expect(problems.map((p) => [p.title, p.count, p.latest.time.getTime() / MINUTE])).toEqual([
    ["/b", 2, 10],
    ["warn", 1, 9],
  ]);
});

it("does not take the time before the oldest entry for a quiet one", () => {
  const { since, buckets } = summarize(entries, now, MINUTE, 5);
  expect(since).toBe(7.2 * MINUTE);
  expect(buckets.map((bucket) => bucket.unknown)).toEqual([true, false, false, false, false]);
});

it("ignores what happened before the period", () => {
  const { requests, since } = summarize(entries, now, MINUTE, 1);
  expect({ requests, since }).toEqual({ requests: 1, since: 10 * MINUTE });
});

it("has no percentile without values", () => {
  expect(percentile([], 0.95)).toBeUndefined();
});
