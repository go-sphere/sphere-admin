import { Avatar, AvatarFallback } from "@sphere/ui/avatar";
import { Button } from "@sphere/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@sphere/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@sphere/ui/sheet";
import { cn } from "@sphere/ui/utils";
import { ChevronsUpDown, LogOut, type LucideIcon, Menu } from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import { useAuth } from "./auth";
import { AppTitle, usePageTitle } from "./title";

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

function Nav({ items, onNavigate }: { items: readonly NavItem[]; onNavigate?: () => void }) {
  const { can } = useAuth();
  const visible = items.filter((item) => can(item.permission));
  const groups = [...new Set(visible.map((item) => item.group))];
  return (
    <nav className="flex flex-1 flex-col gap-6 overflow-y-auto">
      {groups.map((group) => (
        <div key={group} className="flex flex-col gap-0.5">
          <div className="px-3 pb-1.5 text-sidebar-muted text-xs">{group}</div>
          {visible
            .filter((item) => item.group === group)
            .map(({ path, title, icon: Icon }) => (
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

function Account({ onLogout }: { onLogout: () => void }) {
  const { user } = useAuth();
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
        <DropdownMenuItem onSelect={onLogout}>
          <LogOut />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The frame around every page: navigation at the side, in a sheet on narrow screens. */
export function AppShell({ title, logo, items, onLogout }: ShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  return (
    <div className="flex h-dvh flex-col md:flex-row">
      <aside className="hidden w-60 shrink-0 flex-col gap-6 bg-sidebar p-3 text-sidebar-foreground md:flex">
        <div className="px-2 pt-2">
          <Brand title={title} logo={logo} />
        </div>
        <Nav items={items} />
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
            <Nav items={items} onNavigate={() => setMenuOpen(false)} />
            <Account onLogout={onLogout} />
          </SheetContent>
        </Sheet>
        <Brand title={title} logo={logo} />
      </header>
      {/* The key makes every page start at the top and with a state of its own. */}
      <main key={pathname} className="min-h-0 min-w-0 flex-1 overflow-auto p-4 md:p-8">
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
