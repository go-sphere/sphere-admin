import { Avatar, AvatarFallback } from "@sphere/ui/avatar";
import { Button } from "@sphere/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@sphere/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@sphere/ui/sheet";
import { cn } from "@sphere/ui/utils";
import { ChevronsUpDown, ExternalLink, LogOut, type LucideIcon, Menu, Search } from "lucide-react";
import { type ComponentType, lazy, Suspense, useEffect, useState } from "react";
import { Outlet, NavLink as RouterLink, useLocation } from "react-router";
import { useAuth } from "./auth";
import { messages } from "./locale";
import { type Theme, useTheme } from "./theme";
import { AppTitle, usePageTitle } from "./title";

const CommandMenu = lazy(async () => ({ default: (await import("./command-menu")).CommandMenu }));

interface MenuEntry {
  title: string;
  icon: LucideIcon;
  /** Who sees it. Null means everyone who is logged in. */
  permission: string | null;
  /** The heading above the item. Items of one group follow each other. */
  group: string;
}

/** A page of this app. */
export interface NavPage extends MenuEntry {
  path: string;
}

/** Another website, which opens in a new tab. */
export interface NavLink extends MenuEntry {
  href: string;
}

export type NavItem = NavPage | NavLink;

/** Room in the frame for what only one project has. Each part can use hooks, such as useAuth. */
export interface ShellSlots {
  /** DropdownMenuItems of @sphere/ui/dropdown-menu, at the top of the account menu. */
  AccountMenu?: ComponentType;
  /** Above the menu, such as the choice of a tenant. In the sheet on a narrow screen. */
  Sidebar?: ComponentType;
  /**
   * One or two icon buttons, such as notifications: beside the title, or in the header of a narrow
   * screen. It is mounted in both places, of which one is hidden, so keep its state in a query.
   */
  Tools?: ComponentType;
}

interface ShellProps {
  title: string;
  /** The URL of a square image. */
  logo: string;
  items: readonly NavItem[];
  slots?: ShellSlots;
  onLogout: () => void;
}

function Brand({ title, logo }: { title: string; logo: string }) {
  return (
    <span className="flex min-w-0 items-center gap-3 font-semibold">
      <img src={logo} alt="" className="size-8" />
      <span className="truncate">{title}</span>
    </span>
  );
}

type NavGroups = (readonly [group: string, items: NavItem[]])[];

/** The items the user may open, under their headings. */
function useNavGroups(items: readonly NavItem[]): NavGroups {
  const { can } = useAuth();
  const visible = items.filter(({ permission }) => permission === null || can(permission));
  return [...Map.groupBy(visible, (item) => item.group)];
}

const navClass = cn(
  "group flex h-9 items-center gap-3 rounded-md px-3 text-sm outline-none transition-colors",
  "hover:bg-sidebar-accent/60 focus-visible:ring-2 focus-visible:ring-sidebar-primary",
);
const navIconClass = "size-4 text-sidebar-muted group-aria-[current=page]:text-sidebar-primary";

