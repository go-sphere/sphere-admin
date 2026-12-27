# AI Agent Guide

## Rules

- Dependencies point one way: `apps` → `packages/admin` → `packages/ui`, `packages/client`. `ui` and
  `client` do not know each other, and `client` does not know React. `packages/api-gen` makes the API client
  in Node; only `apps/dash/scripts/gen-api.ts` uses it.
- `packages` never import code generated from proto files. What belongs to one project goes in `apps`. The
  lint rules in `biome.json` check both.
- In a project made from this template, leave `packages` unchanged, or newer versions no longer merge
  cleanly: use an option, a slot or a `locale`, or copy the part into `apps`. See `docs/UPGRADING.md`.
- Never edit `apps/dash/src/api/generated.ts` or `apps/dash/swagger.json`; run `pnpm gen:api`.
- `packages/ui/src/*.tsx` are shadcn/ui components with their imports adapted. Add one when a page needs
  it, keep changes to them small, and list them in `packages/ui/README.md`.
- Versions live in the catalog of `pnpm-workspace.yaml`, and pnpm refuses others. A package declares what it
  imports, also what only its tests import.
- `packages/admin/src` has `shell` (login, permissions, menu, routing), `list`, `form`, `crud`, which is made of
  those three, and `parts` for everything smaller. `parts` imports none of the others. What an app may use is
  exported in `index.ts`; there is no other way in.
- Look for a ready-made part before you write one: the tables below list them, and `apps/playground`
  shows them at work. A part that a second feature needs moves to `packages/admin`.
- Server state belongs in TanStack Query; the page, filters, sorting and the open tab in the URL; form
  values in `useAdminForm`; the rest in `useState`. There is no state library, no table library, since the
  server sorts and pages, and no library of general hooks, since Query has the loading, polling and retries.
- The React Compiler memoizes components. Do not add `useMemo`, `useCallback` or `memo` for speed, and
  follow the rules of hooks, or it skips the component.
- An app has one language, and its pages are written in it, here English. What `packages/admin` says comes
  from `messages()`, with an entry in each file of `src/locales`. Read it when it is shown, not at the top of
  a module. The parts of `packages/ui` take such words as props.

A change is done when `pnpm check` and `pnpm build` pass. `*.test.ts` files run in Node and test plain
functions. `*.test.tsx` files run in the installed Chrome and test what a user does; see
`packages/admin/src/form/form.test.tsx`.

## Add a feature

`apps/dash/src/main.tsx` hands the title, the logo, the session and the pages to `createAdminApp`,
which owns login, guards, routing, messages and the notice about a new build. A feature never touches that. For
a part of the frame that only this project has, `createAdminApp` takes `slots`, `publicPages`, `wrapper`,
`loginPage`, `session.permissions` and `locale`; `apps/playground/src/main.tsx` uses most of them.

The skill `skills/add-page` leads through the work with the checks in between. `upgrade-template` beside
it merges a newer version of the template.

| The page | Start with | Look at |
|---|---|---|
| A list whose records have one form | `createCrud` | `features/key-values`; `features/customers` of the playground for most options |
| A list without records to open, or with a page of its own per record: actions, tabs, charts, or fields that differ between new and existing records | `usePagedList` and `DataTable`, by hand | `features/admins`, `features/account`; `features/products` of the playground for the parts these do not need |
| Numbers and charts | `useQuery`, `StatStrip`, `Panel`, `BarChart` | `features/overview` |
| A few actions or settings | `Panel`, `ConfirmButton`, `useAdminForm` | `features/system` |

The playground uses pretend data: `pnpm dev:playground`.

1. After a proto change, run `make gen/docs` in the backend project, then `pnpm gen:api` here. The environment
   variable `SPHERE_SWAGGER`, or the same line in `apps/dash/.env`, names its `Dash_swagger.json`.
2. Create `apps/dash/src/features/<name>/` with the page, and re-export the entity types it needs from
   `src/api/index.ts`.
3. Add an entry to `pages` in `apps/dash/src/routes.tsx`. It makes both the route and the menu entry,
   under the heading `group`. Pages below it go in its `children`; `crudPages` fills in both for a
   `createCrud`. The first entry that the user may open is the page after login. `permission: null` is for
   everyone who is logged in, `href` instead of `path` makes a link, and `menu: false` leaves a page out of the
   menu that something else leads to. `{ title, icon, group, pages: […] }` is a folder; its entries have no
   `icon` and no `group`, and there are no folders in folders.
4. For a new permission, extend `Permission` in `apps/dash/src/acl.ts`. In the backend, add it to `Permissions`
   and to the roles in `Roles`, both in `internal/service/dash/service.go`, and require it for the routes in
   `internal/server/dash/web.go`. The server sends the permissions of a user with the tokens, so no role is
   named here. Hide single controls with `<Can permission="…">`. The frontend only decides what to show.
