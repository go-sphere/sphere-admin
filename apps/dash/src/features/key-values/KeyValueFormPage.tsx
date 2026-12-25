import { BackLink, FormCard, NotFound, PageHeader, QueryView, useListPath } from "@sphere/admin";
import { unwrap } from "@sphere/client";
import { Field, FieldGroup, FieldLabel } from "@sphere/ui/field";
import { Input } from "@sphere/ui/input";
import { Textarea } from "@sphere/ui/textarea";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { api, type EntpbKeyValueStore } from "../../api";
import { useKeyValue } from "./useKeyValue";
import { decodeValue, encodeValue } from "./value";

export function NewKeyValuePage() {
  const list = useListPath("/key-values");
  return (
    <>
      <BackLink to={list}>Key values</BackLink>
      <PageHeader title="New entry" />
      <KeyValueForm cancelTo={list} />
    </>
  );
}

export function EditKeyValuePage() {
  const id = Number(useParams().id);
  const list = useListPath("/key-values");
  const query = useKeyValue(id);
  return (
    <>
      <BackLink to={list}>Key values</BackLink>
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

/** Creates an entry, or edits the given one, and shows it afterwards. */
function KeyValueForm({ entry, cancelTo }: { entry?: EntpbKeyValueStore; cancelTo: string }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const list = useListPath("/key-values");
  const save = useMutation({
    mutationFn: async (form: FormData) => {
      const fields = {
        key: String(form.get("key")),
        value: encodeValue(String(form.get("value"))),
      };
      const saved = entry
        ? await unwrap(
            api.keyValueStoreUpdateCreate({ key_value_store: { ...fields, id: entry.id } }),
          )
        : await unwrap(api.keyValueStoreCreateCreate({ key_value_store: fields }));
      return saved.key_value_store?.id;
    },
    onSuccess: async (id) => {
      await navigate(`/key-values/${id}`, { replace: true, state: { list } });
      toast.success("Entry saved");
      await queryClient.invalidateQueries({ queryKey: ["key-values"] });
    },
  });

  return (
    <FormCard onSave={save.mutate} cancelTo={cancelTo} disabled={save.isPending}>
      <FieldGroup className="p-6">
        <Field>
          <FieldLabel htmlFor="key">Key</FieldLabel>
          <Input id="key" name="key" autoComplete="off" defaultValue={entry?.key} required />
        </Field>
        <Field>
          <FieldLabel htmlFor="value">Value</FieldLabel>
          <Textarea
            id="value"
            name="value"
            className="max-h-[60vh] min-h-72 font-mono text-[0.8125rem]"
            spellCheck={false}
            defaultValue={decodeValue(entry?.value) ?? ""}
          />
        </Field>
      </FieldGroup>
    </FormCard>
  );
}
