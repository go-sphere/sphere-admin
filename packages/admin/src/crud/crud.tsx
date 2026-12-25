import { Button } from "@sphere/ui/button";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Inbox, type LucideIcon, Pencil, Plus, Trash2 } from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import { Link, useNavigate, useParams, useResolvedPath } from "react-router";
import { toast } from "sonner";
import { type CsvColumns, downloadCsv } from "../list/csv";
import { type Column, DataTable } from "../list/data-table";
import {
  DateRangeFilter,
  type Filters,
  SearchFilter,
  SelectFilter,
  useFilters,
} from "../list/filters";
import { listPath, loadAllPages, usePagedList } from "../list/pagination";
import { type RowAction, RowActions } from "../list/row-actions";
import { useSort } from "../list/sort";
import { messages } from "../locale";
import { type Confirmation, ConfirmButton } from "../parts/confirm-button";
import { type DateRange, parseDateRange } from "../parts/date-range";
import { QueryView, RowLink } from "../parts/detail";
import { IconButton } from "../parts/icon-button";
import type { Option } from "../parts/options";
import { runAll } from "../parts/run-all";
import { Spinner } from "../parts/spinner";
import { EmptyState, NotFound } from "../parts/status";
import { Thumbnail } from "../parts/thumbnail";
import { PageHeader } from "../shell/app-shell";
import { useAuth } from "../shell/auth";
import { type CrudFormOptions, RecordForm } from "./crud-form";

export type CrudFilter =
  | { type: "search"; label: string }
  | { type: "select"; label: string; options: readonly Option[] }
  | { type: "dates"; label: string };

type FilterMap = Readonly<Record<string, CrudFilter>>;

/** What the user asked the list for. A filter that is not set is undefined, and a query leaves it out. */
export interface CrudQuery<F extends FilterMap> {
  /** From 0. */
  page: number;
  page_size: number;
  /** Such as "price desc", if columns have sortBy. */
  order_by: string | undefined;
  /** The text or the option, or for dates the times in Unix seconds. */
  filters: { [Name in keyof F]: F[Name]["type"] extends "dates" ? DateRange : string | undefined };
}

/** The calls to the server. The pages offer only what is here. */
export interface CrudApi<Row, F extends FilterMap, Output> {
  list: (query: CrudQuery<F>) => Promise<{ rows: Row[] | undefined; total: number | undefined }>;
  /** Reads one record for its page. The ID is the text from the address. */
  get?: (id: string) => Promise<Row>;
  create?: (output: Output) => Promise<unknown>;
  update?: (row: Row, output: Output) => Promise<unknown>;
  remove?: (row: Row) => Promise<unknown>;
}

export interface CrudOptions<Row, F extends FilterMap, Values extends object, Output> {
  /** The first part of the query keys. `invalidateQueries({ queryKey: [key] })` reloads the pages. */
  key: string;
  /** Of the list, such as "Suppliers". */
  title: string;
  description?: string;
  /** One record in the middle of a sentence, such as "supplier". */
  name: string;
  /** For the empty list. */
  icon?: LucideIcon;
  api: CrudApi<Row, F, Output>;
  /** How a record is recognized. It makes the first column, which leads to the page of the record. */
  record: {
    id: (row: Row) => string | number | undefined;
    title: (row: Row) => string | undefined;
    /** The heading of the column. */
    header: string;
    /** A second fact below the title. */
    note?: (row: Row) => ReactNode;
    /** The URL of a small picture beside the title. */
    image?: (row: Row) => string | undefined;
    sortBy?: string;
  };
  /** The columns after the first one. */
  columns: readonly Column<Row>[];
  /** The controls above the list, in one line. Their names are those of the address and of `filters`. */
  filters?: F;
  /** For new records and for the page of a record. */
  form?: CrudFormOptions<Row, Values, Output>;
  /** What the form does not show, as Panels below it, or alone when the record cannot be changed. */
  details?: (row: Row) => ReactNode;
  /** Whether this record can be changed or deleted. */
  canUpdate?: (row: Row) => boolean;
  canRemove?: (row: Row) => boolean;
  /** Permissions that a control needs beyond that of the page. */
  permissions?: { create?: string; update?: string; remove?: string };
  /** What deleting a record leads to. */
  removeNote?: string;
  /** More actions for a row. The list reloads after each. */
  rowActions?: (row: Row) => (RowAction | false)[];
  /** Adds checkboxes to delete several records. */
  bulkRemove?: boolean;
  /** Adds a button that saves everything the filters let through. */
  csv?: CsvColumns<Row>;
  /** Lets the user reload the list every so often. */
  autoRefresh?: boolean;
  /** Lower rows in the list, for records without a note or an image. */
  compact?: boolean;
  /** More buttons beside "New". */
  headerActions?: ReactNode;
}

