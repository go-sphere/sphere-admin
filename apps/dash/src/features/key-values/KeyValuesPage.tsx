import {
  type Column,
  DataTable,
  EmptyState,
  PageHeader,
  RowActions,
  RowLink,
  TimeAgo,
  usePagedList,
} from "@sphere/admin";
import { unwrap } from "@sphere/client";
import { Badge } from "@sphere/ui/badge";
import { Button } from "@sphere/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { Database, Pencil, Plus, Trash2 } from "lucide-react";
import { Link } from "react-router";
import { api, type EntpbKeyValueStore } from "../../api";
import { decodeValue, formatSize, viewValue } from "./value";

export function KeyValuesPage() {
  const queryClient = useQueryClient();
  const list = usePagedList(["key-values"], async (params) => {
    const { key_value_stores, total_size } = await unwrap(api.keyValueStoreListList(params));
    return { rows: key_value_stores, total: total_size };
  });

  async function remove(id: number) {
    await unwrap(api.keyValueStoreDeleteDelete(id));
    await queryClient.invalidateQueries({ queryKey: ["key-values"] });
  }

  const columns: Column<EntpbKeyValueStore>[] = [
    {
      header: "Key",
      cell: (entry) => (
        <RowLink to={`/key-values/${entry.id}`} className="font-mono text-[0.8125rem]">
          {entry.key}
        </RowLink>
      ),
    },
    {
      header: "Value",
      className: "max-w-96 truncate text-muted-foreground",
      cell: (entry) => (
        <code className="text-[0.8125rem]">{decodeValue(entry.value) ?? "(binary)"}</code>
      ),
    },
    {
      header: "Type",
      cell: (entry) => <Badge variant="secondary">{viewValue(entry.value).kind}</Badge>,
    },
    {
      header: "Size",
      className: "text-right text-muted-foreground tabular-nums",
      cell: (entry) => formatSize(viewValue(entry.value).size),
    },
    {
      header: "Updated",
      className: "text-right text-muted-foreground tabular-nums",
      cell: (entry) => <TimeAgo seconds={entry.updated_at} />,
    },
    {
      header: "Actions",
      className: "text-right text-muted-foreground",
      cell: (entry) => (
        <RowActions
          label={entry.key ?? ""}
          actions={[
            // Editing binary data as text would destroy it.
            decodeValue(entry.value) !== null && {
              label: "Edit",
              icon: Pencil,
              to: `/key-values/${entry.id}/edit`,
            },
            {
              label: "Delete",
              icon: Trash2,
              destructive: true,
              confirm: {
                title: `Delete ${entry.key}?`,
                description: "The value cannot be restored.",
              },
              run: () => remove(entry.id ?? 0),
            },
          ]}
        />
      ),
    },
  ];

  const create = (
    <Button asChild>
      <Link to="/key-values/new">
        <Plus />
        New entry
      </Link>
    </Button>
  );

  return (
    <>
      <PageHeader title="Key values" description="Settings the application reads by key.">
        {list.query.data?.total !== 0 && create}
      </PageHeader>
      <DataTable
        {...list}
        columns={columns}
        rowKey={(entry) => entry.id ?? 0}
        empty={
          <EmptyState
            icon={Database}
            title="No entries yet"
            description="Add the first setting your application reads from here."
          >
            {create}
          </EmptyState>
        }
      />
    </>
  );
}
