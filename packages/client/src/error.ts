import { AxiosError, isAxiosError, isCancel } from "axios";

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
  // A proxy may answer with an HTML page.
  const { code, message, error } = (typeof body === "object" ? (body ?? {}) : {}) as ErrorBody;
  return new ApiError(status, code ?? 0, message || error || `Request failed (${status})`);
}

/** Turns what axios or fetch throws into an ApiError. A cancellation passes through unchanged. */
export function toApiError(cause: unknown): unknown {
  if (isAxiosError(cause) && !isCancel(cause)) {
    if (cause.response) return errorFromBody(cause.response.status, cause.response.data);
    if (cause.code === AxiosError.ETIMEDOUT) {
      return new ApiError(0, 0, "The server took too long to answer");
    }
    // What the fetch of createAuth threw, such as the ApiError of a refresh.
    if (cause.cause) return toApiError(cause.cause);
  }
  // fetch rejects with a TypeError when the server cannot be reached.
  if (cause instanceof TypeError) return new ApiError(0, 0, "Cannot reach the server");
  return cause;
}

/**
 * Awaits a call of the generated client and returns the payload inside sphere's
 * httpz.DataResponse envelope. Throws ApiError on failure.
 */
export async function unwrap<T>(call: Promise<{ status: number; data: { data?: T } }>): Promise<T> {
  const { status, data: envelope } = await call;
  // axios hands over a body that is not JSON as text.
  if (!envelope || typeof envelope !== "object") {
    throw new ApiError(status, 0, "The server did not answer with JSON");
  }
  return envelope.data as T;
}
