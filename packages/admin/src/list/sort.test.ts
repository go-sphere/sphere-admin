import { expect, test } from "vitest";
import { nextSort, parseSort } from "./sort";

test("a heading goes from ascending to descending to unsorted", () => {
  let value = "";
  const seen: string[] = [];
  for (let click = 0; click < 3; click++) {
    value = nextSort(parseSort(value), "price");
    seen.push(parseSort(value).orderBy);
  }
  expect(seen).toEqual(["price", "price desc", ""]);
});

test("another heading starts ascending", () => {
  expect(nextSort(parseSort("-price"), "name")).toBe("name");
});
