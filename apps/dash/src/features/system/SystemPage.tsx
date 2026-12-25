import { ConfirmButton, PageHeader } from "@sphere/admin";
import { unwrap } from "@sphere/client";
import { Card, CardDescription, CardTitle } from "@sphere/ui/card";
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
      <Card className="max-w-3xl flex-row flex-wrap items-center gap-4 px-6 shadow-xs">
        <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
          <DatabaseZap className="size-5" />
        </span>
        <div className="min-w-60 flex-1">
          <CardTitle>
            <h2>Cache</h2>
          </CardTitle>
          <CardDescription className="mt-1">
            Clearing removes every entry. Requests are slower until it fills again.
          </CardDescription>
        </div>
        <ConfirmButton
          variant="outline"
          title="Clear the cache?"
          description="Pending upload links are stored there too and stop working."
          onConfirm={resetCache}
        >
          Clear cache
        </ConfirmButton>
      </Card>
    </>
  );
}
