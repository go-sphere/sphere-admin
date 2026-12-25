import axios, {
  type AxiosInstance,
  type AxiosResponse,
  type CreateAxiosDefaults,
  type InternalAxiosRequestConfig,
  isAxiosError,
  isCancel,
} from "axios";
import { toApiError } from "./error";

/** What every call passes through on its way out and back. Each part may be async, and may throw. */
export interface HttpInterceptor {
  /** Before a call is sent, such as to add a header: `request.headers.set("X-Tenant", tenant)`. */
  onRequest?: (request: InternalAxiosRequestConfig) => void | Promise<void>;
  /** After the server has accepted a call. */
  onResponse?: (response: AxiosResponse) => void | Promise<void>;
  /**
   * After a call has failed, usually with an ApiError, but not when it was cancelled. The caller gets the
   * error too, or instead of it what this throws. The request is missing if an onRequest failed.
   */
  onError?: (error: unknown, request?: InternalAxiosRequestConfig) => void | Promise<void>;
}

export interface HttpOptions extends Pick<CreateAxiosDefaults, "baseURL" | "timeout" | "headers"> {
  /** Sends the requests. Pass the fetch of createAuth for calls that need the session. */
  fetch?: typeof fetch;
  /** The first one sees a request first, and its response last. */
  interceptors?: readonly HttpInterceptor[];
}

/**
 * An axios instance for a sphere API, whose calls reject with ApiError. An interceptor sees a call once,
 * even when createAuth refreshes the token and sends it again.
 */
export function createHttp(options: HttpOptions = {}): AxiosInstance {
  const { fetch: send, interceptors = [], baseURL = "/", ...defaults } = options;
  const http = axios.create({
    ...defaults,
    baseURL,
    adapter: "fetch",
    // Without a Request class axios passes the URL and the options, which createAuth can send twice.
    env: { ...(send && { fetch: send }), Request: null as never },
    // The server reads a list from a repeated name: ids=1&ids=2, not ids[]=1.
    paramsSerializer: { indexes: null },
  });
  const inward = [...interceptors].reverse();

  async function fail(cause: unknown, request?: InternalAxiosRequestConfig): Promise<never> {
    if (isCancel(cause)) throw cause;
    if (isAxiosError(cause) && cause.response) await readStream(cause.response);
    let error = toApiError(cause);
    for (const { onError } of inward) {
      try {
        await onError?.(error, request);
      } catch (replacement) {
        error = replacement;
      }
    }
    throw error;
  }

  http.interceptors.request.use(async (request) => {
    for (const { onRequest } of interceptors) await onRequest?.(request);
    return request;
  });
  http.interceptors.response.use(
    async (response) => {
      try {
        for (const { onResponse } of inward) await onResponse?.(response);
      } catch (cause) {
        return fail(cause, response.config);
      }
      return response;
    },
    (cause) => fail(cause, cause?.config),
  );
  return http;
}

/** A call that asked for a stream gets one for an error as well, though the error is JSON. */
async function readStream(response: AxiosResponse) {
  if (!(response.data instanceof ReadableStream)) return;
  response.data = await new Response(response.data).json().catch(() => null);
}
