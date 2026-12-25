import { expect, it } from "vitest";
import { readSSE, StreamInterruptedError } from "./sse";

function respond(...chunks: (string | Uint8Array)[]) {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(typeof chunk === "string" ? encoder.encode(chunk) : chunk);
      }
      controller.close();
    },
  });
  return new Response(body, { headers: { "Content-Type": "text/event-stream" } });
}

async function collect(response: Response) {
  const messages: unknown[] = [];
  let error: unknown;
  try {
    for await (const message of readSSE(Promise.resolve(response))) messages.push(message);
  } catch (cause) {
    error = cause;
  }
  return { messages, error };
}

it("yields messages until done and skips heartbeats", async () => {
  const response = respond(
    'data: {"n":1}\n\n',
    ": ping\n\n",
    'data: {"n":2}\n\n',
    "event: done\ndata: {}\n\n",
  );
  expect(await collect(response)).toEqual({ messages: [{ n: 1 }, { n: 2 }], error: undefined });
});

it("joins frames split anywhere, inside a character and a CRLF included", async () => {
  const bytes = new TextEncoder().encode(
    'data: {"s":"日志"}\r\n\r\nevent: done\r\ndata: {}\r\n\r\n',
  );
  const chunks = Array.from(bytes, (byte) => Uint8Array.of(byte));
  expect(await collect(respond(...chunks))).toEqual({
    messages: [{ s: "日志" }],
    error: undefined,
  });
});

it("throws the envelope of an error event", async () => {
  const body = '{"success":false,"code":7,"message":"boom"}';
  const { messages, error } = await collect(
    respond('data: {"n":1}\n\n', `event: error\ndata: ${body}\n\n`),
  );
  expect(messages).toEqual([{ n: 1 }]);
  expect(error).toMatchObject({ name: "ApiError", code: 7, message: "boom" });
});

it("reports a stream without a terminator as interrupted", async () => {
  const { messages, error } = await collect(respond('data: {"n":1}\n\n'));
  expect(messages).toEqual([{ n: 1 }]);
  expect(error).toBeInstanceOf(StreamInterruptedError);
});

it("throws the JSON error of a stream that never started", async () => {
  const response = Response.json(
    { success: false, code: 0, message: "bad level" },
    { status: 400 },
  );
  // This is how the generated client reports it.
  await expect(readSSE(Promise.reject(response)).next()).rejects.toMatchObject({
    status: 400,
    message: "bad level",
  });
});