/** The pages of a createCrud. */
export interface Crud {
  List: ComponentType;
  New: ComponentType;
  Record: ComponentType;
}

/**
 * The pages to list, create, edit and delete records of one kind: a list with filters, and a page per
 * record with its form. Put them into the routes with crudPages. Everything is made of the parts that
 * are exported here, so a page that outgrows this can be written by hand and take the place of one.
 *
 * TypeScript learns the type of a record from `api`, so write that before what uses a record.
 */
export function createCrud<
  Row,
  const F extends FilterMap = Record<never, never>,
  Values extends object = object,
  Output = unknown,
>(options: CrudOptions<Row, F, Values, Output>): Crud {
  return {
    List: () => <ListPage options={options} />,
    New: () => <NewPage options={options} />,
    Record: () => <RecordPage options={options} />,
  };
}

interface PageProps<Row, F extends FilterMap, Values extends object, Output> {
  options: CrudOptions<Row, F, Values, Output>;
}

/** What the user may do, and the address and the reload that every page needs. */
function useCrud<Row, F extends FilterMap, Values extends object, Output>(
  options: CrudOptions<Row, F, Values, Output>,
) {
  const { api, form, permissions = {}, record, name, removeNote } = options;
  const t = messages();
  const titleOf = (row: Row) => record.title(row) || t.untitled(name);
  const queryClient = useQueryClient();
  const { can } = useAuth();
  const allowed = (permission: string | undefined) => !permission || can(permission);
  const { canUpdate = () => true, canRemove = () => true } = options;
  const mayUpdate = api.get && api.update && form && allowed(permissions.update);
  const mayRemove = api.remove && allowed(permissions.remove);
  return {
    mayUpdate: Boolean(mayUpdate),
    mayRemove: Boolean(mayRemove),
    mayCreate: Boolean(api.create && form && allowed(permissions.create)),
    canUpdate: (row: Row) => Boolean(mayUpdate && canUpdate(row)),
    canRemove: (row: Row) => Boolean(mayRemove && canRemove(row)),
    titleOf,
    reload: () => queryClient.invalidateQueries({ queryKey: [options.key] }),
    confirmRemove: (row: Row): Confirmation => ({
      title: t.confirmDelete(titleOf(row)),
      description: removeNote ?? t.cannotBeUndone,
    }),
    confirmRemoveMany: (count: number): Confirmation => ({
      title: t.confirmDeleteMany(count, name, options.title),
      description: removeNote ?? t.cannotBeUndone,
    }),
  };
}

