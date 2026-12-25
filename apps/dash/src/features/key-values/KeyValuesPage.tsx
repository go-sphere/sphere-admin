import {
  type Column,
  DataTable,
  EmptyState,
  formatTime,
  PageHeader,
  RowLink,
  useListPath,
  usePagination,
} from "@sphere/admin";
import { unwrap } from "@sphere/client";
import { Badge } from "@sphere/ui/badge";
import { Button } from "@sphere/ui/button";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Database, Plus } from "lucide-react";
import { Link } from "react-router";
import { api, type EntpbKeyValueStore } from "../../api";
import { decodeValue, formatSize, viewValue } from "./value";

export function KeyValuesPage() {
  const pagination = usePagination();
  const { page, pageSize } = pagination;
  const list = useListPath("/key-values");

  const query = useQuery({
    queryKey: ["key-values", page, pageSize],
    queryFn: async () => {
      const data = await unwrap(api.keyValueStoreListList({ page, page_size: pageSize }));
      return { rows: data.key_value_stores ?? [], total: data.total_size ?? 0 };
    },
    placeholderData: keepPreviousData,
  });

  const columns: Column<EntpbKeyValueStore>[] = [
    {
      header: "Key",
      cell: (entry) => (
        <RowLink
          to={`/key-values/${entry.id}`}
          state={{ list }}
          className="font-mono text-[0.8125rem]"
        >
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
      <Link to="/key-values/new" state={{ list }}>
        <Plus />
        New entry
      </Link>
    </Button>
  );

  return (
    <>
      <PageHeader title="Key values" description="Settings the application reads by key.">
        {query.data?.total !== 0 && create}
      </PageHeader>
      <DataTable
        query={query}
        columns={columns}
        rowKey={(entry) => entry.id ?? 0}
        pagination={pagination}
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
