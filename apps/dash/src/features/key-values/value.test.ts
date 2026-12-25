import { expect, it } from "vitest";
import { decodeValue, encodeValue, viewValue } from "./value";

it.each(["", "plain", '{"名称":"值"}'])("round-trips %j", (text) => {
  expect(decodeValue(encodeValue(text))).toBe(text);
});

it("reads a missing value as empty and refuses binary data", () => {
  expect(decodeValue(undefined)).toBe("");
  expect(decodeValue(btoa("\xff\xfe") as never)).toBeNull();
});

it.each([
  ['{"a":[1]}', "JSON", '{\n  "a": [\n    1\n  ]\n}'],
  ['{"id":12345678901234567890}', "JSON", '{\n  "id": 12345678901234567890\n}'],
  ["{not json", "Text", "{not json"],
  ["200", "Text", "200"],
])("shows %j as %s", (value, kind, text) => {
  expect(viewValue(encodeValue(value))).toEqual({ kind, size: value.length, text });
});

it("has no text for binary data", () => {
  expect(viewValue(btoa("\xff\xfe") as never)).toEqual({ kind: "Binary", size: 2, text: null });
});
