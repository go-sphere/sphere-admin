import { expect, it } from "vitest";
import { parsePage } from "./pagination";

it.each([
  [null, 0],
  ["1", 0],
  ["3", 2],
  ["0", 0],
  ["-2", 0],
  ["1.5", 0],
  ["abc", 0],
])("page=%s in the URL is page %i in the API", (value, want) => {
  expect(parsePage(value)).toBe(want);
});
