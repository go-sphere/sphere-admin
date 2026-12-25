import { expect, it } from "vitest";
import { unwrap } from "./error";

it("returns the payload of the envelope", async () => {
  await expect(
    unwrap(
      Promise.resolve(Object.assign(new Response(), { data: { success: true, data: { n: 1 } } })),
    ),
  ).resolves.toEqual({ n: 1 });
});

it("turns the response the generated client throws into an ApiError", async () => {
  const response = Object.assign(new Response(null, { status: 400 }), {
    error: { success: false, code: 1001, message: "cannot delete yourself" },
  });
  await expect(unwrap(Promise.reject(response))).rejects.toMatchObject({
    name: "ApiError",
    status: 400,
    code: 1001,
    message: "cannot delete yourself",
  });
});

it("does not show the parse failure of a proxy's HTML error page", async () => {
  const response = Object.assign(new Response(null, { status: 502 }), {
    error: new SyntaxError("Unexpected token '<'"),
  });
  await expect(unwrap(Promise.reject(response))).rejects.toMatchObject({
    status: 502,
    message: "Request failed (502)",
  });
});

it("reports an unreachable server with status 0", async () => {
  await expect(unwrap(Promise.reject(new TypeError("Failed to fetch")))).rejects.toMatchObject({
    status: 0,
  });
});

it("passes an abort through", async () => {
  const abort = new DOMException("stop", "AbortError");
  await expect(unwrap(Promise.reject(abort))).rejects.toBe(abort);
});
