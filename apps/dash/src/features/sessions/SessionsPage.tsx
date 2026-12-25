import {
  type Column,
  ConfirmButton,
  DataTable,
  EmptyState,
  formatTime,
  PageHeader,
  usePagedList,
} from "@sphere/admin";
import { decodeJwt, unwrap } from "@sphere/client";
import { Badge } from "@sphere/ui/badge";
import { useQueryClient } from "@tanstack/react-query";
import { KeyRound, Monitor, Smartphone } from "lucide-react";
import { api, type EntpbAdminSession, logout, sessionStore } from "../../api";
import { describeDevice } from "./device";

/** The uid of a refresh token is the ID of its session. */
function currentSessionId(): number | undefined {
  const session = sessionStore.get();
  return session ? decodeJwt(session.refreshToken).uid : undefined;
}

/** The caller's own sessions. The API does not list those of other admins. */
export function SessionsPage() {
  const queryClient = useQueryClient();
  const list = usePagedList(["admin-sessions"], async (params) => {
    const { admin_sessions, total_size } = await unwrap(api.adminSessionListList(params));
    return { rows: admin_sessions, total: total_size };
  });

  /** Not for the current session, which has to log out. */
  async function revokeAll(sessions: EntpbAdminSession[]) {
    // Ends the others even when one fails, and shows in the list which are left.
    const results = await Promise.allSettled(
      sessions.map(({ id = 0 }) => unwrap(api.adminSessionDeleteDelete(id))),
    );
    await queryClient.invalidateQueries({ queryKey: ["admin-sessions"] });
    const failed = results.find((result) => result.status === "rejected");
    if (failed) throw failed.reason;
  }

  async function revoke(id: number) {
    // Logging out also deletes the cookie, which revoking the session alone does not.
    if (id === currentSessionId()) return logout();
    await unwrap(api.adminSessionDeleteDelete(id));
    await queryClient.invalidateQueries({ queryKey: ["admin-sessions"] });
  }

  const current = currentSessionId();
  const columns: Column<EntpbAdminSession>[] = [
    {
      header: "Device",
      className: "max-w-80",
      cell: ({ device_info: userAgent = "", ip_address }) => (
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
            {/Mobile|Android/.test(userAgent) ? (
              <Smartphone className="size-4" />
            ) : (
              <Monitor className="size-4" />
            )}
          </span>
          <div className="min-w-0">
            <div className="truncate font-medium" title={userAgent}>
              {describeDevice(userAgent) || "Unknown device"}
            </div>
            <div className="text-muted-foreground text-xs tabular-nums">{ip_address}</div>
          </div>
        </div>
      ),
    },
    {
      header: "Status",
      cell: (session) => {
        if (session.is_revoked) return <Badge variant="outline">Ended</Badge>;
        if (session.id === current) return <Badge>This session</Badge>;
        return <Badge variant="success">Active</Badge>;
      },
    },
    {
      header: "Started",
      className: "text-muted-foreground tabular-nums",
      cell: (session) => formatTime(session.created_at),
    },
    {
      header: "Expires",
      className: "text-muted-foreground tabular-nums",
      cell: (session) => formatTime(session.expires),
    },
    {
      header: "Actions",
      className: "text-right",
      cell: (session) =>
        !session.is_revoked && (
          <ConfirmButton
            variant="outline"
            size="sm"
            title={session.id === current ? "Log out here?" : "End this session?"}
            description="The device keeps access until its current token expires, within an hour."
            onConfirm={() => revoke(session.id ?? 0)}
          >
            {session.id === current ? "Log out" : "End"}
          </ConfirmButton>
        ),
    },
  ];

  return (
    <>
      <PageHeader
        title="My sessions"
        description="Every token refresh ends a session and starts the next one."
      />
      <DataTable
        {...list}
        columns={columns}
        rowKey={(session) => session.id ?? 0}
        selectable={(session) => !session.is_revoked && session.id !== current}
        bulkActions={(sessions) => (
          <ConfirmButton
            variant="outline"
            size="sm"
            title={`End ${sessions.length === 1 ? "this session" : `${sessions.length} sessions`}?`}
            description="The devices keep access until their current token expires, within an hour."
            onConfirm={() => revokeAll(sessions)}
          >
            End
          </ConfirmButton>
        )}
        empty={<EmptyState icon={KeyRound} title="No sessions" />}
      />
    </>
  );
}
