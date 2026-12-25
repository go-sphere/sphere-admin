import {
  createCrud,
  Facts,
  formatBytes,
  formatTime,
  JsonField,
  Panel,
  TextField,
  TimeAgo,
} from "@sphere/admin";
import { unwrap } from "@sphere/client";
import { Badge } from "@sphere/ui/badge";
import { Database } from "lucide-react";
import { z } from "zod";
import { api } from "../../api";
import { decodeValue, encodeValue, viewValue } from "./value";

export const keyValues = createCrud({
  key: "key-values",
  title: "Key values",
  description: "Settings the application reads by key.",
  name: "entry",
  icon: Database,
  compact: true,
  api: {
    list: async ({ page, page_size }) => {
      const { key_value_stores, total_size } = await unwrap(
        api.keyValueStoreListList({ page, page_size }),
      );
      return { rows: key_value_stores, total: total_size };
    },
    get: async (id) =>
      (await unwrap(api.keyValueStoreDetailDetail(Number(id)))).key_value_store ?? {},
    create: ({ key, value }) =>
      unwrap(
        api.keyValueStoreCreateCreate({ key_value_store: { key, value: encodeValue(value) } }),
      ),
    update: ({ id }, { key, value }) =>
      unwrap(
        api.keyValueStoreUpdateCreate({ key_value_store: { id, key, value: encodeValue(value) } }),
      ),
    remove: ({ id = 0 }) => unwrap(api.keyValueStoreDeleteDelete(id)),
  },
  record: { header: "Key", id: (entry) => entry.id, title: (entry) => entry.key },
  columns: [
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
      cell: (entry) => formatBytes(viewValue(entry.value).size),
    },
    {
      header: "Updated",
      className: "text-right text-muted-foreground tabular-nums",
      cell: (entry) => <TimeAgo seconds={entry.updated_at} />,
    },
  ],
  form: {
    schema: z.object({ key: z.string().min(1, "Enter a key"), value: z.string() }),
    values: (entry) => ({ key: entry?.key ?? "", value: decodeValue(entry?.value) ?? "" }),
    fields: {
      key: <TextField label="Key" wide />,
      value: (
        <JsonField
          label="Value"
          description="Any text. JSON can be indented."
          className="min-h-72"
          wide
        />
      ),
    },
  },
  // Editing binary data as text would destroy it.
  canUpdate: (entry) => decodeValue(entry.value) !== null,
  details: (entry) => {
    const { kind, size } = viewValue(entry.value);
    return (
      <Panel title="About this entry">
        <Facts
          items={[
            { label: "Type", value: <Badge variant="secondary">{kind}</Badge> },
            { label: "Size", value: formatBytes(size) },
            { label: "Created", value: formatTime(entry.created_at) },
            { label: "Updated", value: formatTime(entry.updated_at) },
          ]}
        />
        {kind === "Binary" && (
          <p className="border-t px-5 py-3.5 text-muted-foreground text-sm">
            Binary data cannot be shown or edited as text.
          </p>
        )}
      </Panel>
    );
  },
  removeNote: "The value cannot be restored.",
});
