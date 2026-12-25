/**
 * What went wrong when the server did not say it. The message is English then, and the user interface
 * can say it in its own language.
 */
export type ApiProblem = "unreachable" | "timed-out" | "not-json" | "unexplained";

/** A failed API call. */
export class ApiError extends Error {
  /** The HTTP status, or 0 when no response arrived. */
  readonly status: number;
  /** The application error code from the proto error enum, or 0 when the error is unclassified. */
  readonly code: number;
  /** Missing when the message comes from the server. */
  readonly problem?: ApiProblem;

  constructor(status: number, code: number, message: string, problem?: ApiProblem) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.problem = problem;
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
  const reason = message || error;
  if (reason) return new ApiError(status, code ?? 0, reason);
  return new ApiError(status, code ?? 0, `Request failed (${status})`, "unexplained");
}

/** Turns what fetch throws into an ApiError. A cancellation passes through unchanged. */
export function toApiError(cause: unknown): unknown {
  // fetch rejects with a TypeError when the server cannot be reached.
  if (cause instanceof TypeError) {
    return new ApiError(0, 0, "Cannot reach the server", "unreachable");
  }
  return cause;
}

/**
 * Awaits a call of the generated client and returns the payload inside sphere's
 * httpz.DataResponse envelope. Throws ApiError on failure.
 */
export async function unwrap<T>(
  call: Promise<{ status: number; data: { data?: T } | null }>,
): Promise<T> {
  const { status, data: envelope } = await call;
  // The generated client leaves out a body that is not JSON.
  if (!envelope || typeof envelope !== "object") {
    throw new ApiError(status, 0, "The server did not answer with JSON", "not-json");
  }
  return envelope.data as T;
}
