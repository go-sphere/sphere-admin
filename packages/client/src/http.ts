import { ApiError, errorFromBody, toApiError } from "./error";

declare global {
  interface RequestInit {
    /** For a call that goes through createHttp: gives up after this many milliseconds, 0 for never. */
    timeout?: number;
  }
}

/** A call on its way out. The body is what fetch sends, such as JSON as text. */
export interface HttpRequest extends RequestInit {
  url: string;
  headers: Headers;
}

/** What every call passes through on its way out and back. Each part may be async, and may throw. */
export interface HttpInterceptor {
  /** Before a call is sent. It may change the request: `request.headers.set("X-Tenant", tenant)`. */
  onRequest?: (request: HttpRequest) => void | Promise<void>;
  /** After the server has accepted a call. To read the body, read that of `response.clone()`. */
  onResponse?: (response: Response, request: HttpRequest) => void | Promise<void>;
  /**
   * After a call has failed, usually with an ApiError, but not when it was cancelled. The caller gets the
   * error too, or instead of it what this throws.
   */
  onError?: (error: unknown, request: HttpRequest) => void | Promise<void>;
}

export interface HttpOptions {
  /** Sends the requests. Pass the fetch of createAuth for calls that need the session. */
  fetch?: typeof fetch;
  /** Milliseconds for the whole answer, or for the start of an event stream. A call can set its own. */
  timeout?: number;
  /** The first one sees a request first, and its response last. */
  interceptors?: readonly HttpInterceptor[];
}

/**
 * A fetch for the generated client of a sphere API. It rejects with ApiError, also when the server
 * answers with an error status. An interceptor sees a call once, even when createAuth refreshes the token
 * and sends it again. It takes a URL with options, not a Request, which could not be sent twice.
 */
export function createHttp(options: HttpOptions = {}): typeof fetch {
  const { fetch: send = (url, init) => fetch(url, init), interceptors = [] } = options;
  const inward = [...interceptors].reverse();

  async function exchange(request: HttpRequest): Promise<Response> {
    const { url, timeout = options.timeout ?? 0, signal, ...init } = request;
    const limit = new AbortController();
    const timer =
      timeout > 0 &&
      setTimeout(() => {
        limit.abort(new ApiError(0, 0, "The server took too long to answer", "timed-out"));
      }, timeout);
    try {
      const response = await send(url, {
        ...init,
        signal: signal ? AbortSignal.any([signal, limit.signal]) : limit.signal,
      });
      if (!response.ok) {
        throw errorFromBody(response.status, await response.json().catch(() => null));
      }
      const stream = response.headers.get("Content-Type")?.startsWith("text/event-stream");
      // Waits for the rest of the body, so that the timeout covers it.
      if (!stream) await response.clone().arrayBuffer();
      return response;
    } catch (cause) {
      throw toApiError(cause);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  return async (input, init) => {
    const request = { ...init, url: String(input), headers: new Headers(init?.headers) };
    try {
      for (const { onRequest } of interceptors) await onRequest?.(request);
      const response = await exchange(request);
      for (const { onResponse } of inward) await onResponse?.(response, request);
      return response;
    } catch (cause) {
      if (init?.signal?.aborted) throw cause;
      let error = cause;
      for (const { onError } of inward) {
        try {
          await onError?.(error, request);
        } catch (replacement) {
          error = replacement;
        }
      }
      throw error;
    }
  };
}
