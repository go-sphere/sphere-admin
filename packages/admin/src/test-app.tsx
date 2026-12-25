import { TooltipProvider } from "@sphere/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { render } from "vitest-browser-react";
import "@sphere/ui/theme.css";

/** Renders page at address with what createAdminApp provides around it. For browser tests only. */
export async function renderPage(page: ReactNode, address = "/items") {
  sessionStorage.clear();
  localStorage.clear();
  const router = createMemoryRouter(
    [
      { path: "/items", element: page },
      { path: "*", element: <h1>Elsewhere</h1> },
    ],
    { initialEntries: [address] },
  );
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const screen = await render(
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <RouterProvider router={router} />
      </TooltipProvider>
    </QueryClientProvider>,
  );
  return { screen, router };
}
