# Sphere Dashboard

A small admin dashboard template for projects created from
[sphere-layout](https://github.com/go-sphere/sphere-layout). It covers the whole `dash.v1` API: login
with token refresh, permissions, admins with avatar upload, sessions, key values, live logs over SSE,
cache reset, and an overview of the traffic drawn from those logs.

React, React Router, TanStack Query, Tailwind and shadcn/ui on Vite, in a pnpm workspace. There is no
state library, form library, or CRUD framework on top: a page is plain React that calls the generated
API client, which keeps it easy to read and change for people and coding agents alike.

## Start

Needs Node 24 or newer and pnpm. Run the Go server first (`make run` in the backend project).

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
packages/client  Session, token refresh, errors, SSE and upload. No React
packages/ui      shadcn/ui components and the theme
packages/admin   The application shell with login, menu and routing; lists, forms, stats and a bar chart
```

Business code goes in `apps`. `packages` never import code generated from a project's proto files, so
they can be copied between projects unchanged. [AGENTS.md](AGENTS.md) has the rules, the steps for a new
feature, and what to know about the API.

To make it yours, change the title in `apps/dash/src/main.tsx`, the logo in `apps/dash/src/assets`, and the colors in `packages/ui/src/theme.css`.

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

## License

MIT
