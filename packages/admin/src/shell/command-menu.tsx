import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@sphere/ui/command";
import { useNavigate } from "react-router";
import { messages } from "../locale";
import type { NavItem } from "./nav";
import { themeOptions, useTheme } from "./theme";

/** Finds a page by its name, and changes the theme. AppShell loads it when it is first opened. */
export function CommandMenu(props: {
  items: readonly NavItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { items, open, onOpenChange } = props;
  const navigate = useNavigate();
  const { setTheme } = useTheme();
  const t = messages();
  const entries = items.flatMap((item) => {
    const { icon, group } = item;
    if (!("pages" in item)) return [{ entry: item, icon, group, folder: "" }];
    return item.pages.map((entry) => ({ entry, icon, group, folder: item.title }));
  });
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
        {[...Map.groupBy(entries, ({ group }) => group)].map(([group, found]) => (
          <CommandGroup key={group} heading={group}>
            {found.map(({ entry, icon: Icon, folder }) => {
              const address = "href" in entry ? entry.href : entry.path;
              return (
                <CommandItem
                  key={address}
                  value={`${folder} ${entry.title} ${address}`}
                  onSelect={() => {
                    onOpenChange(false);
                    if ("href" in entry) window.open(entry.href, "_blank", "noreferrer");
                    else navigate(entry.path);
                  }}
                >
                  <Icon />
                  {entry.title}
                  {folder && <span className="text-muted-foreground">{folder}</span>}
                </CommandItem>
              );
            })}
          </CommandGroup>
        ))}
        <CommandGroup heading={t.theme}>
          {themeOptions().map(({ value, label, icon: Icon }) => (
            <CommandItem
              key={value}
              value={`${t.theme} ${label}`}
              onSelect={() => {
                onOpenChange(false);
                setTheme(value);
              }}
            >
              <Icon />
              {label}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
