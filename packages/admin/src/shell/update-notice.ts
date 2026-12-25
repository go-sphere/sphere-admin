import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";
import { messages } from "../locale";

const CHECK_EVERY_MS = 5 * 60_000;

/** The scripts a page starts with. Their names contain a hash, so another build has other names. */
function entriesOf(page: Document): string[] {
  const scripts = page.querySelectorAll("script[type=module][src]");
  return Array.from(scripts, (script) => script.getAttribute("src") ?? "");
}

/** The scripts of the build on the server that this tab does not run, or "" when it is up to date. */
async function findUpdate(): Promise<string> {
  const response = await fetch(window.location.pathname, { cache: "no-store" });
  if (!response.ok) throw new Error(`The page answered ${response.status}`);
  const served = new DOMParser().parseFromString(await response.text(), "text/html");
  const running = entriesOf(document);
  return entriesOf(served)
    .filter((entry) => !running.includes(entry))
    .join();
}

/**
 * Offers to reload when a new build has been deployed, once for each. A dashboard stays open for days,
 * and an old page may not fit the API any more. It never reloads by itself, because of unsaved work.
 */
export function useUpdateNotice() {
  const { data: update } = useQuery({
    queryKey: ["sphere-update"],
    queryFn: findUpdate,
    staleTime: CHECK_EVERY_MS,
    refetchInterval: CHECK_EVERY_MS,
    retry: false,
  });
  useEffect(() => {
    if (!update) return;
    const t = messages();
    toast(t.updateTitle, {
      id: "sphere-update",
      description: t.updateHint,
      duration: Number.POSITIVE_INFINITY,
      position: "bottom-right",
      cancel: { label: t.later, onClick: () => {} },
      action: { label: t.reload, onClick: () => window.location.reload() },
    });
  }, [update]);
}
