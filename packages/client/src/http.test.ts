import { describe, expect, it, vi } from "vitest";
import { createAuth } from "./auth";
import { ApiError } from "./error";
import { createHttp, type HttpInterceptor } from "./http";
import { createSessionStore } from "./session";
import { readSSE } from "./sse";

type Send = (url: string, init: RequestInit) => Response | Promise<Response>;

/** A client whose requests end in send. */
function connect(send: Send, options: Parameters<typeof createHttp>[0] = {}) {
  const fetch = vi.fn(async (url: unknown, init?: RequestInit) => send(String(url), init ?? {}));
  return { fetch, http: createHttp({ fetch: fetch as typeof globalThis.fetch, ...options }) };
}

const ok = () => Response.json({ success: true, data: { n: 1 } });
const refuse = (status: number, body: unknown) => () => Response.json(body, { status });

/** A server that never answers, but notices when the client gives up. */
const hang: Send = (_url, { signal }) =>
  new Promise((_resolve, reject) => {
    signal?.addEventListener("abort", () => reject(signal.reason));
  });

it("passes on the response, whose body is still to be read", async () => {
  const { http, fetch } = connect(ok);
  const response = await http("/x", { method: "POST", body: "{}" });
  await expect(response.json()).resolves.toEqual({ success: true, data: { n: 1 } });
  expect(fetch.mock.calls[0]).toMatchObject(["/x", { method: "POST", body: "{}" }]);
});

describe("errors", () => {
  it("rejects with the ApiError that the server describes", async () => {
    const { http } = connect(refuse(400, { success: false, code: 1001, message: "not yourself" }));
    await expect(http("/x")).rejects.toMatchObject({
      name: "ApiError",
      status: 400,
      code: 1001,
      message: "not yourself",
    });
  });

  it("does not show a proxy's HTML error page", async () => {
    const { http } = connect(() => new Response("<html></html>", { status: 502 }));
    await expect(http("/x")).rejects.toMatchObject({
      status: 502,
      message: "Request failed (502)",
    });
  });

  it.each(["Failed to fetch", "Load failed", "NetworkError when attempting to fetch resource."])(
    "reports an unreachable server with status 0: %s",
    async (message) => {
      const { http } = connect(() => Promise.reject(new TypeError(message)));
      await expect(http("/x")).rejects.toMatchObject({
        name: "ApiError",
        status: 0,
        message: "Cannot reach the server",
      });
    },
  );

  const tooLong = { name: "ApiError", status: 0, problem: "timed-out" };

  it("gives up after the timeout, or that of the call", async () => {
    await expect(connect(hang, { timeout: 10 }).http("/x")).rejects.toMatchObject(tooLong);
    const { http, fetch } = connect(hang, { timeout: 60_000 });
    await expect(http("/x", { timeout: 10 })).rejects.toMatchObject(tooLong);
    expect(fetch.mock.calls[0]?.[1]).not.toHaveProperty("timeout");
  });

  it("gives up on an answer that stops halfway", async () => {
    const { http } = connect(
      (_url, { signal }) =>
        new Response(
          new ReadableStream({
            start(controller) {
              controller.enqueue(new TextEncoder().encode('{"data":'));
              signal?.addEventListener("abort", () => controller.error(signal.reason));
            },
          }),
        ),
      { timeout: 10 },
    );
    await expect(http("/x")).rejects.toMatchObject(tooLong);
  });

  it("keeps the ApiError of a refresh that failed", async () => {
    const limited = new ApiError(429, 7, "Too many attempts");
    const { http } = connect(() => Promise.reject(limited));
    await expect(http("/x")).rejects.toBe(limited);
  });
});

