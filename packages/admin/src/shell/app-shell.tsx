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
import { ChevronsUpDown, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Search } from "lucide-react";
import {
  type ComponentType,
  lazy,
  type ReactNode,
  Suspense,
  useEffect,
  useRef,
  useState,
} from "react";
import { Outlet, useLocation, useNavigation } from "react-router";
import { messages } from "../locale";
import { LoadFailed, PageSkeleton } from "../parts/detail";
import { useAuth, useAuthState } from "./auth";
import { inMenu, Nav, type NavItem, SideButton, useVisibleItems } from "./nav";
import { type Theme, themeOptions, useTheme } from "./theme";
import { AppTitle, usePageTitle } from "./title";
import { type Crumb, PageCrumbs, Trail } from "./trail";

const CommandMenu = lazy(async () => ({ default: (await import("./command-menu")).CommandMenu }));

/** Room in the frame for what only one project has. Each part can use hooks, such as useAuth. */
export interface ShellSlots {
  /** DropdownMenuItems of @sphere/ui/dropdown-menu, at the top of the account menu. */
  AccountMenu?: ComponentType;
  /**
   * Above the menu, such as the choice of a tenant. In the sheet on a narrow screen. While the user has
   * the sidebar collapsed there is room for an icon of 40 px: show one, or nothing.
   */
  Sidebar?: ComponentType<{ collapsed: boolean }>;
  /**
   * One or two icon buttons, such as notifications: beside the title or, collapsed, below it, or in the
   * header of a narrow screen. It is mounted in both places, of which one is hidden, so keep its state in a query.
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

const COLLAPSED_KEY = "sphere-sidebar-collapsed";

/** Whether the sidebar is only icons. The browser remembers the choice. */
function useCollapsed() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSED_KEY) !== null);
  function toggle() {
    if (collapsed) localStorage.removeItem(COLLAPSED_KEY);
    else localStorage.setItem(COLLAPSED_KEY, "1");
    setCollapsed(!collapsed);
  }
  return { collapsed, toggle };
}

function Brand(props: { title: string; logo: string; collapsed?: boolean }) {
  const { title, logo, collapsed } = props;
  if (collapsed) return <img src={logo} alt={title} className="size-8" />;
  return (
    <span className="flex min-w-0 items-center gap-3 font-semibold">
      <img src={logo} alt="" className="size-8" />
      <span className="truncate">{title}</span>
    </span>
  );
}

