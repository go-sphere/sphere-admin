import { Badge } from "@sphere/ui/badge";
import type { TailStatus } from "./useLogTail";

const statusLabel: Record<TailStatus, string> = {
  connecting: "Connecting",
  live: "Live",
  reconnecting: "Reconnecting",
  stopped: "Stopped",
};

export function TailBadge({ status }: { status: TailStatus }) {
  return (
    <Badge variant={status === "live" ? "success" : "outline"} role="status" className="h-6">
      {status === "live" && <span className="size-1.5 rounded-full bg-success" />}
      {statusLabel[status]}
    </Badge>
  );
}
