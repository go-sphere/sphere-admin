import { createSessionStore } from "@sphere/client";
import { DropdownMenuItem } from "@sphere/ui/dropdown-menu";
import { House } from "lucide-react";
import { createContext, type ReactNode, useContext } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { DataTable } from "../list/data-table";
import { usePagedList } from "../list/pagination";
import { en } from "../locales/en";
import { zhCN } from "../locales/zh-CN";
import { type AdminAppOptions, createAdminApp } from "./app";
import { PageHeader } from "./app-shell";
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
function open(
  address: string,
  permissions: Permission[] | null,
  options: Partial<Options> & { permissionSource?: Options["session"]["permissions"] } = {},
) {
  const { permissionSource, ...rest } = options;
  localStorage.clear();
  const store = createSessionStore("test-app");
  const session = (granted: Permission[], username = "ann") => ({
    accessToken: `h.${btoa(JSON.stringify({ uid: username.length, sub: username, roles: ["clerk"] }))}.s`,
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
      login: async (username) => store.set(session(["orders"], username)),
      logout: async () => store.set(null),
      permissions: permissionSource,
    },
    pages,
    ...rest,
  }).mount("#app");
  return { store, session };
}

const heading = (name: string) => page.getByRole("heading", { name });
const link = (name: string) => page.getByRole("link", { name });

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
  await page.getByLabelText("Password", { exact: true }).fill("secret");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect.element(heading("The page Orders")).toBeVisible();
});

test.each([390, 1280])(
  "the pager of a long list ends the screen at %i px, and bulk actions leave it free",
  async (width) => {
    await page.viewport(width, 844);
    function List() {
      const list = usePagedList(["rows"], async () => ({
        rows: Array.from({ length: 20 }, (_, id) => ({ id })),
        total: 60,
      }));
      return (
        <DataTable
          {...list}
          columns={[{ header: "ID", cell: ({ id }) => id }]}
          rowKey={({ id }) => id}
          bulkActions={() => "Act"}
          empty=""
        />
      );
    }
    open("/list", [], { pages: [{ ...entry("/list", "List", null), load: async () => List }] });
    const next = page.getByRole("button", { name: "Next page" });
    await expect.element(next).toBeVisible();
    const pager = () => next.element().closest(".sticky")?.getBoundingClientRect();
    expect(pager()?.bottom).toBe(window.innerHeight);

    await page.getByRole("checkbox", { name: "Select this row" }).first().click();
    const actions = page.getByRole("region", { name: "Actions for the selected rows" });
    await expect.element(actions).toBeVisible();
    const gap = () => (pager()?.top ?? 0) - actions.element().getBoundingClientRect().bottom;
    expect(gap()).toBeGreaterThan(0);
    const main = page.getByRole("main").element();
    main.scrollTo(0, main.scrollHeight);
    const bar = actions.element().getBoundingClientRect();
    expect(bar.top).toBeGreaterThan(pager()?.bottom ?? 0);
  },
);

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

describe("permissions from a function", () => {
  test("hold back the menu and the page until they are there", async () => {
    const answer = Promise.withResolvers<string[]>();
    open("/orders", [], { permissionSource: () => answer.promise });
    // The frame is there before, to log out.
    await expect.element(page.getByRole("button", { name: /ann/ })).toBeVisible();
    await expect.element(link("Help")).not.toBeInTheDocument();
    await expect.element(heading("No access")).not.toBeInTheDocument();
    answer.resolve(["orders"]);
    await expect.element(heading("The page Orders")).toBeVisible();
    await expect.element(link("Orders")).toBeVisible();
    await expect.element(link("Staff")).not.toBeInTheDocument();
  });

  test("can be asked for again after a failure", async () => {
    const permissionSource = vi
      .fn(async () => ["orders"])
      .mockRejectedValueOnce(new Error("The server is away"));
    open("/orders", [], { permissionSource });
    await expect.element(page.getByText("The server is away")).toBeVisible();
    await page.getByRole("button", { name: "Try again" }).click();
    await expect.element(heading("The page Orders")).toBeVisible();
  });

  test("are asked for again after a refresh, while the page stays", async () => {
    const next = Promise.withResolvers<string[]>();
    const permissionSource = vi.fn(() => next.promise).mockResolvedValueOnce(["orders"]);
    const { store, session } = open("/orders", [], { permissionSource });
    await expect.element(heading("The page Orders")).toBeVisible();
    store.set({ ...session([]), refreshToken: "r2" });
    await expect.poll(() => permissionSource.mock.calls.length).toBe(2);
    await expect.element(heading("The page Orders")).toBeVisible();
    next.resolve(["orders", "staff"]);
    await expect.element(link("Staff")).toBeVisible();
  });
});

