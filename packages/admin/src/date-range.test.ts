import { expect, test } from "vitest";
import { fromDay, parseDateRange, toDay } from "./date-range";

test("covers whole local days", () => {
  const { from = 0, to = 0 } = parseDateRange("2026-01-30~2026-01-31");
  expect(new Date(from * 1000)).toEqual(new Date(2026, 0, 30, 0, 0, 0));
  expect(new Date(to * 1000)).toEqual(new Date(2026, 0, 31, 23, 59, 59));
});

test("leaves a missing or broken end open", () => {
  expect(parseDateRange("")).toEqual({ from: undefined, to: undefined });
  expect(parseDateRange("yesterday~2026-01-01").from).toBeUndefined();
});

test("a day survives the way there and back", () => {
  expect(toDay(fromDay("2026-03-09") ?? new Date(0))).toBe("2026-03-09");
});