describe("interceptors", () => {
  it("run in order on the way out and in reverse on the way back", async () => {
    const calls: string[] = [];
    const record = (name: string): HttpInterceptor => ({
      onRequest: async () => void calls.push(`request ${name}`),
      onResponse: () => void calls.push(`response ${name}`),
      onError: () => void calls.push(`error ${name}`),
    });
    let answer = ok;
    const { http } = connect(() => answer(), { interceptors: [record("a"), record("b")] });
    await http("/x");
    expect(calls.splice(0)).toEqual(["request a", "request b", "response b", "response a"]);
    answer = refuse(500, {});
    await expect(http("/x")).rejects.toMatchObject({ status: 500 });
    expect(calls).toEqual(["request a", "request b", "error b", "error a"]);
  });

  it("change what is sent", async () => {
    const { http, fetch } = connect(ok, {
      interceptors: [{ onRequest: ({ headers }) => void headers.set("X-Tenant", "7") }],
    });
    await http("/x", { headers: { "Content-Type": "application/json" } });
    const headers = new Headers(fetch.mock.calls[0]?.[1]?.headers);
    expect([...headers]).toEqual([
      ["content-type", "application/json"],
      ["x-tenant", "7"],
    ]);
  });

  it("can read a copy of the response", async () => {
    const seen: unknown[] = [];
    const { http } = connect(ok, {
      interceptors: [
        {
          onResponse: async (response, { url }) => {
            seen.push(url, await response.clone().json());
          },
        },
      ],
    });
    const body = await (await http("/x")).json();
    expect(seen).toEqual(["/x", body]);
  });

  it("see an ApiError with its request, and can replace it", async () => {
    const seen: unknown[] = [];
    const { http } = connect(refuse(403, { code: 9 }), {
      interceptors: [
        { onError: (error, request) => void seen.push(error, request?.url) },
        {
          onError: (error) => {
            if (error instanceof ApiError && error.code === 9) throw new Error("Plan expired");
          },
        },
      ],
    });
    await expect(http("/x")).rejects.toThrow("Plan expired");
    expect(seen).toEqual([new Error("Plan expired"), "/x"]);
  });

  it("turn a response into a failure by throwing", async () => {
    const onError = vi.fn();
    const { http } = connect(ok, {
      interceptors: [
        {
          onResponse: () => {
            throw new ApiError(200, 5, "Not really");
          },
          onError,
        },
      ],
    });
    await expect(http("/x")).rejects.toMatchObject({ code: 5 });
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("do not hear of a call that was cancelled", async () => {
    const onError = vi.fn();
    const { http } = connect(hang, { interceptors: [{ onError }] });
    const abort = new AbortController();
    const call = http("/x", { signal: abort.signal });
    setTimeout(() => abort.abort(), 5);
    await expect(call).rejects.toMatchObject({ name: "AbortError" });
    expect(onError).not.toHaveBeenCalled();
  });

  it("see a call once when the token is refreshed on the way", async () => {
    const items = new Map([
      [
        "s",
        JSON.stringify({
          accessToken: "a1",
          refreshToken: "r1",
          permissions: [],
          expiresAt: Date.now() + 1e7,
        }),
      ],
    ]);
    const storage = {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
      removeItem: (key: string) => void items.delete(key),
    } as unknown as Storage;
    const bodies: unknown[] = [];
    const auth = createAuth({
      store: createSessionStore("s", storage),
      refresh: async () => ({
        accessToken: "a2",
        refreshToken: "r2",
        permissions: [],
        expiresAt: Date.now() + 1e7,
      }),
      fetch: async (_url, init) => {
        bodies.push(init?.body);
        const token = new Headers(init?.headers).get("Authorization");
        return token === "Bearer a2" ? ok() : Response.json({}, { status: 401 });
      },
      locks: undefined,
    });
    const onRequest = vi.fn();
    const onError = vi.fn();
    const http = createHttp({ fetch: auth.fetch, interceptors: [{ onRequest, onError }] });
    await expect(http("/x", { method: "POST", body: '{"a":1}' })).resolves.toMatchObject({
      status: 200,
    });
    expect(bodies).toEqual(['{"a":1}', '{"a":1}']);
    expect(onRequest).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();
  });
});

describe("streams", () => {
  const encoder = new TextEncoder();
  /** An event stream that says something at once, and then what later enqueues. */
  const stream = (later: (controller: ReadableStreamDefaultController) => void): Send => {
    return (_url, { signal }) => {
      const body = new ReadableStream({
        start(controller) {
          controller.enqueue(encoder.encode('data: {"n":1}\n\n'));
          signal?.addEventListener("abort", () => controller.error(signal.reason));
          later(controller);
        },
      });
      return new Response(body, { headers: { "Content-Type": "text/event-stream" } });
    };
  };
  /** As the generated client types it. */
  type Call = Promise<Response & { data: unknown }>;

  it("arrive message by message and are not cut off by the timeout", async () => {
    const send = stream((controller) => {
      setTimeout(() => {
        controller.enqueue(encoder.encode("event: done\ndata: {}\n\n"));
        controller.close();
      }, 40);
    });
    const { http } = connect(send, { timeout: 10 });
    const messages: unknown[] = [];
    for await (const message of readSSE(http("/x") as Call)) messages.push(message);
    expect(messages).toEqual([{ n: 1 }]);
  });

  it("end when the caller cancels them", async () => {
    const { http } = connect(
      stream(() => {}),
      { timeout: 10 },
    );
    const abort = new AbortController();
    const messages = readSSE(http("/x", { signal: abort.signal }) as Call);
    await expect(messages.next()).resolves.toMatchObject({ value: { n: 1 } });
    abort.abort();
    await expect(messages.next()).rejects.toMatchObject({ name: "AbortError" });
  });

  it("report the JSON error of one that never started", async () => {
    const { http } = connect(refuse(400, { success: false, message: "bad level" }));
    await expect(readSSE(http("/x") as Call).next()).rejects.toMatchObject({
      status: 400,
      message: "bad level",
    });
  });
});