5. Look at the page as "Look" says, and run `pnpm check` and `pnpm build`.

## createCrud

It makes the list, the form for a new record, and the page of a record: the same form with a Delete button.
Saving and deleting return to the list as the user left it.

```tsx
export const suppliers = createCrud({
  key: "suppliers",                 // of its queries
  title: "Suppliers",
  name: "supplier",                 // "New supplier", "Supplier saved"
  filters: {                        // one line above the table; only what the API can filter by
    search: { type: "search", label: "Search suppliers" },
    status: { type: "select", label: "Status", options: statusOptions(supplierStatus) },
  },
  api: {
    list: async ({ filters, ...page }) => {
      const { suppliers, total_size } = await unwrap(api.supplierListList({ ...page, ...filters }));
      return { rows: suppliers, total: total_size };
    },
    get: async (id) => (await unwrap(api.supplierDetailDetail(Number(id)))).supplier ?? {},
    create: (supplier) => unwrap(api.supplierCreateCreate({ supplier })),
    update: (row, values) => unwrap(api.supplierUpdateCreate({ supplier: { ...row, ...values } })),
    remove: ({ id = 0 }) => unwrap(api.supplierDeleteDelete(id)),
  },
  record: { header: "Supplier", id: (row) => row.id, title: (row) => row.name, note: (row) => row.city },
  columns: [{ header: "Created", cell: (row) => <TimeAgo seconds={row.created_at} /> }],
  form: {
    schema: z.object({ name: z.string().trim().min(1, "Enter a name"), city: z.string() }),
    values: (row) => ({ name: row?.name ?? "", city: row?.city ?? "" }),
    fields: { name: <TextField label="Name" />, city: <TextField label="City" /> },
  },
});

// routes.tsx
{ path: "/suppliers", title: "Suppliers", group: "Data", icon: Truck, permission: "suppliers",
  ...crudPages(async () => (await import("./features/suppliers/suppliers")).suppliers) },
```

The types follow from `api`, so write it before what uses a record. Nothing needs an annotation. What `api`
leaves out is not offered: without `create` there is no "New", without `get` no page per record.

| Option | What it does |
|---|---|
| `filters` | `search`, `select` and `dates`, by the name they have in the address. `list` gets `undefined` for one that is not set, and `{ from, to }` in Unix seconds for `dates`. `page`, `size` and `sort` are taken |
| `record.note`, `record.image` | A second fact below the name, and a picture beside it |
| `sortBy` on `record` or a column | Sorting. `list` gets `order_by`, such as `name desc`. Only for fields the API can sort by |
| `form.fields` | The field of each value, in JSX, from the table below. One that needs the form, such as `RowsField`, is a function: `(form) => <form.AppField name="links" mode="array">…` |
| `form.sections` | Instead of `fields`: groups of fields with a title and a description |
| `form.schema` | What it returns is what `create` and `update` get, so convert values there or in `api` |
| `details` | `Panel`s below the form, for what cannot be edited. They stand alone when there is no form |
| `canUpdate`, `canRemove` | Leaves the form or the deletion out for some records |
| `permissions` | Leaves "New", the form or the deletion out for users without a permission |
| `rowActions` | More actions in a row, behind a menu. The list reloads after each |
| `bulkRemove` | Checkboxes, to delete several records |
| `csv` | An Export button for everything the filters let through |
| `autoRefresh` | A menu to reload the list every so often |
| `compact` | Lower rows, for records without a `note` or an `image` |
| `headerActions` | More buttons beside "New" |
| `description`, `icon`, `removeNote` | The line below the title, the picture of the empty list, what the deletion leads to |

To replace one of the pages, override its route and write that page by hand:

```tsx
const supplierPages = crudPages(async () => (await import("./features/suppliers/suppliers")).suppliers);

{ path: "/suppliers", …, ...supplierPages, children: {
  ...supplierPages.children,
  ":id": async () => (await import("./features/suppliers/SupplierPage")).SupplierPage,
} }
```

Do not add an option to `createCrud` for the sake of one feature. A page that needs one is a page by hand.

## Pages by hand

- Read a list with `usePagedList` and spread the result into `DataTable`, with an `EmptyState`. Read
  anything else with `useQuery`. Both call `await unwrap(api.xxx())`, without a layer in between.
- A key starts with the name of the feature: `["admins"]` for lists, `["admins", "detail", id]` for a
  record. After a write, invalidate `["admins"]`.
- Give a record its own pages: `/<name>/:id` shows it, `/<name>/:id/edit` and `/<name>/new` share one
  form. Build them from `QueryView`, `Panel`, `Facts`, `FormCard` and `FormSection`. More about a
  record becomes another `Panel` on its page, and `PageTabs` when that gets long.
