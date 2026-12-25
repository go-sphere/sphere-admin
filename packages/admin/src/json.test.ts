import { expect, it } from "vitest";
import { formatJson, jsonProblem } from "./json";

it.each([
  { a: [1, -2.5e10, true, null], "b c": { d: "{x: [1, 2]}" } },
  { empty: [{}, []], text: 'quote " and \\ and \n' },
  "text",
  12,
  [],
])("indents %j like JSON.stringify", (value) => {
  expect(formatJson(JSON.stringify(value))).toBe(JSON.stringify(value, null, 2));
  expect(formatJson(JSON.stringify(value, null, "\t"))).toBe(JSON.stringify(value, null, 2));
});

it("keeps numbers and escapes as they are written", () => {
  const text = '{"id":12345678901234567890,"rate":1.0,"path":"a\\/b"}';
  expect(formatJson(text)?.replace(/\s/g, "")).toBe(text);
});

it("leaves other text alone and says what is wrong with it", () => {
  expect(formatJson('{"a":1,}')).toBeNull();
  expect(jsonProblem('{"a":1,}')).toContain("position 7");
  expect(jsonProblem("{}")).toBeUndefined();
});
