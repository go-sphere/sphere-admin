# Changelog

What a project made from this template has to know when it merges a newer version. The steps are in
[docs/UPGRADING.md](docs/UPGRADING.md).

## Unreleased

### Before you merge

Update the backend first, to `sphere-layout` or `sphere-telegram-layout` from the same date. It needs

- `permissions` in its login and refresh responses: field 4 in `LoginWithPasswordResponse` and
  `RefreshTokenResponse` of `auth.proto`, and `Permissions` and `permissionsOf` in
  `internal/service/dash/service.go`. With an older backend every user sees an empty menu and "No access",
  unless `session.permissions` finds them out in another way.
- `AccountService` in `proto/dash/v1/account.proto`, for the page "My account".
- A permission per service, `admins`, `logs`, `system` and `key-values`, in place of the single `admin`. If
  your backend keeps `admin`, keep it in `acl.ts` and `routes.tsx` as well.

Users log in once more, because a stored session without permissions is not used.

### Changed

- The repository is now `sphere-admin`; it was `sphere-dashboard`. GitHub forwards the old address. The packages, `apps/dash`
  and the paths under `/dash` keep their names.

  | Before | After |
  |---|---|
  | `template` is `https://github.com/go-sphere/sphere-dashboard` | `git remote set-url template https://github.com/go-sphere/sphere-admin` |
  | `make build/assets` in the backend looks in `../sphere-dashboard` | It looks in `../sphere-admin`. Rename the directory, or set `DASH_DIR` |

- The server says what a user may do. The table of roles in `apps/dash/src/acl.ts` is gone, and with it
  `Grants` and `isAllowed` of `@sphere/client`.

  | Before | After |
  |---|---|
  | `createAdminApp({ …, grants, pages })` | `createAdminApp({ …, pages })` |
  | `<AuthProvider store={store} grants={grants}>` | `<AuthProvider store={store}>` |
  | `newSession(accessToken, refreshToken)` | `newSession(accessToken, refreshToken, permissions)` |

- `AdminPage.permission` can be `null`, for a page that everyone who is logged in may open. Code that reads
  it has to expect that.
- `apps/dash` has one permission per service. `Permission` in `acl.ts` was `"admin"`; your own pages need one of
  the new names in `routes.tsx`, or one of your own.
- "My sessions" is part of "My account", which the account menu leads to. It is open to every user, so everyone
  can see their sessions, and change their nickname, picture and password. `features/sessions` is now
  `features/account`. The form of an admin no longer changes one's own password.
- When the server ends the session, the page stays and a dialog asks for a new login, so that nothing typed is
  lost. A `loginPage` of your own is still where it leads instead. `SessionStore` has `end` and `ended` for it.
- A trail such as "Admins › ann › Edit ann" stands above the pages below a menu entry and replaces `BackLink`,
  which is gone.

  | Before | After |
  |---|---|
  | `<BackLink to="/orders">Orders</BackLink>` | Remove it |
  | `<PageHeader title="Edit order 7">` below `/orders/7` | Add `parents={[{ title: "Order 7", to: "/orders/7" }]}` |

- The sidebar can be reduced to icons, and the browser remembers it. `slots.Sidebar` gets `collapsed`: show
  something 40 px wide then, or nothing.
- An app that is put together without `createAdminApp` needs the `QueryClientProvider` around `AuthProvider`.
- The page after login is the first one that the user may open, not simply the first one.
- Dates and numbers follow the language of the app, not that of the browser. For English with another
  order of day and month pass `locale: { ...en, tag: "en-GB" }`.
- `gen:api` gives a proto `bytes` field the type `string`, and a `google.protobuf.Struct` the type
  `Record<string, any>`. Remove your casts. A `bytes` field of your own has to be added to `bytesFields` in
  `apps/dash/scripts/gen-api.ts`.
