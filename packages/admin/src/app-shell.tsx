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
import { ChevronsUpDown, LogOut, type LucideIcon, Menu, Search } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import { useAuth } from "./auth";
import { type Theme, useTheme } from "./theme";
import { AppTitle, usePageTitle } from "./title";

const CommandMenu = lazy(async () => ({ default: (await import("./command-menu")).CommandMenu }));

export interface NavItem {
  path: string;
  title: string;
  icon: LucideIcon;
  permission: string;
  /** The heading above the item. Items of one group follow each other. */
  group: string;
}

interface ShellProps {
  title: string;
  /** The URL of a square image. */
  logo: string;
  items: readonly NavItem[];
  onLogout: () => void;
}

function Brand({ title, logo }: { title: string; logo: string }) {
  return (
    <span className="flex items-center gap-3 font-semibold">
      <img src={logo} alt="" className="size-8" />
      {title}
    </span>
  );
}

type NavGroups = (readonly [group: string, items: NavItem[]])[];

/** The items the user may open, under their headings. */
function useNavGroups(items: readonly NavItem[]): NavGroups {
  const { can } = useAuth();
  const visible = items.filter((item) => can(item.permission));
  return [...Map.groupBy(visible, (item) => item.group)];
}

function Nav({ groups, onNavigate }: { groups: NavGroups; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-1 flex-col gap-6 overflow-y-auto">
      {groups.map(([group, items]) => (
        <div key={group} className="flex flex-col gap-0.5">
          <div className="px-3 pb-1.5 text-sidebar-muted text-xs">{group}</div>
          {items.map(({ path, title, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  "group flex h-9 items-center gap-3 rounded-md px-3 text-sm outline-none transition-colors",
                  "hover:bg-sidebar-accent/60 focus-visible:ring-2 focus-visible:ring-sidebar-primary",
                  isActive && "bg-sidebar-accent font-medium",
                )
              }
            >
              <Icon className="size-4 text-sidebar-muted group-aria-[current=page]:text-sidebar-primary" />
              {title}
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );
}

const themes: { value: Theme; label: string }[] = [
  { value: "system", label: "Like the system" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

function Account({ onLogout }: { onLogout: () => void }) {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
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
            {user?.roles.join(", ") || "No roles"}
          </span>
        </span>
        <ChevronsUpDown className="size-4 text-sidebar-muted" />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" className="w-(--radix-dropdown-menu-trigger-width)">
        <DropdownMenuLabel className="text-muted-foreground text-xs">Theme</DropdownMenuLabel>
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
          Log out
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
export function AppShell({ title, logo, items, onLogout }: ShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const groups = useNavGroups(items);
  const command = useCommandMenu();
  return (
    <div className="flex h-dvh flex-col md:flex-row">
      <aside className="hidden w-60 shrink-0 flex-col gap-6 bg-sidebar p-3 text-sidebar-foreground md:flex">
        <div className="px-2 pt-2">
          <Brand title={title} logo={logo} />
        </div>
        <button
          type="button"
          className="-my-2 flex h-9 items-center gap-3 rounded-md border border-sidebar-border px-3 text-sidebar-muted text-sm outline-none transition-colors hover:bg-sidebar-accent/60 focus-visible:ring-2 focus-visible:ring-sidebar-primary"
          onClick={() => command.setOpen(true)}
        >
          <Search className="size-4" />
          Go to…
          <kbd className="ml-auto font-sans text-xs">{isMac ? "⌘K" : "Ctrl K"}</kbd>
        </button>
        <Nav groups={groups} />
        <Account onLogout={onLogout} />
      </aside>
      <header className="flex h-14 shrink-0 items-center gap-2 bg-sidebar px-3 text-sidebar-foreground md:hidden">
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="hover:bg-sidebar-accent hover:text-sidebar-foreground"
              aria-label="Open menu"
            >
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent
            side="left"
            className="w-64 gap-6 border-sidebar-border bg-sidebar p-3 text-sidebar-foreground"
          >
            <SheetTitle className="px-2 pt-2 text-base text-sidebar-foreground">
              <Brand title={title} logo={logo} />
            </SheetTitle>
            <SheetDescription className="sr-only">Navigation</SheetDescription>
            <Nav groups={groups} onNavigate={() => setMenuOpen(false)} />
            <Account onLogout={onLogout} />
          </SheetContent>
        </Sheet>
        <Brand title={title} logo={logo} />
        <Button
          variant="ghost"
          size="icon"
          className="ml-auto hover:bg-sidebar-accent hover:text-sidebar-foreground"
          aria-label="Go to a page"
          onClick={() => command.setOpen(true)}
        >
          <Search />
        </Button>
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
