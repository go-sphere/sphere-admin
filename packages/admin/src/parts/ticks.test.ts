import { expect, test } from "vitest";
import { niceTicks } from "./ticks";

test.each([
  [0, [0, 1]],
  [1, [0, 1]],
  [3, [0, 1, 2, 3]],
  [17, [0, 5, 10, 15, 20]],
  [2103, [0, 1000, 2000, 3000]],
])("covers %d with round values", (max, ticks) => {
  expect(niceTicks(max)).toEqual(ticks);
});
