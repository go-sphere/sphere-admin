import {
  type Column,
  DataTable,
  EmptyState,
  formatTime,
  PageHeader,
  RowLink,
  usePagedList,
} from "@sphere/admin";
import { unwrap } from "@sphere/client";
import { Badge } from "@sphere/ui/badge";
import { Button } from "@sphere/ui/button";
import { Database, Plus } from "lucide-react";
import { Link } from "react-router";
import { api, type EntpbKeyValueStore } from "../../api";
import { decodeValue, formatSize, viewValue } from "./value";

export function KeyValuesPage() {
  const list = usePagedList(["key-values"], async (params) => {
    const { key_value_stores, total_size } = await unwrap(api.keyValueStoreListList(params));
    return { rows: key_value_stores, total: total_size };
  });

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
      cell: (entry) => formatTime(entry.updated_at),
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
