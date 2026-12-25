import { ApiError, type SessionStore } from "@sphere/client";
import { MutationCache, QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { userOf } from "./auth";

const MAX_RETRIES = 2;

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * The app's QueryClient. A failed mutation shows a toast, so pages do not handle its error. Only an
 * outage is retried, not a refused request. Cached data is dropped when the user changes.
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
    mutationCache: new MutationCache({ onError: (error) => toast.error(errorMessage(error)) }),
  });
  let userId = userOf(store.get())?.id;
  store.subscribe(() => {
    const next = userOf(store.get())?.id;
    if (next === userId) return;
    userId = next;
    client.clear();
  });
  return client;
}