describe("a session that the server ended", () => {
  const note = page.getByLabelText("Note");
  const dialog = page.getByRole("dialog");
  const options = {
    pages: [{ ...entry("/orders", "Orders", "orders"), load: async () => () => <NoteInput /> }],
  };
  const NoteInput = () => <input aria-label="Note" />;

  async function typeAndEnd(more: Partial<Options> = {}) {
    const { store } = open("/orders", ["orders"], { ...options, ...more });
    await userEvent.type(note, "half a sentence");
    store.end();
  }

  async function logIn(username: string) {
    await dialog.getByLabelText("Username").fill(username);
    await dialog.getByLabelText("Password", { exact: true }).fill("secret");
    await dialog.getByRole("button", { name: "Log in" }).click();
    await expect.element(dialog).not.toBeInTheDocument();
  }

  test("asks for a login over the page, which keeps what was typed", async () => {
    await typeAndEnd();
    await expect.element(dialog.getByLabelText("Username")).toHaveValue("ann");
    await expect.element(dialog.getByLabelText("Password", { exact: true })).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await logIn("ann");
    await expect.element(note).toHaveValue("half a sentence");
  });

  test("starts the page again for someone else", async () => {
    await typeAndEnd();
    await logIn("robert");
    await expect.element(note).toHaveValue("");
  });

  test("leads to the login page on request", async () => {
    await typeAndEnd();
    await dialog.getByRole("button", { name: "Log out" }).click();
    await expect.element(page.getByText(en.messages.loginHint)).toBeVisible();
  });

  test("leads to a login page of the app's own", async () => {
    await typeAndEnd({ loginPage: async () => () => <h1>Our login</h1> });
    await expect.element(heading("Our login")).toBeVisible();
  });
});

describe("the menu", () => {
  const { icon: _icon, group: _group, ...staff } = entry("/staff", "Staff", "staff");
  const { icon: _, group: __, ...orders } = entry("/orders", "Orders", "orders");
  const folder = { title: "Shop", group: "Main", icon: House, pages: [orders, staff] };
  const shop = page.getByRole("button", { name: "Shop" });

  test("has folders, which open for the page that is shown and with a click", async () => {
    open("/help", ["orders"], { pages: [folder, entry("/help", "Help", null)] });
    await expect.element(heading("The page Help")).toBeVisible();
    await expect.element(link("Orders")).not.toBeInTheDocument();
    await shop.click();
    await expect.element(link("Staff")).not.toBeInTheDocument();
    await link("Orders").click();
    await expect.element(heading("The page Orders")).toBeVisible();
    await expect.element(link("Orders")).toHaveAttribute("aria-current", "page");
    await shop.click();
    await expect.element(link("Orders")).not.toBeInTheDocument();
  });

  test("leaves out a folder without a page for the user", async () => {
    open("/", [], { pages: [folder, entry("/help", "Help", null)] });
    await expect.element(heading("The page Help")).toBeVisible();
    await expect.element(shop).not.toBeInTheDocument();
  });

  test("collapses to icons, and stays so", async () => {
    const pages = [folder, entry("/help", "Help", null)];
    open("/help", ["orders"], { pages });
    await page.getByRole("button", { name: "Collapse menu" }).click();
    await expect.element(page.getByRole("button", { name: "Expand menu" })).toBeVisible();
    await expect.element(link("Help")).toBeInTheDocument();
    await shop.click();
    await page.getByRole("menuitem", { name: "Orders" }).click();
    await expect.element(heading("The page Orders")).toBeVisible();
    expect(localStorage.getItem("sphere-sidebar-collapsed")).not.toBeNull();
  });

  test("leaves out a page with menu: false, which the search still finds", async () => {
    open("/orders", ["orders"], {
      pages: [
        entry("/orders", "Orders", "orders"),
        { ...entry("/me", "My account", null), menu: false },
      ],
    });
    await expect.element(link("Orders")).toBeVisible();
    await expect.element(link("My account")).not.toBeInTheDocument();
    await page.getByRole("button", { name: /Go to/ }).click();
    await page.getByRole("option", { name: "My account" }).click();
    await expect.element(heading("The page My account")).toBeVisible();
  });
});

