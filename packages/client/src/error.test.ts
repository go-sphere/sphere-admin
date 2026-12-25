import { expect, it } from "vitest";
import { errorFromBody, toApiError, unwrap } from "./error";

it("returns the payload of the envelope", async () => {
  const call = Promise.resolve({ status: 200, data: { success: true, data: { n: 1 } } });
  await expect(unwrap(call)).resolves.toEqual({ n: 1 });
});

it("rejects a body that is not JSON, which the generated client leaves out", async () => {
  const call = Promise.resolve({ status: 200, data: null });
  await expect(unwrap(call)).rejects.toMatchObject({ status: 200, problem: "not-json" });
});

it("says what went wrong only when the server did not", () => {
  expect(errorFromBody(400, { code: 7, message: "The name is taken" })).toMatchObject({
    code: 7,
    message: "The name is taken",
    problem: undefined,
  });
  expect(errorFromBody(502, "<html></html>")).toMatchObject({
    status: 502,
    problem: "unexplained",
  });
  expect(toApiError(new TypeError("Failed to fetch"))).toMatchObject({ problem: "unreachable" });
});
