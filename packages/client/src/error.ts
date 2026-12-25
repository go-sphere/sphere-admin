/** A failed API call. */
export class ApiError extends Error {
  /** The HTTP status, or 0 when no response arrived. */
  readonly status: number;
  /** The application error code from the proto error enum, or 0 when the error is unclassified. */
  readonly code: number;

  constructor(status: number, code: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

/** sphere's httpz.ErrorResponse. */
interface ErrorBody {
  code?: number;
  message?: string;
  error?: string;
}

export function errorFromBody(status: number, body: unknown): ApiError {
  const { code, message, error } = (body ?? {}) as ErrorBody;
  return new ApiError(status, code ?? 0, message || error || `Request failed (${status})`);
}

/** Turns what the generated client or fetch throws into an ApiError. Aborts pass through unchanged. */
export function toApiError(cause: unknown): unknown {
  if (cause instanceof ApiError) return cause;
  if (cause instanceof DOMException && cause.name === "AbortError") return cause;
  // The generated client throws its Response, with "error" holding the parsed body, or the parse
  // failure when a proxy answered with something else than JSON.
  if (cause instanceof Response) {
    const { error } = cause as Response & { error?: unknown };
    return errorFromBody(cause.status, error instanceof Error ? null : error);
  }
  // fetch rejects with a TypeError when the server cannot be reached.
  if (cause instanceof TypeError) return new ApiError(0, 0, "Cannot reach the server");
  return cause;
}

/**
 * Awaits a call of the generated client and returns the payload inside sphere's
 * httpz.DataResponse envelope. Throws ApiError on failure.
 */
export async function unwrap<T>(
  call: Promise<Response & { data: { data?: T } | null }>,
): Promise<T> {
  let response: Awaited<typeof call>;
  try {
    response = await call;
  } catch (cause) {
    throw toApiError(cause);
  }
  if (!response.data) throw new ApiError(response.status, 0, "The server did not answer with JSON");
  return response.data.data as T;
}
