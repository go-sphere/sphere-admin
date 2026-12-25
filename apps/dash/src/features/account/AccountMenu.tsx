import { DropdownMenuItem } from "@sphere/ui/dropdown-menu";
import { CircleUser } from "lucide-react";
import { Link } from "react-router";

/** What the account menu has above the theme. */
export function AccountMenu() {
  return (
    <DropdownMenuItem asChild>
      <Link to="/account">
        <CircleUser />
        My account
      </Link>
    </DropdownMenuItem>
  );
}
