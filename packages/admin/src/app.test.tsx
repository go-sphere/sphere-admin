import { createSessionStore } from "@sphere/client";
import { DropdownMenuItem } from "@sphere/ui/dropdown-menu";
import { House } from "lucide-react";
import { createContext, type ReactNode, useContext } from "react";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { type AdminAppOptions, createAdminApp } from "./app";
import { en } from "./locales/en";
import { zhCN } from "./locales/zh-CN";
import "@sphere/ui/theme.css";

type Permission = "orders" | "staff";
type Options = AdminAppOptions<Permission>;

const entry = (path: string, title: string, permission: Permission | null) => ({
  path,
  title,
  permission,
  group: "Main",
  icon: House,
  load: async () => () => <h1>{`The page ${title}`}</h1>,
});
const pages = [
  entry("/staff", "Staff", "staff"),
  entry("/orders", "Orders", "orders"),
  entry("/help", "Help", null),
];

let unmount = () => {};
afterEach(() => {
  unmount();
  document.body.replaceChildren();
});

/** Opens the app at an address. Without permissions nobody is logged in. */
function open(address: string, permissions: Permission[] | null, options: Partial<Options> = {}) {
  localStorage.clear();
  const store = createSessionStore("test-app");
  const session = (granted: Permission[]) => ({
    accessToken: `h.${btoa(JSON.stringify({ uid: 1, sub: "ann", roles: ["clerk"] }))}.s`,
    refreshToken: "r",
    expiresAt: Date.now() + 1e7,
    permissions: granted,
  });
  if (permissions) store.set(session(permissions));
  location.hash = address;
  const root = document.createElement("div");
  root.id = "app";
  document.body.append(root);
  unmount = createAdminApp<Permission>({
    title: "Shop",
    logo: "data:,",
    session: {
      store,
      login: async () => store.set(session(["orders"])),
      logout: async () => store.set(null),
    },
    pages,
    ...options,
  }).mount("#app");
}

const heading = (name: string) => page.getByRole("heading", { name });

test("leads to the first page that the user may open", async () => {
  open("/", ["orders"]);
  await expect.element(heading("The page Orders")).toBeVisible();
  await expect.element(page.getByRole("link", { name: "Help" })).toBeVisible();
  await expect.element(page.getByRole("link", { name: "Staff" })).not.toBeInTheDocument();
});

test("refuses a page without its permission, and opens one that needs none", async () => {
  open("/staff", []);
  await expect.element(heading("No access")).toBeVisible();
  await page.getByRole("link", { name: "Help" }).click();
  await expect.element(heading("The page Help")).toBeVisible();
});

test("says so when there is no page for the user", async () => {
  open("/", [], { pages: [entry("/staff", "Staff", "staff")] });
  await expect.element(heading("No access")).toBeVisible();
});

test("asks for a login and then goes to the page that was opened", async () => {
  open("/orders", null);
  await page.getByLabelText("Username").fill("ann");
  await page.getByLabelText("Password").fill("secret");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect.element(heading("The page Orders")).toBeVisible();
});

test("shows a public page without a login and without the menu", async () => {
  open("/terms", null, { publicPages: { "/terms": async () => () => <h1>Terms</h1> } });
  await expect.element(heading("Terms")).toBeVisible();
  await expect.element(page.getByRole("navigation")).not.toBeInTheDocument();
});

test("opens a link of the menu in a new tab, if the user may see it", async () => {
  const link = { title: "Wiki", href: "https://wiki.example/", group: "Main", icon: House };
  open("/", ["orders"], {
    pages: [
      ...pages,
      { ...link, permission: null },
      { ...link, title: "Payroll", permission: "staff" },
    ],
  });
  const wiki = page.getByRole("link", { name: "Wiki" });
  await expect.element(wiki).toHaveAttribute("href", "https://wiki.example/");
  await expect.element(wiki).toHaveAttribute("target", "_blank");
  await expect.element(page.getByRole("link", { name: "Payroll" })).not.toBeInTheDocument();
});

test("puts slots into the frame, where they can read the context of the wrapper", async () => {
  const Tenant = createContext("");
  open("/", ["orders"], {
    wrapper: ({ children }: { children: ReactNode }) => <Tenant value="Acme">{children}</Tenant>,
    slots: {
      Sidebar: () => <p>Tenant {useContext(Tenant)}</p>,
      Tools: () => <button type="button">Inbox</button>,
      AccountMenu: () => <DropdownMenuItem>Profile</DropdownMenuItem>,
    },
  });
  await expect.element(page.getByText("Tenant Acme")).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Inbox" })).toBeVisible();
  await page.getByRole("button", { name: /ann/ }).click();
  await expect.element(page.getByRole("menuitem", { name: "Profile" })).toBeVisible();
  await expect.element(page.getByRole("menuitem", { name: "Log out" })).toBeVisible();
});

test("speaks the language of the app", async () => {
  open("/orders", null, { locale: zhCN });
  await expect.element(page.getByRole("button", { name: zhCN.messages.login })).toBeVisible();
  expect(document.documentElement.lang).toBe("zh-CN");
});

test("takes a changed text", async () => {
  const messages = { ...en.messages, loginHint: "Use your badge number." };
  open("/", null, { locale: { ...en, messages } });
  await expect.element(page.getByText("Use your badge number.")).toBeVisible();
});
