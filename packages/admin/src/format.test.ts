import { expect, test } from "vitest";
import { formatRelative } from "./format";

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
