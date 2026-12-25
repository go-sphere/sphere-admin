import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@sphere/ui/dropdown-menu";
import { cn } from "@sphere/ui/utils";
import { ChevronRight, ExternalLink, type LucideIcon } from "lucide-react";
import { type ComponentProps, type ReactNode, useState } from "react";
import { NavLink as RouterLink, useLocation } from "react-router";
import { messages } from "../locale";
import { Hint } from "../parts/icon-button";
import { useAuthState } from "./auth";

interface Entry {
  title: string;
  /** Who sees it. Null means everyone who is logged in. */
  permission: string | null;
}

/** What an entry at the top level has besides. */
export interface Placed {
  icon: LucideIcon;
  /** The heading above the item. Items of one group follow each other. */
  group: string;
}

/** A page of this app, in a folder of the menu. */
export interface NavSubpage extends Entry {
  path: string;
  /** False leaves it out of the menu, for a page that something else leads to. The page search has it. */
  menu?: boolean;
}

/** Another website, which opens in a new tab, in a folder of the menu. */
export interface NavSublink extends Entry {
  href: string;
}

export interface NavPage extends NavSubpage, Placed {}
export interface NavLink extends NavSublink, Placed {}

/** Pages under one entry that opens and closes. It has no page of its own. */
export interface NavFolder extends Placed {
  title: string;
  pages: readonly (NavSubpage | NavSublink)[];
}

export type NavItem = NavPage | NavLink | NavFolder;

/** The items the user may open. A folder without any is left out. */
export function useVisibleItems(items: readonly NavItem[]): NavItem[] {
  const { can, waiting } = useAuthState();
  if (waiting) return [];
  return choose(items, ({ permission }) => permission === null || can(permission));
}

export function inMenu(items: readonly NavItem[]): NavItem[] {
  return choose(items, (entry) => !("path" in entry) || entry.menu !== false);
}

function choose(items: readonly NavItem[], keep: (entry: NavSubpage | NavSublink) => boolean) {
  return items.flatMap((item): NavItem[] => {
    if (!("pages" in item)) return keep(item) ? [item] : [];
    const pages = item.pages.filter(keep);
    return pages.length > 0 ? [{ ...item, pages }] : [];
  });
}

/** Whether the address is the page at path or one below it. */
export const isWithin = (address: string, path: string) =>
  address === path || address.startsWith(`${path}/`);

const itemClass = cn(
  "group flex h-9 shrink-0 items-center gap-3 rounded-md px-3 text-left text-sm outline-none transition-colors",
  "hover:bg-sidebar-accent/60 focus-visible:ring-2 focus-visible:ring-sidebar-primary",
);
const collapsedClass = "justify-center px-0";
const iconClass = "size-4 shrink-0 text-sidebar-muted";
const activeIconClass = "group-aria-[current=page]:text-sidebar-primary";

/** A button that looks like an item of the menu. Collapsed, its label is a tooltip. */
export function SideButton(
  props: ComponentProps<"button"> & {
    icon: LucideIcon;
    label: string;
    collapsed: boolean;
  },
) {
  const { icon: Icon, label, collapsed, className, children, ...button } = props;
  return (
    <Hint text={collapsed ? label : undefined} side="right">
      <button
        type="button"
        aria-label={collapsed ? label : undefined}
        className={cn(itemClass, "text-sidebar-muted", className, collapsed && collapsedClass)}
        {...button}
      >
        <Icon className={iconClass} />
        {!collapsed && label}
        {!collapsed && children}
      </button>
    </Hint>
  );
}