- Load the record by the ID in the address, not from the row that was clicked: the page can be opened
  directly. A form needs `QueryView fresh`, or it saves old values.
- Describe a form with a Zod schema and `useAdminForm`. `onSave` gets what the schema returns, sends it,
  and navigates; `FormCard` then does not ask about unsaved changes.
- The frame shows the way back above every page below a menu entry: the folder, the entry, and the title of
  `PageHeader`. Name what is in between with `parents={[{ title, to }]}`, such as the record that a form edits.
- That way and Cancel lead to the list with the page number and the filters it had. After a deletion do the
  same with `navigate(listPath("/<name>"))`.
- Use `ConfirmButton` for anything destructive. Dialogs ask for a confirmation or, with `FormDialog`, for
  one to three answers such as a reason. Details and forms of a record are pages, which have an address,
  survive a reload and have room to grow.

## Ready-made parts

All of them come from `@sphere/admin`.

| For a list | |
|---|---|
| `usePagedList`, `DataTable` | Loading, error and empty states, paging, page size, refresh |
| `useFilters` with `SearchFilter`, `SelectFilter`, `DateRangeFilter` | Filters in the URL. Put their values into the key of `usePagedList`; `parseDateRange` gives the times |
| `useSort` and `sortBy` on a column | `orderBy` for the API, such as `price desc` |
| `bulkActions`, `selectable` | Checkboxes, and a bar with actions for the checked rows |
| `runAll` | Calls an API for one record on many, and says how many failed and why |
| `usePagedList(…, { autoRefresh: true })` | A menu to reload the list every so often, for data that changes by itself |
| `optional` on a column | A menu to show and hide columns |
| `compact` | Lower rows, when no cell has a second line or a picture |
| `RowActions`, `IconButton` | A menu for the actions of a row; icons with a tooltip for one or two that are used often |
| `StatusBadge`, `statusOptions` | One `StatusMap` per enum gives the badge, the filter and the form options |
| `SaveSwitch`, `TimeAgo`, `CopyButton` | A switch that saves at once; a relative time with the exact one as a tooltip |
| `Thumbnail` | A small picture that opens in full size, alone or in a `gallery` |
| `loadAllPages`, `downloadCsv` | Export |

| Field, in `createCrud` or in `<form.AppField name="…">` | Value |
|---|---|
| `TextField`, `TextareaField`, `PasswordField` | `string` |
| `NumberField` | `number \| null` |
| `SelectField`, `RadioField` | One of a few options, or `null` |
| `ComboboxField`, `MultiComboboxField` | One or several of many; `loadOptions` asks the server |
| `CheckboxesField`, `TagsField` | `string[]` |
| `SwitchField` | `boolean` |
| `DateField`, with `time` for a time of day | Unix seconds, or `null` |
| `ImageField`, `ImagesField` | The URL that `upload` returned, or `string[]` for several |
| `FilesField` | `{ name, url }[]` |
| `JsonField` | `string`; check it with `jsonProblem` in the schema's `superRefine` |
| `RowsField` with `mode="array"` | A list of rows with fields of their own |

`FieldGrid` puts fields in two columns; `wide` spans both. For another kind of control, write a field in
`packages/admin/src/form/fields.tsx` and add it to `use-admin-form.ts` beside it.

The three upload fields also take files that are dropped or pasted, and have `maxSize`.

Elsewhere: `FormDialog`, `PageTabs`, `CodeBlock`, `Combobox`, `DatePicker`, `Segmented`, and `Alert` from
`@sphere/ui/alert`.

## Look

- Colors come only from the tokens in `packages/ui/src/theme.css`, each with a light and a dark value.
  The log levels are the exception. The theme follows the system until the user picks one in the account
  menu. The colors follow the logo in `apps/dash/src/assets`; a rebrand
  changes those two places.
- Cards are `bg-card` on the `bg-canvas` page. `bg-sidebar` is navy in both themes; the log viewer and
  the login page share it.
- For numbers use `StatStrip`, `Panel` and `BarChart` from `packages/admin`, as `features/overview` does;
  there is no chart library. `BarChart` stacks its series; `grouped` puts them side by side. `Segmented`
  switches between two to five views.
- Red and amber (`destructive`, `warning`) mean that something needs attention, next to an icon or a
  word that says so. Healthy numbers stay neutral. No value is `—`, not 0.
- One primary button per page. The name in a row opens its page; further row actions are
  `IconButton` or `RowActions`. A red button appears only inside the confirmation.
- In a table, put a second fact under the first (`text-xs text-muted-foreground`) before adding a column.
  Secondary columns are muted; numbers and times use `tabular-nums`.
- Pages, cards and forms fill the width; nothing sets a `max-w-*` on them. Use the room for a second column
  (`xl:grid-cols-2`), not for longer inputs.
- Look at a new page in light, dark, at 390 px and at 2000 px, with no rows and with long values.

