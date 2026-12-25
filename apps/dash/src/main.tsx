import { AuthProvider, createQueryClient } from "@sphere/admin";
import { Toaster } from "@sphere/ui/sonner";
import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";
import { grants } from "./acl";
import { sessionStore } from "./api";
import { router } from "./routes";
import "./styles.css";

const queryClient = createQueryClient(sessionStore);

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider store={sessionStore} grants={grants}>
        <RouterProvider router={router} />
        <Toaster position="top-center" />
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
);
