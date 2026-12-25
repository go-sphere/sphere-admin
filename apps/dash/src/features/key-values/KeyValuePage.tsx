import {
  BackLink,
  CodeBlock,
  ConfirmButton,
  Facts,
  formatTime,
  listPath,
  PageHeader,
  Panel,
  QueryView,
} from "@sphere/admin";
import { unwrap } from "@sphere/client";
import { Badge } from "@sphere/ui/badge";
import { Button } from "@sphere/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import { api, type EntpbKeyValueStore } from "../../api";
import { useKeyValue } from "./useKeyValue";
import { decodeValue, formatSize, viewValue } from "./value";

export function KeyValuePage() {
  const id = Number(useParams().id);
  const query = useKeyValue(id);
  return (
    <>
      <BackLink to="/key-values">Key values</BackLink>
      <QueryView query={query}>{(entry) => <Entry id={id} entry={entry} />}</QueryView>
    </>
  );
}

function Entry({ id, entry }: { id: number; entry: EntpbKeyValueStore }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { kind, size, text } = viewValue(entry.value);

  async function remove() {
    await unwrap(api.keyValueStoreDeleteDelete(id));
    // Drops the cached lists, which still contain it, but not this page's query, which would reload.
    queryClient.removeQueries({ queryKey: ["key-values"], type: "inactive" });
    await navigate(listPath("/key-values"), { replace: true });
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
            <Link to={`/key-values/${id}/edit`}>
              <Pencil />
              Edit
            </Link>
          </Button>
        )}
      </PageHeader>
      <div className="grid grid-cols-1 gap-4">
        <Panel title="Value">
          {text === null ? (
            <p className="px-5 pt-1 pb-5 text-muted-foreground text-sm">
              Binary data cannot be shown as text.
            </p>
          ) : (
            <CodeBlock text={text} copy={decodeValue(entry.value) ?? ""} />
          )}
        </Panel>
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
      </div>
    </>
  );
}