function Account(props: {
  onLogout: () => void;
  Items: ComponentType | undefined;
  collapsed?: boolean;
}) {
  const { onLogout, Items, collapsed = false } = props;
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const t = messages();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={collapsed ? user?.username : undefined}
        className={cn(
          "flex items-center gap-3 rounded-md p-2 text-left outline-none transition-colors hover:bg-sidebar-accent/60 focus-visible:ring-2 focus-visible:ring-sidebar-primary data-[state=open]:bg-sidebar-accent",
          collapsed && "justify-center p-1",
        )}
      >
        <Avatar>
          <AvatarFallback className="bg-sidebar-primary font-medium text-sidebar">
            {user?.username.slice(0, 1).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-sm">{user?.username}</span>
              <span className="block truncate text-sidebar-muted text-xs">
                {user?.roles.join(", ") || t.noRoles}
              </span>
            </span>
            <ChevronsUpDown className="size-4 text-sidebar-muted" />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={collapsed ? "right" : "top"}
        align="end"
        className="w-(--radix-dropdown-menu-trigger-width) min-w-52"
      >
        {Items && (
          <>
            <Items />
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuLabel className="text-muted-foreground text-xs">{t.theme}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme} onValueChange={(value) => setTheme(value as Theme)}>
          {themeOptions().map(({ value, label }) => (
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

/** A line at the top while the next page loads. It waits a moment, so that a fast one does not flash. */
function Progress() {
  const { state } = useNavigation();
  if (state === "idle") return null;
  return (
    <div
      role="progressbar"
      aria-label={messages().loading}
      // It slows down on the way and never arrives, because nobody knows how long the page takes.
      className="fixed inset-x-0 top-0 z-50 h-0.75 origin-left scale-x-90 bg-sidebar-primary transition-transform delay-150 duration-[8s] ease-out starting:scale-x-0"
    />
  );
}

/** The frame around every page: navigation at the side, in a sheet on narrow screens. */
export function AppShell({ title, logo, items, slots = {}, onLogout }: ShellProps) {
  const { AccountMenu, Sidebar, Tools } = slots;
  const t = messages();
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const visible = useVisibleItems(items);
  const menu = inMenu(visible);
  const { collapsed, toggle } = useCollapsed();
  const command = useCommandMenu();
  const main = useRef<HTMLElement>(null);
  return (
    <div className="flex h-dvh flex-col md:flex-row">
      <Progress />
      {/* For the keyboard: out of sight until it has the focus. Not a link, since the hash is the address. */}
      <Button
        className="fixed top-3 left-3 z-50 -translate-y-20 focus:translate-y-0"
        onClick={() => main.current?.focus()}
      >
        {t.skipToPage}
      </Button>
      <aside
        className={cn(
          "hidden shrink-0 flex-col gap-6 bg-sidebar p-3 text-sidebar-foreground md:flex",
          collapsed ? "w-16" : "w-60",
        )}
      >
        <div className={cn("flex items-center gap-2 pt-2", collapsed ? "flex-col" : "pl-2")}>
          <Brand title={title} logo={logo} collapsed={collapsed} />
          {Tools && (
            <div className={cn("flex shrink-0", collapsed ? "flex-col" : "ml-auto")}>
              <Tools />
            </div>
          )}
        </div>
        <SideButton
          icon={Search}
          label={t.goTo}
          collapsed={collapsed}
          className="-my-2 border border-sidebar-border"
          onClick={() => command.setOpen(true)}
        >
          <kbd className="ml-auto font-sans text-xs">{isMac ? "⌘K" : "Ctrl K"}</kbd>
        </SideButton>
        {Sidebar && <Sidebar collapsed={collapsed} />}
        <Nav items={menu} collapsed={collapsed} />
        <div className="flex flex-col gap-2">
          <SideButton
            icon={collapsed ? PanelLeftOpen : PanelLeftClose}
            label={collapsed ? t.expandMenu : t.collapseMenu}
            collapsed={collapsed}
            onClick={toggle}
          />
          <Account onLogout={onLogout} Items={AccountMenu} collapsed={collapsed} />
        </div>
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
            {Sidebar && <Sidebar collapsed={false} />}
            <Nav items={menu} onNavigate={() => setMenuOpen(false)} />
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
          <CommandMenu items={visible} open={command.open} onOpenChange={command.setOpen} />
        </Suspense>
      )}
      {/*
        The key makes every page start at the top and with a state of its own. Relative keeps visually hidden
        inputs, which are absolute, from making the document taller than the screen. The scroll padding keeps
        what gets the focus above the pager of a DataTable, which reads --page-padding to reach the edge.
      */}
      <main
        key={pathname}
        ref={main}
        tabIndex={-1}
        className="relative min-h-0 min-w-0 flex-1 scroll-pb-16 overflow-auto p-(--page-padding) outline-none [--page-padding:--spacing(4)] md:[--page-padding:--spacing(8)]"
      >
        <AppTitle value={title}>
          <Trail items={items}>
            <Content />
          </Trail>
        </AppTitle>
      </main>
    </div>
  );
}

/** The page, once it is known what the user may open. The frame around it works before, for a logout. */
function Content() {
  const { waiting } = useAuthState();
  if (!waiting) return <Outlet />;
  if (!waiting.error) return <PageSkeleton />;
  return <LoadFailed error={waiting.error} retry={waiting.retry} />;
}

/**
 * A page's heading, with its main actions at the right. It also names the browser tab, and ends the
 * trail that AppShell shows above a page below a menu entry.
 */
export function PageHeader(props: {
  title: string;
  description?: string;
  /** The pages between the menu entry and this one, such as the record that a form edits. */
  parents?: readonly Crumb[];
  children?: ReactNode;
}) {
  usePageTitle(props.title);
  return (
    <div className="mb-6 flex flex-wrap items-center gap-x-2 gap-y-4">
      <PageCrumbs parents={props.parents ?? []} title={props.title} />
      <div className="mr-auto min-w-0">
        <h1 className="break-words font-semibold text-2xl tracking-tight">{props.title}</h1>
        {props.description && (
          <p className="mt-1 text-muted-foreground text-sm">{props.description}</p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 empty:hidden">{props.children}</div>
    </div>
  );
}
