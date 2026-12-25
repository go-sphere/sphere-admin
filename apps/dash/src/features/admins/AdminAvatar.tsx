import { Avatar, AvatarFallback, AvatarImage } from "@sphere/ui/avatar";
import type { EntpbAdmin } from "../../api";

export function AdminAvatar({ admin, className }: { admin: EntpbAdmin; className?: string }) {
  return (
    <Avatar className={className}>
      <AvatarImage src={admin.avatar} alt="" />
      <AvatarFallback className="bg-secondary font-medium text-secondary-foreground">
        {admin.username?.slice(0, 1).toUpperCase()}
      </AvatarFallback>
    </Avatar>
  );
}
