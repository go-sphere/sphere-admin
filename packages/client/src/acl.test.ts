import { expect, it } from "vitest";
import { isAllowed } from "./acl";

const grants = { all: ["admin"], admin: ["admin"], viewer: [] };

it.each([
  [["all"], true],
  [["viewer", "admin"], true],
  [["viewer"], false],
  [[], false],
  [["unknown"], false],
  [["constructor"], false],
])("roles %j: %s", (roles, want) => {
  expect(isAllowed(grants, roles, "admin")).toBe(want);
});