test("shows that a page is on its way when it takes a moment", async () => {
  let arrive = () => {};
  const slow = new Promise<void>((resolve) => {
    arrive = resolve;
  });
  const load = async () => {
    await slow;
    return () => <h1>The page Slow</h1>;
  };
  open("/help", [], {
    pages: [entry("/help", "Help", null), { ...entry("/slow", "Slow", null), load }],
  });
  const progress = page.getByRole("progressbar", { name: "Loading" });
  await expect.element(heading("The page Help")).toBeVisible();
  await expect.element(progress).not.toBeInTheDocument();
  await link("Slow").click();
  await expect.element(progress).toBeVisible();
  arrive();
  await expect.element(heading("The page Slow")).toBeVisible();
  await expect.element(progress).not.toBeInTheDocument();
});

test("lets the keyboard skip the menu", async () => {
  open("/help", []);
  await expect.element(heading("The page Help")).toBeVisible();
  await userEvent.tab();
  const skip = page.getByRole("button", { name: "Skip to the page" });
  await expect.element(skip).toHaveFocus();
  await expect.element(skip).toBeInViewport();
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByRole("main")).toHaveFocus();
  expect(location.hash).toBe("#/help");
});

test("changes the theme from the page search", async () => {
  open("/help", []);
  await page.getByRole("button", { name: /Go to/ }).click();
  await userEvent.keyboard("dark");
  await page.getByRole("option", { name: "Dark" }).click();
  expect(document.documentElement.dataset.theme).toBe("dark");
  await page.getByRole("button", { name: /Go to/ }).click();
  await page.getByRole("option", { name: "Like the system" }).click();
  expect(document.documentElement.dataset.theme).toBeUndefined();
});

test("shows the way to a page below a menu entry, with the filters of its list", async () => {
  const { icon, group, ...orders } = entry("/orders", "Orders", "orders");
  const pages = [
    {
      title: "Shop",
      group,
      icon,
      pages: [
        {
          ...orders,
          children: {
            ":id/edit": async () => () => (
              <PageHeader title="Edit 7" parents={[{ title: "Order 7", to: "/orders/7" }]} />
            ),
          },
        },
      ],
    },
  ];
  open("/orders", ["orders"], { pages });
  await expect.element(heading("The page Orders")).toBeVisible();
  const trail = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect.element(trail).not.toBeInTheDocument();

  sessionStorage.setItem("sphere-list:/orders", "?page=3");
  location.hash = "/orders/7/edit";
  await expect.element(trail).toHaveTextContent("ShopOrdersOrder 7Edit 7");
  await expect.element(trail.getByRole("link", { name: "Order 7" })).toBeVisible();
  await trail.getByRole("link", { name: "Orders" }).click();
  await expect.element(heading("The page Orders")).toBeVisible();
  expect(location.hash).toBe("#/orders?page=3");
  sessionStorage.clear();
});
