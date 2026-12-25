import { errorFromBody } from "./error";

/** The connection ended without a "done" or "error" event, so the stream may be reopened. */
export class StreamInterruptedError extends Error {
  constructor() {
    super("The stream was interrupted");
    this.name = "StreamInterruptedError";
  }
}

async function* readLines(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) yield line.endsWith("\r") ? line.slice(0, -1) : line;
    }
  } finally {
    // Reached early when the consumer stops iterating: close the connection.
    await reader.cancel().catch(() => {});
  }
}

/**
 * Yields the messages of a call to a sphere httpz.WithSSE endpoint and returns on its "done" event:
 * `readSSE(api.xxx(query, { signal }))`. Throws ApiError on a failed response or an "error" event, and
 * StreamInterruptedError when the connection ends before either.
 *
 * The timeout of the call ends when the server starts to answer. sphere does that with the first message,
 * so pass `timeout: 0` for a stream that may be silent at first.
 */
export async function* readSSE<T>(call: Promise<Response & { data: T }>): AsyncGenerator<T> {
  const { status, body } = await call;
  if (!body) throw new StreamInterruptedError();
  let event = "";
  let data: string[] = [];
  for await (const line of readLines(body)) {
    if (line === "") {
      if (event === "done") return;
      if (event === "error") throw errorFromBody(status, JSON.parse(data.join("\n")));
      if (data.length > 0) yield JSON.parse(data.join("\n"));
      event = "";
      data = [];
      continue;
    }
    const colon = line.indexOf(":");
    const field = colon < 0 ? line : line.slice(0, colon);
    const value = colon < 0 ? "" : line.slice(colon + 1).replace(/^ /, "");
    // A comment, which sphere sends as a heartbeat, has an empty field name.
    if (field === "event") event = value;
    else if (field === "data") data.push(value);
  }
  throw new StreamInterruptedError();
}
