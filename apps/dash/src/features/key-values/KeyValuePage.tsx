import {
  BackLink,
  ConfirmButton,
  Facts,
  formatTime,
  PageHeader,
  Panel,
  QueryView,
  useListPath,
} from "@sphere/admin";
import { unwrap } from "@sphere/client";
import { Badge } from "@sphere/ui/badge";
import { Button } from "@sphere/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { Copy, Pencil, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { api, type EntpbKeyValueStore } from "../../api";
import { useKeyValue } from "./useKeyValue";
import { decodeValue, formatSize, viewValue } from "./value";

export function KeyValuePage() {
  const id = Number(useParams().id);
  const list = useListPath("/key-values");
  const query = useKeyValue(id);
  return (
    <>
      <BackLink to={list}>Key values</BackLink>
      <QueryView query={query}>{(entry) => <Entry id={id} entry={entry} list={list} />}</QueryView>
    </>
  );
}

function Entry({ id, entry, list }: { id: number; entry: EntpbKeyValueStore; list: string }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { kind, size, text } = viewValue(entry.value);

  async function remove() {
    await unwrap(api.keyValueStoreDeleteDelete(id));
    // Drops the cached lists, which still contain it, but not this page's query, which would reload.
    queryClient.removeQueries({ queryKey: ["key-values"], type: "inactive" });
    await navigate(list, { replace: true });
  }

  async function copy() {
    await navigator.clipboard.writeText(decodeValue(entry.value) ?? "");
    toast.success("Value copied");
  }

  return (
    <>
      <PageHeader title={entry.key ?? ""}>
        <ConfirmButton
          variant="outline"
          title={`Delete ${entry.key}?`}
          description="The value cannot be restored."
          onConfirm={remove}
        >
          <Trash2 />
          Delete
        </ConfirmButton>
        {/* Editing binary data as text would destroy it. */}
        {text !== null && (
          <Button asChild>
            <Link to={`/key-values/${id}/edit`} state={{ list }}>
              <Pencil />
              Edit
            </Link>
          </Button>
        )}
      </PageHeader>
      <div className="grid grid-cols-1 gap-4">
        <Panel title="Entry">
          <Facts
            items={[
              { label: "Type", value: <Badge variant="secondary">{kind}</Badge> },
              { label: "Size", value: formatSize(size) },
              { label: "Created", value: formatTime(entry.created_at) },
              { label: "Updated", value: formatTime(entry.updated_at) },
            ]}
          />
        </Panel>
        <Panel
          title="Value"
          aside={
            // Browsers offer the clipboard over HTTPS and on localhost only.
            text !== null &&
            navigator.clipboard && (
              <Button variant="ghost" size="sm" onClick={copy}>
                <Copy />
                Copy
              </Button>
            )
          }
        >
          <div className="mt-2 rounded-b-xl border-t bg-muted/60 p-5">
            {text === null ? (
              <p className="text-muted-foreground text-sm">Binary data cannot be shown as text.</p>
            ) : (
              <pre className="whitespace-pre-wrap break-all font-mono text-[0.8125rem] leading-relaxed">
                {text || <span className="text-muted-foreground">(empty)</span>}
              </pre>
            )}
          </div>
        </Panel>
      </div>
    </>
  );
}