- The client is generated here and nowhere else. `make gen/dts` is gone from the backend templates, and the
  generator is a package, `packages/api-gen`.

  | Before | After |
  |---|---|
  | `make gen/dts` in the backend | `make gen/docs` there, then `pnpm gen:api` here |
  | `pnpm gen:api <file>` | `SPHERE_SWAGGER=<file or address> pnpm gen:api`, or `SPHERE_SWAGGER` in `apps/dash/.env` |

  Paths start at the root of this repository. If you changed `apps/dash/scripts/gen-api.ts`, take the new one and
  put your `bytesFields` back.
- `SPHERE_API` can be set in `apps/dash/.env` too.
- Calls go through `fetch` instead of axios, which is no longer a dependency. Pages that use
  `unwrap(api.xxx())` and `{ timeout }` stay as they are.

  | Before | After |
  |---|---|
  | A client on axios | Run `pnpm gen:api` |
  | `client.instance = createHttp({ … })` in `src/api/index.ts` | `new HttpClient({ baseUrl: "", customFetch: createHttp({ … }) })` |
  | `createHttp(…).get(url)` | `createHttp(…)(url)`, which returns a `Response` |
  | `onRequest` gets an axios config: `data`, `params` | An `HttpRequest`: `body` as it is sent, and the query in `url`. `headers.set` is the same |
  | `onResponse` gets an `AxiosResponse` | A `Response` and the request. Read `await response.clone().json()` |
  | `readSSE(api.xxx(query, { ...sseRequest, signal }))` | `readSSE(api.xxx(query, { signal }))` |
  | A cancelled call throws a `CanceledError` | An `AbortError` |

- The examples moved from `apps/dash/src/features/examples` to an app of their own, `apps/playground`.
- `packages/admin/src` is divided into `shell`, `list`, `form`, `crud` and `parts`. Imports from `@sphere/admin` stay
  as they are. Git follows the files if you changed one.
- `pnpm add` writes the version of a new package into the catalog in `pnpm-workspace.yaml`, and refuses another
  version of one that is there.
- The build puts the libraries that every page needs into a file of their own, so that a new version of the
  app does not make browsers load them again. This needs the cache headers that the backend templates send
  from the same date.
- The pager of a `DataTable` stays at the bottom of the screen while the list scrolls. Something of your own that
  sticks there on the same page needs `bottom-[calc(4rem-var(--page-padding))]` to stand above it.
- "My account" says that an ended session is logged out at once: the backend templates from the same date check the
  session on every request. With an older backend the device keeps access for up to an hour. They also
  read the `auth_token` cookie for GET only, so a request of your own that sends no header and is not a GET
  gets a 401: use `api`.

### Fixed

- The buttons of a `PageHeader` stay together when there is no room for them beside the title.
- The list of sessions marks the current one also after a refresh of the token.
- A search no longer undoes the order or another filter that was chosen right after typing.

### Added

- A line at the top of the screen while the next page loads.
- The page search changes the theme, the login page can show the password, and the keyboard can skip the menu. A
  `locale` of your own needs the text `skipToPage`. Tests that look for the label "Password" on the login page now
  find the button "Show password" as well, unless they ask for an exact match.
- `compact` on `DataTable` and in `createCrud`: lower rows, for lists with one line of text per record.
- `packages/ui/README.md` lists what differs from shadcn/ui.
- `publicPages`: pages without a login.
- Links to other websites in the menu: `href` instead of `path` in `pages`.
- Folders in the menu: `{ title, icon, group, pages: […] }` in `pages`.
- `menu: false` for a page without a menu entry. The page search still finds it.
- `session.permissions`: a function that says what a user may do, from the token or by asking the server, for a
  backend that does not send it with the tokens.
- Skills for coding agents in `skills`: `add-page` and `upgrade-template`.
- `slots`: your own parts in the account menu, above the menu and beside the title.
- `wrapper`: a component around all pages, for contexts of your own.
- `locale`: the language of everything in `packages`. `en` and `zhCN` are included.
- `ApiError.problem` says what went wrong when the message does not come from the server.
- `mount` returns a function that takes the app away again.
- Lint rules keep `packages` independent of `apps`, and `client` and `ui` of each other.
