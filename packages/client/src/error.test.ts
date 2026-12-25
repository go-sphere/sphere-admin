import { expect, it } from "vitest";
import { unwrap } from "./error";

it("returns the payload of the envelope", async () => {
  const call = Promise.resolve({ status: 200, data: { success: true, data: { n: 1 } } });
  await expect(unwrap(call)).resolves.toEqual({ n: 1 });
});

it.each(["<html></html>", ""])("rejects the body %j, which is not JSON", async (body) => {
  const call = Promise.resolve({ status: 200, data: body as { data?: unknown } });
  await expect(unwrap(call)).rejects.toMatchObject({ name: "ApiError", status: 200 });
});