function ListPage<Row, F extends FilterMap, Values extends object, Output>({
  options,
}: PageProps<Row, F, Values, Output>) {
  const { api, record, title, name, rowActions, csv, filters: controls = {} as F } = options;
  const t = messages();
  const crud = useCrud(options);
  const path = useResolvedPath(".").pathname;
  const pathOf = (row: Row) => `${path}/${encodeURIComponent(record.id(row) ?? "")}`;
  const filters = useFilters(Object.keys(controls));
  const sort = useSort();

  const query = {
    order_by: sort.orderBy || undefined,
    filters: Object.fromEntries(
      Object.entries(controls).map(([filter, { type }]) => {
        const value = filters.values[filter] ?? "";
        return [filter, type === "dates" ? parseDateRange(value) : value || undefined];
      }),
    ) as CrudQuery<F>["filters"],
  };
  const list = usePagedList([options.key, query], (page) => api.list({ ...page, ...query }), {
    autoRefresh: options.autoRefresh,
  });
  const exportAll = useMutation({
    mutationFn: async (columns: CsvColumns<Row>) =>
      downloadCsv(
        `${options.key}.csv`,
        await loadAllPages((page) => api.list({ ...page, ...query })),
        columns,
      ),
  });
  const remove = (rows: Row[]) =>
    runAll(rows, async (row) => api.remove?.(row)).finally(crud.reload);

  const create = crud.mayCreate && (
    <Button asChild>
      <Link to={`${path}/new`}>
        <Plus />
        {t.newRecord(name)}
      </Link>
    </Button>
  );

  return (
    <>
      <PageHeader title={title} description={options.description}>
        {options.headerActions}
        {csv && (
          <Button
            variant="outline"
            disabled={exportAll.isPending}
            onClick={() => exportAll.mutate(csv)}
          >
            {exportAll.isPending ? <Spinner /> : <Download />}
            {t.export}
          </Button>
        )}
        {create}
      </PageHeader>
      <DataTable
        {...list}
        rowKey={(row) => record.id(row) ?? ""}
        columns={[
          {
            header: record.header,
            sortBy: record.sortBy,
            cell: (row) => (
              <RecordCell
                title={crud.titleOf(row)}
                note={record.note?.(row)}
                image={record.image && (record.image(row) ?? "")}
                to={api.get && pathOf(row)}
              />
            ),
          },
          ...options.columns,
          ...(crud.mayUpdate || crud.mayRemove || rowActions
            ? [
                {
                  header: t.actions,
                  className: "text-right text-muted-foreground",
                  cell: (row: Row) => (
                    <ActionsCell
                      label={crud.titleOf(row)}
                      editTo={crud.canUpdate(row) && pathOf(row)}
                      actions={(rowActions?.(row) ?? []).map((action) =>
                        action && "run" in action
                          ? {
                              ...action,
                              run: async () => {
                                await action.run();
                                await crud.reload();
                              },
                            }
                          : action,
                      )}
                      remove={
                        crud.canRemove(row) && {
                          confirm: crud.confirmRemove(row),
                          run: () => remove([row]),
                        }
                      }
                    />
                  ),
                },
              ]
            : []),
        ]}
        sort={sort}
        filters={filters}
        toolbar={
          Object.keys(controls).length > 0 &&
          Object.entries(controls).map(([filter, control]) => (
            <FilterControl key={filter} name={filter} control={control} filters={filters} />
          ))
        }
        bulkActions={
          options.bulkRemove && crud.mayRemove
            ? (rows) => (
                <ConfirmButton
                  variant="ghost"
                  size="sm"
                  {...crud.confirmRemoveMany(rows.length)}
                  onConfirm={() => remove(rows)}
                >
                  <Trash2 />
                  {t.delete}
                </ConfirmButton>
              )
            : undefined
        }
        selectable={crud.canRemove}
        compact={options.compact}
        empty={
          <EmptyState icon={options.icon ?? Inbox} title={t.noRecords(title)}>
            {create}
          </EmptyState>
        }
      />
    </>
  );
}

function FilterControl(props: { name: string; control: CrudFilter; filters: Filters }) {
  const { name, control, filters } = props;
  const { label } = control;
  if (control.type === "search") return <SearchFilter {...{ filters, name, label }} />;
  if (control.type === "dates") return <DateRangeFilter {...{ filters, name, label }} />;
  return <SelectFilter {...{ filters, name, label }} options={control.options} />;
}

