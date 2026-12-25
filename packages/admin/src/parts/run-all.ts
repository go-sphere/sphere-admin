import { messages } from "../locale";
import { errorMessage } from "./error-message";

/** How many calls run at the same time, so that a long selection does not flood the server. */
const AT_ONCE = 4;

/**
 * Calls run for every item, for APIs that take one at a time. A failure does not hold up the others; at
 * the end it throws one error that says how many failed and why. Reload the list in either case:
 * `await runAll(rows, remove).finally(reload)`.
 */
export async function runAll<T>(
  items: readonly T[],
  run: (item: T, index: number) => Promise<unknown>,
): Promise<void> {
  const reasons: string[] = [];
  const queue = items.entries();
  async function work() {
    for (const [index, item] of queue) {
      try {
        await run(item, index);
      } catch (error) {
        reasons.push(errorMessage(error));
      }
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  if (reasons.length === 0) return;
  const why = [...new Set(reasons)].slice(0, 3).join("; ");
  throw new Error(
    items.length === 1 ? why : messages().someFailed(reasons.length, items.length, why),
  );
}
