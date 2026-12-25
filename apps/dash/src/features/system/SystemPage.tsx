import { ConfirmButton, PageHeader, Panel } from "@sphere/admin";
import { unwrap } from "@sphere/client";
import { DatabaseZap } from "lucide-react";
import { toast } from "sonner";
import { api } from "../../api";

export function SystemPage() {
  async function resetCache() {
    await unwrap(api.cacheResetCreate());
    toast.success("Cache cleared");
  }

  return (
    <>
      <PageHeader title="System" description="Maintenance of the running server." />
      {/* One line per task: what it does at the left, its button at the right. */}
      <Panel title="Maintenance">
        <div className="mt-2 flex flex-wrap items-center gap-4 border-t p-5">
          <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
            <DatabaseZap className="size-5" />
          </span>
          <div className="min-w-60 flex-1 text-sm">
            <h3 className="font-medium">Cache</h3>
            <p className="mt-0.5 text-muted-foreground">
              Clearing removes every entry. Requests are slower until it fills again.
            </p>
          </div>
          <ConfirmButton
            variant="outline"
            title="Clear the cache?"
            description="Pending upload links are stored there too and stop working."
            onConfirm={resetCache}
          >
            Clear cache
          </ConfirmButton>
        </div>
      </Panel>
    </>
  );
}
