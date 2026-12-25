import { IconButton, type ShellSlots } from "@sphere/admin";
import { DropdownMenuItem } from "@sphere/ui/dropdown-menu";
import { Bell, FileText } from "lucide-react";
import { Link } from "react-router";
import { toast } from "sonner";
import { WorkspaceSelect } from "./workspace";

export const slots: ShellSlots = {
  Sidebar: WorkspaceSelect,
  Tools: () => (
    <IconButton
      label="Notifications"
      icon={Bell}
      className="hover:bg-sidebar-accent hover:text-sidebar-foreground"
      onClick={() => toast("There is nothing new")}
    />
  ),
  AccountMenu: () => (
    <DropdownMenuItem asChild>
      <Link to="/terms">
        <FileText />
        Terms of use
      </Link>
    </DropdownMenuItem>
  ),
};
