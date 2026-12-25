import type { Grants, SessionStore } from "@sphere/client";
import { Toaster } from "@sphere/ui/sonner";
import { TooltipProvider } from "@sphere/ui/tooltip";
import { QueryClientProvider } from "@tanstack/react-query";
import { type ComponentType, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createHashRouter, Navigate, type RouteObject, RouterProvider } from "react-router";
import { toast } from "sonner";
import { AppShell, type NavItem } from "./app-shell";
import { AuthProvider, RequireAuth, RequirePermission } from "./auth";
import { createQueryClient, errorMessage } from "./query";
import { NotFound, RouteError } from "./status";
import { applyTheme, useTheme } from "./theme";
import { useUpdateNotice } from "./update-notice";

/** Imports a page when it is first opened. */
export type LoadPage = () => Promise<ComponentType>;

/** A page with its menu entry. */
export interface AdminPage<P extends string = string> extends NavItem {
  permission: P;
  load: LoadPage;
  /** The pages below it by relative path. They share its permission and its menu entry. */
  children?: Readonly<Record<string, LoadPage>>;
}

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
  };
  /** The permissions of each role. They decide what to show; the server decides what is allowed. */
  grants: Grants<P>;
  /** In the order of the menu. The first one is the page after login. */
  pages: readonly AdminPage<P>[];
  /** Replaces the login page. It has to call login and then go to `state.from` or "/". */
  loginPage?: LoadPage;
}

/**
 * Puts a dashboard together: login, permission checks, menu, routes, server state and messages. An app
 * that needs another arrangement can build it from the same exported parts.
 */
export function createAdminApp<P extends string>(options: AdminAppOptions<P>) {
  const queryClient = createQueryClient(options.session.store);
  // A hash router, because the Go server has no fallback to index.html for unknown paths.
  const router = createHashRouter(routesOf(options));
  return {
    mount(selector: string) {
      const root = document.querySelector(selector);
      if (!root) throw new Error(`There is no element ${selector} to mount the app in`);
      document.title = options.title;
      applyTheme();
      createRoot(root).render(
        <StrictMode>
          <QueryClientProvider client={queryClient}>
            <AuthProvider store={options.session.store} grants={options.grants}>
              <TooltipProvider delayDuration={300}>
                <RouterProvider router={router} />
              </TooltipProvider>
              <Messages />
            </AuthProvider>
          </QueryClientProvider>
        </StrictMode>,
      );
    },
  };
}

function Messages() {
  useUpdateNotice();
  return <Toaster position="top-center" theme={useTheme().theme} />;
}

const lazy = (load: LoadPage) => async () => ({ Component: await load() });

function routesOf<P extends string>(options: AdminAppOptions<P>): RouteObject[] {
  const { title, logo, session, pages, loginPage } = options;

  function logout() {
    session.logout().catch((error) => toast.error(`Could not log out: ${errorMessage(error)}`));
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
        {
          element: (
            <RequireAuth>
              <AppShell title={title} logo={logo} items={pages} onLogout={logout} />
            </RequireAuth>
          ),
          children: [
            { index: true, element: <Navigate to={pages[0]?.path ?? "/login"} replace /> },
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
