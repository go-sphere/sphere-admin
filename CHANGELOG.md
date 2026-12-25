# Changelog

What a project made from this template has to know when it merges a newer version. The steps are in
[docs/UPGRADING.md](docs/UPGRADING.md).

## Unreleased

### Before you merge

Update the backend first. Its login and refresh responses have to carry `permissions`, as
`sphere-layout` and `sphere-telegram-layout` do from the same date. With an older backend every user sees
an empty menu and "No access". To add it to a project: field 4 in `LoginWithPasswordResponse` and
`RefreshTokenResponse` of `auth.proto`, and `Permissions` and `permissionsOf` in
`internal/service/dash/service.go`.

Users log in once more, because a stored session without permissions is not used.

### Changed

- The server says what a user may do. The table of roles in `apps/dash/src/acl.ts` is gone, and with it
  `Grants` and `isAllowed` of `@sphere/client`.

  | Before | After |
  |---|---|
  | `createAdminApp({ …, grants, pages })` | `createAdminApp({ …, pages })` |
  | `<AuthProvider store={store} grants={grants}>` | `<AuthProvider store={store}>` |
  | `newSession(accessToken, refreshToken)` | `newSession(accessToken, refreshToken, permissions)` |

- `AdminPage.permission` can be `null`, for a page that everyone who is logged in may open. Code that reads
  it has to expect that.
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
- The build puts the libraries that every page needs into a file of their own, so that a new version of the
  app does not make browsers load them again. This needs the cache headers that the backend templates send
  from the same date.

### Fixed

- A search no longer undoes the order or another filter that was chosen right after typing.

### Added

- `publicPages`: pages without a login.
- Links to other websites in the menu: `href` instead of `path` in `pages`.
- `slots`: your own parts in the account menu, above the menu and beside the title.
- `wrapper`: a component around all pages, for contexts of your own.
- `locale`: the language of everything in `packages`. `en` and `zhCN` are included.
- `ApiError.problem` says what went wrong when the message does not come from the server.
- `mount` returns a function that takes the app away again.
- Lint rules keep `packages` independent of `apps`, and `client` and `ui` of each other.