function Nav({ groups, onNavigate }: { groups: NavGroups; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-1 flex-col gap-6 overflow-y-auto">
      {groups.map(([group, items]) => (
        <div key={group} className="flex flex-col gap-0.5">
          <div className="px-3 pb-1.5 text-sidebar-muted text-xs">{group}</div>
          {items.map((item) => {
            const { title, icon: Icon } = item;
            if ("href" in item) {
              return (
                <a
                  key={item.href}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  onClick={onNavigate}
                  className={navClass}
                >
                  <Icon className={navIconClass} />
                  {title}
                  <ExternalLink className="ml-auto size-3.5 text-sidebar-muted" />
                </a>
              );
            }
            return (
              <RouterLink
                key={item.path}
                to={item.path}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(navClass, isActive && "bg-sidebar-accent font-medium")
                }
              >
                <Icon className={navIconClass} />
                {title}
              </RouterLink>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function Account(props: { onLogout: () => void; Items: ComponentType | undefined }) {
  const { onLogout, Items } = props;
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const t = messages();
  const themes: { value: Theme; label: string }[] = [
    { value: "system", label: t.themeSystem },
    { value: "light", label: t.themeLight },
    { value: "dark", label: t.themeDark },
  ];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-3 rounded-md p-2 text-left outline-none transition-colors hover:bg-sidebar-accent/60 focus-visible:ring-2 focus-visible:ring-sidebar-primary data-[state=open]:bg-sidebar-accent">
        <Avatar>
          <AvatarFallback className="bg-sidebar-primary font-medium text-sidebar">
            {user?.username.slice(0, 1).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium text-sm">{user?.username}</span>
          <span className="block truncate text-sidebar-muted text-xs">
            {user?.roles.join(", ") || t.noRoles}
          </span>
        </span>
        <ChevronsUpDown className="size-4 text-sidebar-muted" />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" className="w-(--radix-dropdown-menu-trigger-width)">
        {Items && (
          <>
            <Items />
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuLabel className="text-muted-foreground text-xs">{t.theme}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme} onValueChange={(value) => setTheme(value as Theme)}>
          {themes.map(({ value, label }) => (
            <DropdownMenuRadioItem key={value} value={value}>
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onLogout}>
          <LogOut />
          {t.logout}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent);

/** The state of the page search, which ⌘K or Ctrl+K opens from everywhere. */
function useCommandMenu() {
  const [open, setOpen] = useState(false);
  /** The menu stays mounted from its first use on, so that it can fade out. */
  const [used, setUsed] = useState(false);
  if (open && !used) setUsed(true);
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== "k" || !(isMac ? event.metaKey : event.ctrlKey)) return;
      event.preventDefault();
      setOpen((current) => !current);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  return { open, setOpen, used };
}

/** The frame around every page: navigation at the side, in a sheet on narrow screens. */
export function AppShell({ title, logo, items, slots = {}, onLogout }: ShellProps) {
  const { AccountMenu, Sidebar, Tools } = slots;
  const t = messages();
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const groups = useNavGroups(items);
  const command = useCommandMenu();
  return (
    <div className="flex h-dvh flex-col md:flex-row">
      <aside className="hidden w-60 shrink-0 flex-col gap-6 bg-sidebar p-3 text-sidebar-foreground md:flex">
        <div className="flex items-center gap-2 pt-2 pl-2">
          <Brand title={title} logo={logo} />
          {Tools && (
            <div className="ml-auto flex shrink-0">
              <Tools />
            </div>
          )}
        </div>
        <button
          type="button"
          className="-my-2 flex h-9 items-center gap-3 rounded-md border border-sidebar-border px-3 text-sidebar-muted text-sm outline-none transition-colors hover:bg-sidebar-accent/60 focus-visible:ring-2 focus-visible:ring-sidebar-primary"
          onClick={() => command.setOpen(true)}
        >
          <Search className="size-4" />
          {t.goTo}
          <kbd className="ml-auto font-sans text-xs">{isMac ? "⌘K" : "Ctrl K"}</kbd>
        </button>
        {Sidebar && <Sidebar />}
        <Nav groups={groups} />
        <Account onLogout={onLogout} Items={AccountMenu} />
      </aside>
      <header className="flex h-14 shrink-0 items-center gap-2 bg-sidebar px-3 text-sidebar-foreground md:hidden">
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="hover:bg-sidebar-accent hover:text-sidebar-foreground"
              aria-label={t.openMenu}
            >
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent
            side="left"
            closeLabel={t.close}
            className="w-64 gap-6 border-sidebar-border bg-sidebar p-3 text-sidebar-foreground"
          >
            <SheetTitle className="px-2 pt-2 text-base text-sidebar-foreground">
              <Brand title={title} logo={logo} />
            </SheetTitle>
            <SheetDescription className="sr-only">{t.navigation}</SheetDescription>
            {Sidebar && <Sidebar />}
            <Nav groups={groups} onNavigate={() => setMenuOpen(false)} />
            <Account onLogout={onLogout} Items={AccountMenu} />
          </SheetContent>
        </Sheet>
        <Brand title={title} logo={logo} />
        <div className="ml-auto flex shrink-0 items-center">
          {Tools && <Tools />}
          <Button
            variant="ghost"
            size="icon"
            className="hover:bg-sidebar-accent hover:text-sidebar-foreground"
            aria-label={t.goToPage}
            onClick={() => command.setOpen(true)}
          >
            <Search />
          </Button>
        </div>
      </header>
      {command.used && (
        <Suspense>
          <CommandMenu groups={groups} open={command.open} onOpenChange={command.setOpen} />
        </Suspense>
      )}
      {/*
        The key makes every page start at the top and with a state of its own. Relative keeps visually hidden
        inputs, which are absolute, from making the document taller than the screen.
      */}
      <main key={pathname} className="relative min-h-0 min-w-0 flex-1 overflow-auto p-4 md:p-8">
        <AppTitle value={title}>
          <Outlet />
        </AppTitle>
      </main>
    </div>
  );
}

/** A page's heading, with its main actions at the right. It also names the browser tab. */
export function PageHeader(props: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  usePageTitle(props.title);
  return (
    <div className="mb-6 flex flex-wrap items-center gap-x-2 gap-y-4">
      <div className="mr-auto min-w-0">
        <h1 className="break-words font-semibold text-2xl tracking-tight">{props.title}</h1>
        {props.description && (
          <p className="mt-1 text-muted-foreground text-sm">{props.description}</p>
        )}
      </div>
      {props.children}
    </div>
  );
}
