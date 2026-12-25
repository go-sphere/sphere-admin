import { expect, it } from "vitest";
import { append, emptyBuffer, MAX_ENTRIES, prepend } from "./log-buffer";

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => ({ seq: from + index }));
const seqs = (buffer: typeof emptyBuffer) => buffer.entries.map((entry) => entry.seq);

it("skips entries a reconnect sends again", () => {
  const buffer = append(append(emptyBuffer, { entries: range(1, 3) }), { entries: range(2, 5) });
  expect(seqs(buffer)).toEqual([1, 2, 3, 4, 5]);
});

it("starts over when the server restarted", () => {
  const buffer = append(append(emptyBuffer, { entries: range(1, 9) }), {
    entries: range(1, 2),
    reset: true,
  });
  expect(seqs(buffer)).toEqual([1, 2]);
});

it("drops the oldest entries beyond the limit but keeps history that was loaded", () => {
  let buffer = append(emptyBuffer, { entries: range(101, 100 + MAX_ENTRIES + 10) });
  expect(buffer.entries).toHaveLength(MAX_ENTRIES);
  expect(buffer.entries[0]?.seq).toBe(111);
  buffer = prepend(buffer, range(61, 110));
  buffer = append(buffer, { entries: [] });
  expect(buffer.entries[0]?.seq).toBe(61);
});

it("remembers that entries were lost", () => {
  const buffer = append(emptyBuffer, { entries: range(5, 6), dropped: 3 });
  expect(append(buffer, { entries: range(7, 8) }).gap).toBe(true);
});

it("reads the time and the attributes", () => {
  const [entry] = append(emptyBuffer, {
    entries: [{ seq: 1, time: { seconds: 1, nanos: 5e8 }, attrs: { module: "dash" } as never }],
  }).entries;
  expect(entry?.time.getTime()).toBe(1500);
  expect(entry?.attrs).toEqual({ module: "dash" });
});
