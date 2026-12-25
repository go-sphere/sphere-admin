import { errorMessage } from "@sphere/admin";
import { ApiError, readSSE, unwrap } from "@sphere/client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { api, sessionStore } from "../../api";
import { append, emptyBuffer, prepend } from "./log-buffer";

const HISTORY_PAGE = 200;
const MIN_RETRY_MS = 1000;
const MAX_RETRY_MS = 15_000;

export type TailStatus = "connecting" | "live" | "reconnecting" | "stopped";

/**
 * Follows the server's log at minLevel or above, across interruptions and server restarts. It starts
 * with the last backfill entries; the server allows up to 2000.
 */
export function useLogTail(minLevel: string, backfill = 200) {
  const [buffer, setBuffer] = useState(emptyBuffer);
  const [status, setStatus] = useState<TailStatus>("connecting");
  const [error, setError] = useState("");
  const [hasOlder, setHasOlder] = useState(true);

  // A session that the server ended stops the log. It starts again with the next login on this page.
  const loggedIn = useSyncExternalStore(sessionStore.subscribe, () => sessionStore.get() !== null);

  useEffect(() => {
    if (!loggedIn) return;
    const abort = new AbortController();
    const { signal } = abort;

    async function follow() {
      let cursor: { stream_id?: string; from_seq?: number } = {};
      let retry = MIN_RETRY_MS;
      while (!signal.aborted) {
        try {
          const query = { ...cursor, tail_limit: backfill, min_level: minLevel };
          for await (const frame of readSSE(api.logsTailList(query, { signal }))) {
            if (signal.aborted) return;
            cursor = {
              stream_id: frame.stream_id,
              from_seq: frame.last_seq ?? (frame.reset ? undefined : cursor.from_seq),
            };
            retry = MIN_RETRY_MS;
            setStatus("live");
            setBuffer((current) => append(current, frame));
          }
        } catch (cause) {
          if (signal.aborted) return;
          // Asking again does not help when the request itself is refused.
          if (cause instanceof ApiError && cause.status >= 400 && cause.status < 500) {
            setStatus("stopped");
            setError(errorMessage(cause));
            return;
          }
        }
        setStatus("reconnecting");
        await new Promise((resolve) => setTimeout(resolve, retry));
        retry = Math.min(retry * 2, MAX_RETRY_MS);
      }
    }

    setBuffer(emptyBuffer);
    setStatus("connecting");
    setError("");
    setHasOlder(true);
    void follow();
    return () => abort.abort();
  }, [minLevel, backfill, loggedIn]);

  async function loadOlder() {
    const page = await unwrap(
      api.logsHistoryList({
        before_seq: buffer.entries[0]?.seq,
        limit: HISTORY_PAGE,
        min_level: minLevel,
      }),
    );
    setBuffer((current) => prepend(current, page.entries ?? []));
    setHasOlder(page.more ?? false);
  }

  return { ...buffer, status, error, hasOlder, loadOlder };
}
