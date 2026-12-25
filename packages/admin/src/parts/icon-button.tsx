import { Button } from "@sphere/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@sphere/ui/tooltip";
import type { LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { Link } from "react-router";

/** Names a control on hover and on focus. The control still needs an aria-label of its own. */
export function Hint(props: {
  text: string | undefined;
  side?: ComponentProps<typeof TooltipContent>["side"];
  children: ReactNode;
}) {
  const { text, side, children } = props;
  if (!text) return children;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side={side}>{text}</TooltipContent>
    </Tooltip>
  );
}

/** A button, or with `to` a link, that is only an icon. The label is its tooltip and its name. */
export function IconButton({
  label,
  icon: Icon,
  to,
  ...button
}: Omit<ComponentProps<typeof Button>, "children" | "asChild" | "aria-label"> & {
  label: string;
  icon: LucideIcon;
  to?: string;
}) {
  const shared = { variant: "ghost", size: "icon", "aria-label": label, ...button } as const;
  return (
    <Hint text={label}>
      {to === undefined ? (
        <Button type="button" {...shared}>
          <Icon />
        </Button>
      ) : (
        <Button asChild {...shared}>
          <Link to={to}>
            <Icon />
          </Link>
        </Button>
      )}
    </Hint>
  );
}
