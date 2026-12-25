import { createContext, useContext, useEffect } from "react";

/** The name of the app, which AppShell provides. */
export const AppTitle = createContext("");

/** Names the browser tab after the page while it is shown. */
export function usePageTitle(title: string) {
  const app = useContext(AppTitle);
  useEffect(() => {
    document.title = `${title} · ${app}`;
    return () => {
      document.title = app;
    };
  }, [title, app]);
}
