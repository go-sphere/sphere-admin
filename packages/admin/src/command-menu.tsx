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
import { messages } from "./locale";

/** Finds a page by its name. AppShell loads it when it is first opened. */
export function CommandMenu(props: {
  groups: readonly (readonly [group: string, items: readonly NavItem[]])[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { groups, open, onOpenChange } = props;
  const navigate = useNavigate();
  const t = messages();
  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t.goToPage}
      description={t.searchPages}
      showCloseButton={false}
      className="top-[20%] translate-y-0"
    >
      <CommandInput placeholder={t.goTo} />
      <CommandList>
        <CommandEmpty>{t.noPageFound}</CommandEmpty>
        {groups.map(([group, items]) => (
          <CommandGroup key={group} heading={group}>
            {items.map((item) => {
              const { title, icon: Icon } = item;
              const address = "href" in item ? item.href : item.path;
              return (
                <CommandItem
                  key={address}
                  value={`${title} ${address}`}
                  onSelect={() => {
                    onOpenChange(false);
                    if ("href" in item) window.open(item.href, "_blank", "noreferrer");
                    else navigate(item.path);
                  }}
                >
                  <Icon />
                  {title}
                </CommandItem>
              );
            })}
          </CommandGroup>
        ))}
      </CommandList>
    </CommandDialog>
  );
}