## What the API does not tell you

| Fact | What to do |
|---|---|
| `page` starts at 0; `page_size` defaults to 20, with a maximum of 500 | `usePagedList` converts it |
| Zero values are left out of responses: `0`, `""`, `false`, empty lists | Give them a default: `admin.nickname || "—"`. `usePagedList` does it for lists |
| Timestamps are Unix seconds, except `LogEntry.time` with `seconds` and `nanos` | `formatTime` |
| Proto `bytes` are base64 text, but swag cannot tell them from a list of integers | Add the field to `bytesFields` in `apps/dash/scripts/gen-api.ts`, or its type is `number[]`. Convert it as in `features/key-values/value.ts` |
| Each proto error enum counts its codes from the same start: 1000 is a wrong password and also a revoked session | Decide by `error.status`, or by `error.code` only right after a call whose enum you know |
| Updates replace every field except an empty `password` or `roles`, which mean "unchanged" | Send the whole object |
| Changing an admin's password ends all of that admin's sessions. `AccountService.ChangePassword` ends all but this one, and returns a new session for it | Change one's own on the account page only, with `changePassword` |
| An access token ends with its session, and a refresh ends the session it came from. The server reads the roles on every request | Expect a 401 or 403 at any time; `createAuth` sends a call again after a 401 |
| The `auth_token` cookie counts for GET only | Send other requests through `api`, which sets the header |
| `AccountService` and the upload need a login but no permission | `uploadImage` works on every page |
| An SSE stream ends with `done` or `error`; anything else is an interruption | `readSSE` tells them apart; reconnect with a cursor. The timeout ends with the first message; pass `timeout: 0` when that may take long |
| The log keeps a limited number of entries and starts empty with each server process | The overview shows the time before the oldest one as unknown, not as quiet |
| Upload grants are `url` or `token` (Qiniu) | `uploadFile` supports `url` only |

## Requests and session

- `apps/dash/src/api/index.ts` connects the generated client to `fetch` with `createHttp`. Anything that
  applies to every call goes into its `interceptors`: a header in `onRequest`, a log in `onResponse`, an
  error status that means the same everywhere in `onError`. They run in order on the way out and in reverse on the way
  back, get an `ApiError`, and see a call once even if it is sent again after a refresh.
- The access token is not an interceptor. `createAuth` wraps the `fetch` below `createHttp`, because a
  refresh has to be shared between requests and tabs.
- Calls give up after the `timeout` set there. A slow endpoint gets its own:
  `api.xxx(query, { timeout: 120_000 })`.
- `permissions` come with the tokens and are kept in the session, so a changed role shows after the next
  refresh. With a backend that does not send them, `session.permissions` of `createAdminApp` finds them out: a
  function that gets the session and reads its token or asks the server. `can` and `<Can>` only decide what to
  show; the server checks every request.
- The store in `localStorage` is the only source of the login state. The HttpOnly `auth_token` cookie
  serves requests that cannot send a header and must not take part in the decision.
- A refresh token works once and all tabs share it. Every authenticated request must go through `api`,
  so that `createAuth` can share and lock the refresh. Do not call `fetch` for the API directly.
- Only a refused refresh (401 or 403) ends the session. An outage or a rate limit does not.
- When it ends that way, the page stays and a dialog asks for a new login, in every tab. `store.get()` is null
  then and `store.ended()` has the old session. The same user goes on where they were, and all queries run
  again; for another user the page starts anew. What a page keeps running beside Query, such as a stream, has to
  start again itself: see `useLogTail`. `store.set(null)` is a logout and leads to the login page.
- Only the server can delete the cookie, so logout waits for its response before it clears the store.
- `/login` never redirects a logged-in user away; together with `RequireAuth` that could loop.
- Routes use the URL hash because the Go server answers 404 for unknown paths under `/dash`.

## Common mistakes

| Instead of | Do |
|---|---|
| Catching an error to show a toast | Let it through. `useMutation`, and the parts with `onSave`, `onConfirm` or `run`, show it already |
| `Promise.all` for an action on several records | `runAll`, which does not stop at the first failure and says what failed |
| A filter or a sortable heading that works on the rows of one page | Only what the API has a parameter for. Ask for the parameter in the backend |
| `admin.nickname` as it is | A default for every field: the server leaves out zero values, so all of them are optional |
| A status with its own colors in each page | One `StatusMap` per enum, beside the feature |
| `sessionStore.get()` in a component | `useSyncExternalStore(sessionStore.subscribe, sessionStore.get)`. The React Compiler keeps the first answer otherwise |
| `useEffect` to load or to copy data into state | `useQuery`, and `defaultValues` of the form |
| Reading the token, or adding it to a request | `api`, and `useAuth` for who is logged in |
| A part with the words or types of one feature in `packages/admin` | Keep it in the feature |
