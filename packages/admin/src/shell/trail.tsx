import { ChevronRight } from "lucide-react";
import { createContext, type ReactNode, useContext, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router";
import { listPath } from "../list/pagination";
import { messages } from "../locale";
import { isWithin, type NavItem } from "./nav";

/** A page above the current one. Without an address it is only a name. */
export interface Crumb {
  title: string;
  to?: string;
}

/** The list of crumbs, to which the page adds its own. */
const TrailElement = createContext<HTMLElement | null>(null);

/** The menu entry that the address is below, after its folder. Nothing on the page of the entry itself. */
function crumbsOf(items: readonly NavItem[], address: string): Crumb[] {
  const found = items
    .flatMap((item) =>
      ("pages" in item ? item.pages : [item]).flatMap((entry) =>
        "path" in entry && isWithin(address, entry.path)
          ? [{ folder: "pages" in item ? item.title : undefined, entry }]
          : [],
      ),
    )
    .sort((a, b) => b.entry.path.length - a.entry.path.length)[0];
  if (!found || found.entry.path === address) return [];
  const { folder, entry } = found;
  return [...(folder ? [{ title: folder }] : []), { title: entry.title, to: entry.path }];
}

/** The way from the menu to the page, above it. The names after the menu entry come from PageHeader. */
export function Trail({ items, children }: { items: readonly NavItem[]; children: ReactNode }) {
  const { pathname } = useLocation();
  const [element, setElement] = useState<HTMLElement | null>(null);
  const crumbs = crumbsOf(items, pathname);
  return (
    <TrailElement value={element}>
      {crumbs.length > 0 && (
        <nav aria-label={messages().breadcrumb} className="mb-3 text-muted-foreground text-sm">
          <ol ref={setElement} className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
            {crumbs.map((crumb, index) => (
              <TrailItem key={crumb.title} crumb={crumb} first={index === 0} />
            ))}
          </ol>
        </nav>
      )}
      {children}
    </TrailElement>
  );
}

/** Adds the pages between the menu entry and the current one, and the current one. */
export function PageCrumbs({ parents, title }: { parents: readonly Crumb[]; title: string }) {
  const element = useContext(TrailElement);
  if (!element) return null;
  return createPortal(
    <>
      {parents.map((crumb) => (
        <TrailItem key={crumb.to ?? crumb.title} crumb={crumb} />
      ))}
      <TrailItem crumb={{ title }} current />
    </>,
    element,
  );
}

function TrailItem(props: { crumb: Crumb; first?: boolean; current?: boolean }) {
  const { crumb, first = false, current = false } = props;
  return (
    <li className="flex min-w-0 items-center gap-1.5" aria-current={current ? "page" : undefined}>
      {!first && <ChevronRight className="size-3.5 shrink-0" />}
      {crumb.to === undefined ? (
        <span className="max-w-64 truncate">{crumb.title}</span>
      ) : (
        <Link
          // A list opens at the page number and with the filters the user left it with.
          to={listPath(crumb.to)}
          className="max-w-64 truncate rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          {crumb.title}
        </Link>
      )}
    </li>
  );
}
