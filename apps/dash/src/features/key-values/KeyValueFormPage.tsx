import { BackLink, FormCard, NotFound, PageHeader, QueryView, useAdminForm } from "@sphere/admin";
import { unwrap } from "@sphere/client";
import { FieldGroup } from "@sphere/ui/field";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { z } from "zod";
import { api, type EntpbKeyValueStore } from "../../api";
import { useKeyValue } from "./useKeyValue";
import { decodeValue, encodeValue } from "./value";

export function NewKeyValuePage() {
  return (
    <>
      <BackLink to="/key-values">Key values</BackLink>
      <PageHeader title="New entry" />
      <KeyValueForm cancelTo="/key-values" />
    </>
  );
}

export function EditKeyValuePage() {
  const id = Number(useParams().id);
  const query = useKeyValue(id);
  return (
    <>
      <BackLink to="/key-values">Key values</BackLink>
      <QueryView query={query} fresh>
        {(entry) =>
          // Editing binary data as text would destroy it.
          decodeValue(entry.value) === null ? (
            <NotFound />
          ) : (
            <>
              <PageHeader title={`Edit ${entry.key}`} />
              <KeyValueForm entry={entry} cancelTo={`/key-values/${id}`} />
            </>
          )
        }
      </QueryView>
    </>
  );
}

const schema = z.object({ key: z.string().min(1, "Enter a key"), value: z.string() });

/** Creates an entry, or edits the given one, and shows it afterwards. */
function KeyValueForm({ entry, cancelTo }: { entry?: EntpbKeyValueStore; cancelTo: string }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const form = useAdminForm({
    defaultValues: { key: entry?.key ?? "", value: decodeValue(entry?.value) ?? "" },
    schema,
    onSave: async ({ key, value }) => {
      const fields = { key, value: encodeValue(value) };
      const saved = entry
        ? await unwrap(
            api.keyValueStoreUpdateCreate({ key_value_store: { ...fields, id: entry.id } }),
          )
        : await unwrap(api.keyValueStoreCreateCreate({ key_value_store: fields }));
      await navigate(`/key-values/${saved.key_value_store?.id}`, { replace: true });
      toast.success("Entry saved");
      await queryClient.invalidateQueries({ queryKey: ["key-values"] });
    },
  });

  return (
    <FormCard form={form} cancelTo={cancelTo}>
      <FieldGroup className="p-6">
        <form.AppField name="key">{(field) => <field.TextField label="Key" />}</form.AppField>
        <form.AppField name="value">
          {(field) => (
            <field.TextareaField
              label="Value"
              className="max-h-[60vh] min-h-72 font-mono text-[0.8125rem]"
              spellCheck={false}
            />
          )}
        </form.AppField>
      </FieldGroup>
    </FormCard>
  );
}
