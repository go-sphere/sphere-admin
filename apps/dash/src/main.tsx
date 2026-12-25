import { createAdminApp } from "@sphere/admin";
import { grants } from "./acl";
import { login, logout, sessionStore } from "./api";
import logo from "./assets/logo.webp";
import { pages } from "./routes";
import "./styles.css";

createAdminApp({
  title: "Sphere Dashboard",
  logo,
  session: { store: sessionStore, login, logout },
  grants,
  pages,
}).mount("#root");
