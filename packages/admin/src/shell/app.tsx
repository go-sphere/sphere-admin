import type { SessionStore } from "@sphere/client";
import { Toaster } from "@sphere/ui/sonner";
import { TooltipProvider } from "@sphere/ui/tooltip";
import { QueryClientProvider } from "@tanstack/react-query";
import { type ComponentType, Fragment, type ReactNode, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createHashRouter, Navigate, type RouteObject, RouterProvider } from "react-router";
import { toast } from "sonner";
import { type Locale, localeTag, messages, setLocale } from "../locale";
import { en } from "../locales/en";
import { errorMessage } from "../parts/error-message";
import { Forbidden, NotFound, RouteError } from "../parts/status";
import { AppShell, type ShellSlots } from "./app-shell";
import {
  AuthProvider,
  type PermissionSource,
  RequireAuth,
  RequirePermission,
  useAuth,
} from "./auth";
import type { NavSublink, NavSubpage, Placed } from "./nav";
import { createQueryClient } from "./query";
import { applyTheme, useTheme } from "./theme";
import { useUpdateNotice } from "./update-notice";

/** Imports a page when it is first opened. */
export type LoadPage = () => Promise<ComponentType>;

/** A page in a folder of the menu. */
export interface AdminSubpage<P extends string = string> extends NavSubpage {
  /** Who may open it. Null means everyone who is logged in. */
  permission: P | null;
  load: LoadPage;
  /** The pages below it by relative path. They share its permission and its menu entry. */
  children?: Readonly<Record<string, LoadPage>>;
}

/** A link to another website in a folder of the menu. */
export interface AdminSublink<P extends string = string> extends NavSublink {
  permission: P | null;
}

/** A page with its menu entry. */
export interface AdminPage<P extends string = string> extends AdminSubpage<P>, Placed {}

/** A menu entry that leads to another website. */
export interface AdminLink<P extends string = string> extends AdminSublink<P>, Placed {}

/** A menu entry that opens to show the pages in it. Users who may open none of them do not see it. */
export interface AdminFolder<P extends string = string> extends Placed {
  title: string;
  pages: readonly (AdminSubpage<P> | AdminSublink<P>)[];
}

export type AdminEntry<P extends string = string> = AdminPage<P> | AdminLink<P> | AdminFolder<P>;

export interface AdminAppOptions<P extends string> {
  /** Shown in the menu, on the login page and in the browser tab. */
  title: string;
  /** The URL of a square image. */
  logo: string;
  session: {
    store: SessionStore;
    /** Puts a session into the store, or throws with a message for the user. */
    login: (username: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
    /**
     * Says what the user may do, when the login response does not: from the token, or by asking the
     * server. It runs once per page load and after every refresh of the session. Until it has answered
     * there is no menu, and when it fails the user can try again.
     */
    permissions?: PermissionSource;
  };
  /** In the order of the menu. The first one the user may open is the page after login. */
  pages: readonly AdminEntry<P>[];
  /**
   * Pages that need no login, by path, such as "/forgot-password". They stand alone: without the menu,
   * and without an entry in it.
   */
  publicPages?: Readonly<Record<string, LoadPage>>;
  /**
   * Replaces the login page. It has to call login and then go to `state.from` or "/". It is also where a
   * session that the server ended leads, in place of the dialog that otherwise asks for a new login.
   */
  loginPage?: LoadPage;
  /** Additions to the frame around the pages. */
  slots?: ShellSlots;
  /** Goes around all pages, for contexts of your own. It can use useAuth and useQuery, but no routes. */
  wrapper?: ComponentType<{ children: ReactNode }>;
  /** The language of everything this package shows. English without it. */
  locale?: Locale;
}

/**
 * Puts a dashboard together: login, permission checks, menu, routes, server state and messages. An app
 * that needs another arrangement can build it from the same exported parts.
 */
export function createAdminApp<P extends string>(options: AdminAppOptions<P>) {
  setLocale(options.locale ?? en);
  const Wrapper = options.wrapper ?? Fragment;
  const { store, login, permissions } = options.session;
  const queryClient = createQueryClient(store);
  // A hash router, because the Go server has no fallback to index.html for unknown paths.
  const router = createHashRouter(routesOf(options));
  return {
    /** Shows the app in the element. Returns a function that takes it away again. */
    mount(selector: string): () => void {
      const root = document.querySelector(selector);
      if (!root) throw new Error(`There is no element ${selector} to mount the app in`);
      document.title = options.title;
      document.documentElement.lang = localeTag();
      applyTheme();
      const reactRoot = createRoot(root);
      reactRoot.render(
        <StrictMode>
          <QueryClientProvider client={queryClient}>
            <AuthProvider
              store={store}
              permissions={permissions}
              relogin={options.loginPage ? undefined : login}
            >
              <TooltipProvider delayDuration={300}>
                <Wrapper>
                  <RouterProvider router={router} />
                </Wrapper>
              </TooltipProvider>
              <Notices />
            </AuthProvider>
          </QueryClientProvider>
        </StrictMode>,
      );
      return () => reactRoot.unmount();
    },
  };
}

function Notices() {
  useUpdateNotice();
  return <Toaster position="top-center" theme={useTheme().theme} />;
}

/** Leads to the first page of the menu that the user may open. */
function Home({ pages }: { pages: readonly AdminSubpage[] }) {
  const { can } = useAuth();
  const first = pages.find(({ permission }) => permission === null || can(permission));
  return first ? <Navigate to={first.path} replace /> : <Forbidden />;
}

const lazy = (load: LoadPage) => async () => ({ Component: await load() });

function routesOf<P extends string>(options: AdminAppOptions<P>): RouteObject[] {
  const { title, logo, session, publicPages = {}, loginPage, slots } = options;
  const pages = options.pages
    .flatMap((entry) => ("pages" in entry ? entry.pages : [entry]))
    .filter((entry) => "path" in entry);

  function logout() {
    session.logout().catch((error) => toast.error(messages().logoutFailed(errorMessage(error))));
  }

  async function defaultLoginPage() {
    const { LoginPage } = await import("./login-page");
    return () => <LoginPage title={title} logo={logo} login={session.login} />;
  }

  return [
    {
      errorElement: <RouteError />,
      HydrateFallback: () => null,
      children: [
        { path: "/login", lazy: lazy(loginPage ?? defaultLoginPage) },
        ...Object.entries(publicPages).map(([path, load]) => ({ path, lazy: lazy(load) })),
        {
          element: (
            <RequireAuth>
              <AppShell
                title={title}
                logo={logo}
                items={options.pages}
                slots={slots}
                onLogout={logout}
              />
            </RequireAuth>
          ),
          children: [
            { index: true, element: <Home pages={pages} /> },
            ...pages.map(({ path, permission, load, children = {} }) => ({
              path,
              element: <RequirePermission permission={permission} />,
              errorElement: <RouteError />,
              children: [
                { index: true, lazy: lazy(load) },
                ...Object.entries(children).map(([child, loadChild]) => ({
                  path: child,
                  lazy: lazy(loadChild),
                })),
              ],
            })),
            { path: "*", element: <NotFound /> },
          ],
        },
      ],
    },
  ];
}
