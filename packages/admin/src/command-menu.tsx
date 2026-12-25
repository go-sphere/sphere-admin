import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@sphere/ui/command";
import { useNavigate } from "react-router";
import type { NavItem } from "./app-shell";

/** Finds a page by its name. AppShell loads it when it is first opened. */
export function CommandMenu(props: {
  groups: readonly (readonly [group: string, items: readonly NavItem[]])[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { groups, open, onOpenChange } = props;
  const navigate = useNavigate();
  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Go to a page"
      description="Type to search the pages."
      showCloseButton={false}
      className="top-[20%] translate-y-0"
    >
      <CommandInput placeholder="Go to…" />
      <CommandList>
        <CommandEmpty>No page found</CommandEmpty>
        {groups.map(([group, items]) => (
          <CommandGroup key={group} heading={group}>
            {items.map(({ path, title, icon: Icon }) => (
              <CommandItem
                key={path}
                value={`${title} ${path}`}
                onSelect={() => {
                  onOpenChange(false);
                  navigate(path);
                }}
              >
                <Icon />
                {title}
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
    </CommandDialog>
  );
}
