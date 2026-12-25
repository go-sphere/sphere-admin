# AI Agent Guide

## Rules

- Dependencies point one way: `apps` → `packages/admin` → `packages/ui`, `packages/client`. `ui` and
  `client` do not know each other, and `client` does not know React.
- `packages` never import code generated from proto files. What belongs to one project goes in `apps`.
- Never edit `apps/dash/src/api/generated.ts` or `apps/dash/swagger.json`; run `pnpm gen:api`.
- `packages/ui/src/*.tsx` are shadcn/ui components with their imports adapted. Add only the ones a page
  uses, and keep changes to them small.
- Versions live in the catalog of `pnpm-workspace.yaml`.
- Do not add a state, form, validation, table or date library for something a few lines can do. Server
  state belongs in TanStack Query, the page number in the URL, the rest in `useState`.
- UI text is English and written in the component.

A change is done when `pnpm check` and `pnpm build` pass.

## Add a feature

`apps/dash/src/main.tsx` hands the title, the logo, the session, the permissions and the pages to
`createAdminApp`, which owns login, guards, routing and messages. A feature never touches that.

`features/admins` is the reference for a page with a list, a form and actions.

1. After a proto change, run `make gen/dts` in the backend project, or `pnpm gen:api <Dash_swagger.json>`.
2. Create `apps/dash/src/features/<name>/<Name>Page.tsx`.
   - Read a list with `usePagedList` and spread the result into `DataTable`, with an `EmptyState`. Read
     anything else with `useQuery`. Both call `await unwrap(api.xxx())`.
   - Write with `useMutation` and invalidate the list afterwards. A failed mutation shows a toast by
     itself.
   - Give a record its own pages: `/<name>/:id` shows it, `/<name>/:id/edit` and `/<name>/new` share one
     form. Build them from `QueryView`, `Panel`, `Facts`, `FormCard` and `FormSection`. More about a
     record becomes another `Panel` on its page.
   - `BackLink` and Cancel return to the page number the user came from. After a deletion do the same with
     `navigate(listPath("/<name>"))`.
   - `FormCard` asks before unsaved changes are lost. Pass it `saving`, and navigate inside `onSuccess`, so
     that a finished save does not ask.
   - Use `ConfirmButton` for anything destructive. Dialogs only ask for a confirmation: details and forms
     are pages, which have an address, survive a reload and have room to grow.
3. Add an entry to `pages` in `apps/dash/src/routes.tsx`. It makes both the route and the menu entry,
   under the heading `group`. Pages below it go in its `children`. The first entry is the page after login.
4. For a new permission, extend `apps/dash/src/acl.ts` together with `initDefaultRolesACL` in the
   backend. Hide single controls with `<Can permission="…">`. The frontend only decides what to show.

## Look

- Colors come only from the tokens in `packages/ui/src/theme.css`, each with a light and a dark value.
  The log levels are the exception. The colors follow the logo in `apps/dash/src/assets`; a rebrand
  changes those two places.
- Cards are `bg-card` on the `bg-canvas` page. `bg-sidebar` is navy in both themes; the log viewer and
  the login page share it.
- For numbers use `StatStrip`, `Panel` and `BarChart` from `packages/admin`, as `features/overview` does;
  there is no chart library. `Segmented` switches between two to five views.
- Red and amber (`destructive`, `warning`) mean that something needs attention, next to an icon or a
  word that says so. Healthy numbers stay neutral. No value is `—`, not 0.
- One primary button per page. The name in a row opens its page; further row actions are
  ghost icons. A red button appears only inside the confirmation.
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
