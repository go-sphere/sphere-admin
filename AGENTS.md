# AI Agent Guide

## Rules

- Dependencies point one way: `apps` → `packages/admin` → `packages/ui`, `packages/client`. `ui` and
  `client` do not know each other, and `client` does not know React.
- `packages` never import code generated from proto files. What belongs to one project goes in `apps`.
- Never edit `apps/dash/src/api/generated.ts` or `apps/dash/swagger.json`; run `pnpm gen:api`.
- `packages/ui/src/*.tsx` are shadcn/ui components with their imports adapted. Add one when a page needs
  it, and keep changes to them small.
- Versions live in the catalog of `pnpm-workspace.yaml`.
- Look for a ready-made part before you write one: the tables below list them, and `features/examples`
  shows them at work. A part that a second feature needs moves to `packages/admin`.
- Server state belongs in TanStack Query; the page, filters, sorting and the open tab in the URL; form
  values in `useAdminForm`; the rest in `useState`. There is no state library and no table library: the
  server sorts and pages.
- The React Compiler memoizes components. Do not add `useMemo`, `useCallback` or `memo` for speed, and
  follow the rules of hooks, or it skips the component.
- UI text is English and written in the component.

A change is done when `pnpm check` and `pnpm build` pass. `*.test.ts` files run in Node and test plain
functions. `*.test.tsx` files run in the installed Chrome and test what a user does; see
`packages/admin/src/form.test.tsx`.

## Add a feature

`apps/dash/src/main.tsx` hands the title, the logo, the session, the permissions and the pages to
`createAdminApp`, which owns login, guards, routing and messages. A feature never touches that.

`features/admins` is the reference for a feature with a list, a form and actions. `features/examples`
has the parts it does not need, with pretend data: filters, sorting, bulk actions, export, every kind of
field, a dialog with a field, and tabs. It is only in the menu of `pnpm dev`.

1. After a proto change, run `make gen/dts` in the backend project, or `pnpm gen:api <Dash_swagger.json>`.
2. Create `apps/dash/src/features/<name>/<Name>Page.tsx`.
   - Read a list with `usePagedList` and spread the result into `DataTable`, with an `EmptyState`. Read
     anything else with `useQuery`. Both call `await unwrap(api.xxx())`.
   - Give the list filters and sorting only if its API has parameters for them.
   - Invalidate the list after a write. The parts below that take an `onSave`, `onConfirm` or `run` show a
     failure as a toast by themselves, and so does `useMutation`. Let the error through.
   - Give a record its own pages: `/<name>/:id` shows it, `/<name>/:id/edit` and `/<name>/new` share one
     form. Build them from `QueryView`, `Panel`, `Facts`, `FormCard` and `FormSection`. More about a
     record becomes another `Panel` on its page, and `PageTabs` when that gets long.
   - Describe a form with a Zod schema and `useAdminForm`. `onSave` gets what the schema returns, sends it,
     and navigates; `FormCard` then does not ask about unsaved changes.
   - `BackLink` and Cancel return to the page number the user came from. After a deletion do the same with
     `navigate(listPath("/<name>"))`.
   - Use `ConfirmButton` for anything destructive. Dialogs ask for a confirmation or, with `FormDialog`, for
     one to three answers such as a reason. Details and forms of a record are pages, which have an address,
     survive a reload and have room to grow.
3. Add an entry to `pages` in `apps/dash/src/routes.tsx`. It makes both the route and the menu entry,
   under the heading `group`. Pages below it go in its `children`. The first entry is the page after login.
4. For a new permission, extend `apps/dash/src/acl.ts` together with `initDefaultRolesACL` in the
   backend. Hide single controls with `<Can permission="…">`. The frontend only decides what to show.

## Ready-made parts

All of them come from `@sphere/admin`.

| For a list | |
|---|---|
| `usePagedList`, `DataTable` | Loading, error and empty states, paging, page size, refresh |
| `useFilters` with `SearchFilter`, `SelectFilter`, `DateRangeFilter` | Filters in the URL. Put their values into the key of `usePagedList`; `parseDateRange` gives the times |
| `useSort` and `sortBy` on a column | `orderBy` for the API, such as `price desc` |
| `bulkActions`, `selectable` | Checkboxes, and a bar with actions for the checked rows |
| `optional` on a column | A menu to show and hide columns |
| `RowActions`, `IconButton` | A menu for the actions of a row; icons with a tooltip for one or two that are used often |
| `StatusBadge`, `statusOptions` | One `StatusMap` per enum gives the badge, the filter and the form options |
| `SaveSwitch`, `TimeAgo`, `CopyButton` | A switch that saves at once; a relative time with the exact one as a tooltip |
| `loadAllPages`, `downloadCsv` | Export |

| Field in `<form.AppField name="…">` | Value |
|---|---|
| `TextField`, `TextareaField`, `PasswordField` | `string` |
| `NumberField` | `number \| null` |
| `SelectField`, `RadioField` | One of a few options, or `null` |
| `ComboboxField`, `MultiComboboxField` | One or several of many; `loadOptions` asks the server |
| `CheckboxesField`, `TagsField` | `string[]` |
| `SwitchField` | `boolean` |
| `DateField`, with `time` for a time of day | Unix seconds, or `null` |
| `ImageField` | The URL that `upload` returned |
| `RowsField` with `mode="array"` | A list of rows with fields of their own |

`FieldGrid` puts fields in two columns; `wide` spans both. For another kind of control, write a field in
`fields.tsx` and add it to `use-admin-form.ts`.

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
  there is no chart library. `Segmented` switches between two to five views.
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
| Proto `bytes` are base64 text, but the generated type says `number[]` | See `features/key-values/value.ts` |
| A `google.protobuf.Struct` is a plain object, but the generated type says `{ fields }` | See `features/logs/log-buffer.ts` |
| Updates replace every field except an empty `password` or `roles`, which mean "unchanged" | Send the whole object |
| Changing an admin's password ends all of that admin's sessions | Log out after changing your own |
| An SSE stream ends with `done` or `error`; anything else is an interruption | `readSSE` tells them apart; reconnect with a cursor |
| The log keeps a limited number of entries and starts empty with each server process | The overview shows the time before the oldest one as unknown, not as quiet |
| Upload grants are `url` or `token` (Qiniu) | `uploadFile` supports `url` only |

## Session

- The store in `localStorage` is the only source of the login state. The HttpOnly `auth_token` cookie
  serves requests that cannot send a header and must not take part in the decision.
- A refresh token works once and all tabs share it. Every authenticated request must go through `api`,
  so that `createAuth` can share and lock the refresh. Do not call `fetch` for the API directly.
- Only a refused refresh (401 or 403) ends the session. An outage or a rate limit does not.
- Only the server can delete the cookie, so logout waits for its response before it clears the store.
- `/login` never redirects a logged-in user away; together with `RequireAuth` that could loop.
- Routes use the URL hash because the Go server answers 404 for unknown paths under `/dash`.