/** The menu, under its headings. Collapsed it is only icons, and a folder opens beside them. */
export function Nav(props: {
  items: readonly NavItem[];
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const { items, collapsed = false, onNavigate } = props;
  const groups = [...Map.groupBy(items, (item) => item.group)];
  return (
    <nav
      aria-label={messages().navigation}
      className={cn("flex flex-1 flex-col overflow-y-auto", collapsed ? "gap-3" : "gap-6")}
    >
      {groups.map(([group, entries]) => (
        <div
          key={group}
          className={cn(
            "flex flex-col gap-0.5",
            collapsed && "border-sidebar-border not-first:border-t not-first:pt-3",
          )}
        >
          <div className={collapsed ? "sr-only" : "px-3 pb-1.5 text-sidebar-muted text-xs"}>
            {group}
          </div>
          {entries.map((item) => {
            if ("pages" in item) {
              return collapsed ? (
                <FolderMenu key={item.title} folder={item} />
              ) : (
                <Folder key={item.title} folder={item} onNavigate={onNavigate} />
              );
            }
            const { title, icon: Icon } = item;
            return (
              <Hint key={title} text={collapsed ? title : undefined} side="right">
                <EntryLink
                  entry={item}
                  onClick={onNavigate}
                  className={cn(
                    itemClass,
                    "aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-medium",
                    collapsed && collapsedClass,
                  )}
                >
                  <Icon className={cn(iconClass, activeIconClass)} />
                  <span className={collapsed ? "sr-only" : "truncate"}>{title}</span>
                  {!collapsed && <LinkMark entry={item} />}
                </EntryLink>
              </Hint>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function EntryLink(
  props: Omit<ComponentProps<"a">, "href" | "className"> & {
    entry: NavSubpage | NavSublink;
    className?: string;
    children: ReactNode;
  },
) {
  const { entry, ...link } = props;
  if ("href" in entry) return <a href={entry.href} target="_blank" rel="noreferrer" {...link} />;
  return <RouterLink to={entry.path} {...link} />;
}

function LinkMark({ entry }: { entry: NavSubpage | NavSublink }) {
  return (
    "href" in entry && <ExternalLink className="ml-auto size-3.5 shrink-0 text-sidebar-muted" />
  );
}

function useHasCurrentPage(folder: NavFolder): boolean {
  const { pathname } = useLocation();
  return folder.pages.some((entry) => "path" in entry && isWithin(pathname, entry.path));
}

/** It opens when the user comes to one of its pages, and otherwise with a click. */
function Folder({ folder, onNavigate }: { folder: NavFolder; onNavigate?: () => void }) {
  const current = useHasCurrentPage(folder);
  const [open, setOpen] = useState(current);
  const [wasCurrent, setWasCurrent] = useState(current);
  if (current !== wasCurrent) {
    setWasCurrent(current);
    if (current) setOpen(true);
  }
  const { title, icon: Icon } = folder;
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        className={cn(itemClass, current && "font-medium")}
        onClick={() => setOpen(!open)}
      >
        <Icon className={cn(iconClass, current && "text-sidebar-primary")} />
        <span className="truncate">{title}</span>
        <ChevronRight
          className={cn(
            "ml-auto size-4 shrink-0 text-sidebar-muted transition-transform",
            open && "rotate-90",
          )}
        />
      </button>
      {open &&
        folder.pages.map((entry) => (
          <EntryLink
            key={entry.title}
            entry={entry}
            onClick={onNavigate}
            className={cn(
              itemClass,
              "pl-10 aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-medium",
            )}
          >
            <span className="truncate">{entry.title}</span>
            <LinkMark entry={entry} />
          </EntryLink>
        ))}
    </>
  );
}

function FolderMenu({ folder }: { folder: NavFolder }) {
  const current = useHasCurrentPage(folder);
  const { title, icon: Icon } = folder;
  return (
    <DropdownMenu>
      <Hint text={title} side="right">
        <DropdownMenuTrigger
          aria-label={title}
          className={cn(
            itemClass,
            collapsedClass,
            "data-[state=open]:bg-sidebar-accent",
            current && "bg-sidebar-accent",
          )}
        >
          <Icon className={cn(iconClass, current && "text-sidebar-primary")} />
        </DropdownMenuTrigger>
      </Hint>
      <DropdownMenuContent side="right" align="start" className="min-w-44">
        <DropdownMenuLabel className="text-muted-foreground text-xs">{title}</DropdownMenuLabel>
        {folder.pages.map((entry) => (
          <DropdownMenuItem key={entry.title} asChild>
            <EntryLink entry={entry} className="aria-[current=page]:font-medium">
              {entry.title}
              {"href" in entry && <ExternalLink className="ml-auto" />}
            </EntryLink>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
