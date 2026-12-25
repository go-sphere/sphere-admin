# Sphere Dashboard

A small admin dashboard template for projects created from
[sphere-layout](https://github.com/go-sphere/sphere-layout). It covers the whole `dash.v1` API: login
with token refresh, permissions, admins with avatar upload, sessions, key values, live logs over SSE,
cache reset, and an overview of the traffic drawn from those logs.

React with the React Compiler, React Router, TanStack Query and Form, Zod, axios, Tailwind and shadcn/ui on
Vite, in a pnpm workspace. The usual list with a form comes from one definition; every other page is plain
React that calls the generated API client and puts ready-made parts together. Both use the same parts, so a
page can move from one to the other.

## Start

Needs Node 24 or newer and pnpm, and Chrome for the component tests. Run the Go server first (`make run` in the backend project).

```sh
pnpm install
pnpm dev                                      # proxies /api to http://127.0.0.1:8800
SPHERE_API=http://127.0.0.1:9000 pnpm dev     # another backend
```

| Command | What it does |
|---|---|
| `pnpm check` | Lint, type check and test |
| `pnpm build` | Build into `apps/dash/dist` |
| `pnpm format` | Format and apply safe lint fixes |
| `pnpm gen:api [file]` | Regenerate the API client, from a new `Dash_swagger.json` when given one |

## Structure

```text
apps/dash        The dashboard: routes, permissions, generated client, one directory per feature
packages/client  HTTP with interceptors, session, token refresh, errors, SSE and upload. No React
packages/ui      shadcn/ui components and the theme
packages/admin   The application shell with login, menu and routing; lists, forms and other everyday parts
```

Business code goes in `apps`. `packages` never import code generated from a project's proto files, so
they can be copied between projects unchanged. [AGENTS.md](AGENTS.md) has the rules, the steps for a new
feature, and what to know about the API.

| To change | Go to |
|---|---|
| The title and the login page | `apps/dash/src/main.tsx` |
| The logo, and the colors that follow it | `apps/dash/src/assets`, `packages/ui/src/theme.css` |
| The menu and the first page after login | `apps/dash/src/routes.tsx` |
| What each role sees | `apps/dash/src/acl.ts` |
| Headers, logs and error codes of every request, and the timeout | `apps/dash/src/api/index.ts` |
| The version of a dependency | The catalog in `pnpm-workspace.yaml` |

## A list and a form in one file

```tsx
export const suppliers = createCrud({
  key: "suppliers",
  title: "Suppliers",
  name: "supplier",
  filters: { search: { type: "search", label: "Search suppliers" } },
  api: { list, get, create, update, remove },   // calls of the generated client
  record: { header: "Supplier", id: (row) => row.id, title: (row) => row.name },
  columns: [{ header: "City", cell: (row) => row.city }],
  form: {
    schema: z.object({ name: z.string().min(1, "Enter a name"), city: z.string() }),
    values: (row) => ({ name: row?.name ?? "", city: row?.city ?? "" }),
    fields: { name: <TextField label="Name" />, city: <TextField label="City" /> },
  },
});
```

This makes three pages: the list with its filters in one line, sorting and paging; the form for a new
record; and the page of a record, which is the same form with a Delete button. `crudPages` puts them into
`routes.tsx`. What the API cannot do is not offered. [AGENTS.md](AGENTS.md#createcrud) explains the options.

## Interceptors

`apps/dash/src/api/index.ts` has the list that every call passes through:

```ts
const interceptors: HttpInterceptor[] = [
  { onRequest: ({ headers }) => void headers.set("X-Tenant", currentTenant()) },
  {
    onError: (error) => {
      if (error instanceof ApiError && error.code === PLAN_EXPIRED) location.hash = "#/billing";
    },
  },
];
```

The token, its refresh and the second try after a 401 are already taken care of below them. `createHttp`
returns an ordinary axios instance, for the rare case that needs more.

## Ready-made parts

`pnpm dev` has two examples in the menu, with pretend data and the code in
`apps/dash/src/features/examples`. Production builds leave them out. "Quick CRUD" is made by `createCrud`.
"Examples" is written by hand and shows

- lists with search, select and date filters, sorting, column choice, bulk actions, row menus, automatic
  refresh and CSV export, all kept in the URL where a link should keep them;
- forms with a Zod schema and fields for text, passwords, numbers, choices, options from the server,
  dates, tags, JSON, repeated rows, and pictures and files that are chosen, dropped or pasted, which warn
  before unsaved changes are lost;
- pictures that open in full size, bar charts, status badges, switches that save at once, copy buttons,
  tabs, and dialogs that ask for a reason.

[AGENTS.md](AGENTS.md#ready-made-parts) lists them all. Delete the directory and `examples` in
`routes.tsx` when you no longer need them.

## The application shell

`apps/dash/src/main.tsx` is all the wiring an app has:

```tsx
createAdminApp({
  title: "Sphere Dashboard",
  logo,
  session: { store: sessionStore, login, logout },
  grants,   // role → permissions, from acl.ts
  pages,    // menu and routes, from routes.tsx
}).mount("#root");
```

It brings the menu, a page search (⌘K or Ctrl+K), the theme choice, the login page and the permission
checks. When a new build has been deployed, open tabs offer to reload.

A second dashboard is another directory in `apps` with its own API client, permissions and pages. Pass
`loginPage` to replace the login page, or build a different arrangement from the exported parts.

## Use with a backend project

Keep this repository beside the backend as `../sphere-dashboard`, or point `DASH_DIR` at it. Then, in
the backend project:

```sh
make gen/dts                          # regenerate the client from the current proto files
make build/assets                     # build the dashboard and copy it into assets/dash
make build GO_TAGS=embed_dash         # build a binary that contains it
```

The server shows it at `/dash/`. To serve a directory instead of the embedded files, set
`dash.http.static` in `config.json` to the path of `apps/dash/dist`.

The dashboard and the API must share an origin. If you host the files elsewhere, put both behind one
reverse proxy. Avatar uploads go straight to the file server, so its `file.cors` must list the origin the
dashboard is opened from; the generated config allows `http://localhost:*` only.

`sphere-telegram-layout` has no log service. For a backend made from it, delete
`features/logs`, `features/overview`, which reads the same log, and their two entries in `routes.tsx`
before you run `make gen/dts`. Both paths are under `apps/dash/src`.

The styles need a browser from 2024 or later (Chrome 123, Firefox 120, Safari 17.5), because the theme
uses `light-dark()`.

## Take over a newer version

Projects are copies of this template. As long as yours has not changed `packages`:

1. Replace `packages`, `AGENTS.md`, which describes it, and `apps/dash/scripts` with the new ones.
2. Copy the versions that changed in the catalog of `pnpm-workspace.yaml`, and compare
   `apps/dash/package.json` and `apps/dash/src/api/index.ts`, which connects the generated client.
3. Run `pnpm install`, `pnpm gen:api`, `pnpm check` and `pnpm build`. The type check points at what moved.

The rest of `apps/dash` is yours. Pick from it what you like.

## License

MIT
