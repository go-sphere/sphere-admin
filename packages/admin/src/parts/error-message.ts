import { ApiError } from "@sphere/client";
import { messages } from "../locale";

/** What to tell the user about error, in the language of the app unless the server has said it. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.problem) {
    const t = messages();
    return {
      unreachable: t.unreachable,
      "timed-out": t.timedOut,
      "not-json": t.notJson,
      unexplained: t.requestFailed(error.status),
    }[error.problem];
  }
  return error instanceof Error ? error.message : String(error);
}