function RecordCell(props: { title: string; note: ReactNode; image?: string; to?: string }) {
  const { title, note, image, to } = props;
  return (
    <div className="flex items-center gap-3">
      {image !== undefined && <Thumbnail src={image} alt={title} className="size-10" />}
      <div>
        {to ? <RowLink to={to}>{title}</RowLink> : <span className="font-medium">{title}</span>}
        {note && <div className="text-muted-foreground text-xs">{note}</div>}
      </div>
    </div>
  );
}

function ActionsCell(props: {
  label: string;
  editTo: string | false;
  actions: (RowAction | false)[];
  remove: { confirm: Confirmation; run: () => Promise<unknown> } | false;
}) {
  const { label, editTo, actions, remove } = props;
  const t = messages();
  const more = actions.some(Boolean);
  return (
    <>
      {editTo && <IconButton icon={Pencil} label={t.edit(label)} to={editTo} />}
      {remove && !more && (
        <ConfirmButton
          variant="ghost"
          size="icon"
          aria-label={t.deleteNamed(label)}
          {...remove.confirm}
          onConfirm={remove.run}
        >
          <Trash2 />
        </ConfirmButton>
      )}
      {more && (
        <RowActions
          label={label}
          actions={[
            ...actions,
            remove && { label: t.delete, icon: Trash2, destructive: true, ...remove },
          ]}
        />
      )}
    </>
  );
}

function NewPage<Row, F extends FilterMap, Values extends object, Output>({
  options,
}: PageProps<Row, F, Values, Output>) {
  const { api, form, name } = options;
  const t = messages();
  const crud = useCrud(options);
  const list = useResolvedPath("..").pathname;
  const navigate = useNavigate();
  if (!form || !crud.mayCreate) return <NotFound />;
  return (
    <>
      <PageHeader title={t.newRecord(name)} />
      <RecordForm
        options={form}
        cancelTo={list}
        onSave={async (output) => {
          await api.create?.(output);
          await navigate(listPath(list), { replace: true });
          toast.success(t.recordCreated(name));
          await crud.reload();
        }}
      />
    </>
  );
}

function RecordPage<Row, F extends FilterMap, Values extends object, Output>({
  options,
}: PageProps<Row, F, Values, Output>) {
  const { api, form, name, details } = options;
  const t = messages();
  const crud = useCrud(options);
  const id = useParams().id ?? "";
  const list = useResolvedPath("..").pathname;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: [options.key, "detail", id],
    queryFn: async () => api.get?.(id),
    enabled: api.get !== undefined,
  });
  if (!api.get) return <NotFound />;

  async function remove(row: Row) {
    await api.remove?.(row);
    // Drops the cached lists, which still contain it, but not this page's query, which would reload.
    queryClient.removeQueries({ queryKey: [options.key], type: "inactive" });
    await navigate(listPath(list), { replace: true });
  }

  return (
    <QueryView query={query} fresh>
      {(data) => {
        const row = data as Row;
        return (
          <>
            <PageHeader title={crud.titleOf(row)}>
              {crud.canRemove(row) && (
                <ConfirmButton
                  variant="outline"
                  {...crud.confirmRemove(row)}
                  onConfirm={() => remove(row)}
                >
                  <Trash2 />
                  {t.delete}
                </ConfirmButton>
              )}
            </PageHeader>
            <div className="grid grid-cols-1 gap-4">
              {form && crud.canUpdate(row) && (
                <RecordForm
                  options={form}
                  row={row}
                  cancelTo={list}
                  onSave={async (output) => {
                    await api.update?.(row, output);
                    await navigate(listPath(list), { replace: true });
                    toast.success(t.recordSaved(name));
                    await crud.reload();
                  }}
                />
              )}
              {details?.(row)}
            </div>
          </>
        );
      }}
    </QueryView>
  );
}
