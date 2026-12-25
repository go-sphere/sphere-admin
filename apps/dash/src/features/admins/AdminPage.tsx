import {
  BackLink,
  ConfirmButton,
  Facts,
  formatTime,
  PageHeader,
  Panel,
  QueryView,
  useAuth,
  useListPath,
} from "@sphere/admin";
import { unwrap } from "@sphere/client";
import { Badge } from "@sphere/ui/badge";
import { Button } from "@sphere/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import { api } from "../../api";
import { AdminAvatar } from "./AdminAvatar";
import { useAdmin } from "./useAdmin";

/** One admin. What belongs to the account, such as its activity, becomes another Panel here. */
export function AdminPage() {
  const id = Number(useParams().id);
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const list = useListPath("/admins");
  const query = useAdmin(id);

  async function remove() {
    await unwrap(api.adminDeleteDelete(id));
    // Drops the cached lists, which still contain it, but not this page's query, which would reload.
    queryClient.removeQueries({ queryKey: ["admins"], type: "inactive" });
    await navigate(list, { replace: true });
  }

  return (
    <>
      <BackLink to={list}>Admins</BackLink>
      <QueryView query={query}>
        {(admin) => (
          <>
            <div className="flex items-start gap-4">
              <AdminAvatar admin={admin} className="size-14" />
              <div className="min-w-0 flex-1">
                <PageHeader title={admin.username ?? ""} description={admin.nickname}>
                  <ConfirmButton
                    variant="outline"
                    // The server refuses to delete the caller.
                    disabled={id === user?.id}
                    title={`Delete ${admin.username}?`}
                    description="The account is removed and all its sessions end."
                    onConfirm={remove}
                  >
                    <Trash2 />
                    Delete
                  </ConfirmButton>
                  <Button asChild>
                    <Link to={`/admins/${id}/edit`} state={{ list }}>
                      <Pencil />
                      Edit
                    </Link>
                  </Button>
                </PageHeader>
              </div>
            </div>
            <Panel title="Account">
              <Facts
                items={[
                  { label: "Username", value: admin.username },
                  { label: "Nickname", value: admin.nickname || "—" },
                  { label: "ID", value: id },
                  {
                    label: "Roles",
                    value: (
                      <span className="flex flex-wrap gap-1">
                        {admin.roles?.map((role) => (
                          <Badge key={role} variant="secondary">
                            {role}
                          </Badge>
                        )) ?? "None"}
                      </span>
                    ),
                  },
                  { label: "Created", value: formatTime(admin.created_at) },
                  { label: "Updated", value: formatTime(admin.updated_at) },
                ]}
              />
            </Panel>
          </>
        )}
      </QueryView>
    </>
  );
}
