import { expect, test } from "vitest";
import { matches } from "./filter";

const entry = {
  seq: 1,
  time: new Date(0),
  level: "error",
  name: "http",
  message: "/api/Admin/list",
  attrs: { status: 500, error: "database is down" },
};

test.each([
  ["", true],
  ["admin", true],
  ["status=500", true],
  ["DOWN http", true],
  ["admin status=200", false],
])("%j matches: %s", (query, expected) => {
  expect(matches(entry, query)).toBe(expected);
});
