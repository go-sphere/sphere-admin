import { expect, test } from "vitest";
import { formatBytes, formatRelative } from "./format";

test.each([
  [0, "just now"],
  [-59, "just now"],
  [-60, "1 min. ago"],
  [-7199, "1 hr. ago"],
  [2 * 86400, "in 2 days"],
  [-40 * 86400, "last mo."],
])("describes a distance of %d seconds", (distance, text) => {
  expect(formatRelative(1_000_000_000 + distance, 1_000_000_000)).toBe(text);
});

test.each([
  [0, "0 B"],
  [1023, "1023 B"],
  [1536, "1.5 KB"],
  [5 * 1024 ** 2, "5.0 MB"],
  [20 * 1024 ** 2, "20 MB"],
])("writes %d bytes as %s", (bytes, text) => {
  expect(formatBytes(bytes)).toBe(text);
});
