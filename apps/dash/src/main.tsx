import { createAdminApp } from "@sphere/admin";
import { login, logout, sessionStore } from "./api";
import logo from "./assets/logo.webp";
import { AccountMenu } from "./features/account/AccountMenu";
import { pages } from "./routes";
import "./styles.css";

createAdminApp({
  title: "Sphere Dashboard",
  logo,
  session: { store: sessionStore, login, logout },
  pages,
  slots: { AccountMenu },
}).mount("#root");
