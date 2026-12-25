import { expect, it } from "vitest";
import { runAll } from "./run-all";

it("runs every item, a few at a time, although some fail", async () => {
  const done: number[] = [];
  let running = 0;
  let most = 0;
  const result = runAll([1, 2, 3, 4, 5, 6, 7, 8, 9], async (item) => {
    most = Math.max(most, ++running);
    await new Promise((resolve) => setTimeout(resolve, 1));
    running--;
    if (item % 4 === 0) throw new Error("It is in use");
    done.push(item);
  });
  await expect(result).rejects.toThrow(/^2 of 9 failed: It is in use$/);
  expect(done.sort()).toEqual([1, 2, 3, 5, 6, 7, 9]);
  expect(most).toBe(4);
});

it("says only why when there was one item", async () => {
  await expect(runAll(["a"], () => Promise.reject(new Error("No")))).rejects.toThrow(/^No$/);
});

it("has nothing to do without items", async () => {
  await expect(runAll([], () => Promise.reject(new Error("No")))).resolves.toBeUndefined();
});
