import { createAdminApp, en, type Locale, zhCN } from "@sphere/admin";
import logo from "./assets/logo.webp";
import { pages, publicPages } from "./routes";
import { login, logout, permissionsOf, sessionStore } from "./session";
import { slots } from "./slots";
import "./styles.css";
import { WorkspaceProvider } from "./workspace";

// The pages here are English in any case: VITE_LOCALE=zh-CN pnpm dev:playground shows the packages in
// Chinese. A project picks one language and writes its pages in it.
const base = import.meta.env.VITE_LOCALE === "zh-CN" ? zhCN : en;
/** One text of the packages replaced. */
const locale: Locale = {
  ...base,
  messages: { ...base.messages, loginHint: "Any name and password will do. Try “viewer”, too." },
};

createAdminApp({
  title: "Playground",
  logo,
  session: { store: sessionStore, login, logout, permissions: permissionsOf },
  pages,
  publicPages,
  slots,
  wrapper: WorkspaceProvider,
  locale,
}).mount("#root");
