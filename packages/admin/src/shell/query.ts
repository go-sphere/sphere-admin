import { ApiError, type SessionStore } from "@sphere/client";
import { MutationCache, QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { errorMessage } from "../parts/error-message";
import { PERMISSIONS_KEY, userOf } from "./auth";

const MAX_RETRIES = 2;

/**
 * The app's QueryClient. A failed mutation shows a toast, so pages do not handle its error. Only an
 * outage is retried, not a refused request. Cached data is dropped when the user changes, and read again
 * after a new login of the same user, since calls failed in between.
 */
export function createQueryClient(store: SessionStore): QueryClient {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failures, error) =>
          failures < MAX_RETRIES &&
          error instanceof ApiError &&
          (error.status === 0 || error.status >= 500),
      },
    },
    mutationCache: new MutationCache({
      onError: (error) => {
        // The end of the session shows by itself: a dialog or the login page asks for a new one.
        if (store.ended() && error instanceof ApiError && error.status === 401) return;
        toast.error(errorMessage(error));
      },
    }),
  });
  let userId = userOf(store.get())?.id;
  let wasEnded = false;
  store.subscribe(() => {
    const ended = store.ended();
    const next = userOf(store.get() ?? ended)?.id;
    if (next !== userId) client.clear();
    else if (!ended) client.invalidateQueries({ queryKey: wasEnded ? [] : [PERMISSIONS_KEY] });
    userId = next;
    wasEnded = ended !== null;
  });
  return client;
}
