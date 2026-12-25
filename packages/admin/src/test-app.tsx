import { createSessionStore } from "@sphere/client";
import { TooltipProvider } from "@sphere/ui/tooltip";
import { QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { render } from "vitest-browser-react";
import { AuthProvider } from "./shell/auth";
import { createQueryClient } from "./shell/query";
import "@sphere/ui/theme.css";

/**
 * Renders page at /items, and the pages below it, with what createAdminApp provides around them. Nobody
 * is logged in. For browser tests only.
 */
export async function renderPage(
  page: ReactNode,
  address = "/items",
  below: Record<string, ReactNode> = {},
) {
  sessionStorage.clear();
  localStorage.clear();
  const router = createMemoryRouter(
    [
      {
        path: "/items",
        children: [
          { index: true, element: page },
          ...Object.entries(below).map(([path, element]) => ({ path, element })),
        ],
      },
      { path: "*", element: <h1>Elsewhere</h1> },
    ],
    { initialEntries: [address] },
  );
  const store = createSessionStore("test-session");
  const screen = await render(
    <QueryClientProvider client={createQueryClient(store)}>
      <AuthProvider store={store}>
        <TooltipProvider>
          <RouterProvider router={router} />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>,
  );
  return { screen, router };
}
