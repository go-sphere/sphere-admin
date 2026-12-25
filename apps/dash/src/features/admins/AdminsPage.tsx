import {
  type Column,
  ConfirmButton,
  DataTable,
  EmptyState,
  formatTime,
  PageHeader,
  RowLink,
  useAuth,
  useListPath,
  usePagination,
} from "@sphere/admin";
import { unwrap } from "@sphere/client";
import { Badge } from "@sphere/ui/badge";
import { Button } from "@sphere/ui/button";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2, Users } from "lucide-react";
import { Link } from "react-router";
import { api, type EntpbAdmin } from "../../api";
import { AdminAvatar } from "./AdminAvatar";

export function AdminsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const pagination = usePagination();
  const { page, pageSize } = pagination;
  const list = useListPath("/admins");

  const query = useQuery({
    queryKey: ["admins", page, pageSize],
    queryFn: async () => {
      const data = await unwrap(api.adminListList({ page, page_size: pageSize }));
      return { rows: data.admins ?? [], total: data.total_size ?? 0 };
    },
    placeholderData: keepPreviousData,
  });

  async function remove(id: number) {
    await unwrap(api.adminDeleteDelete(id));
    await queryClient.invalidateQueries({ queryKey: ["admins"] });
  }

  const columns: Column<EntpbAdmin>[] = [
    {
      header: "Account",
      cell: (admin) => (
        <div className="flex items-center gap-3">
          <AdminAvatar admin={admin} className="size-9" />
          <div>
            <div>
              <RowLink to={`/admins/${admin.id}`} state={{ list }}>
                {admin.username}
              </RowLink>
              {admin.id === user?.id && <span className="ml-2 text-muted-foreground">You</span>}
            </div>
            <div className="text-muted-foreground text-xs">{admin.nickname}</div>
          </div>
        </div>
      ),
    },
    {
      header: "Roles",
      cell: (admin) => (
        <div className="flex gap-1">
          {admin.roles?.map((role) => (
            <Badge key={role} variant="secondary">
              {role}
            </Badge>
          )) ?? "None"}
        </div>
      ),
    },
    {
      header: "Created",
      className: "text-muted-foreground tabular-nums",
      cell: (admin) => formatTime(admin.created_at),
    },
    {
      header: "Actions",
      className: "text-right text-muted-foreground",
      cell: (admin) => (
        <>
          <Button asChild variant="ghost" size="icon">
            <Link
              to={`/admins/${admin.id}/edit`}
              state={{ list }}
              aria-label={`Edit ${admin.username}`}
            >
              <Pencil />
            </Link>
          </Button>
          <ConfirmButton
            variant="ghost"
            size="icon"
            aria-label={`Delete ${admin.username}`}
            // The server refuses to delete the caller.
            disabled={admin.id === user?.id}
            title={`Delete ${admin.username}?`}
            description="The account is removed and all its sessions end."
            onConfirm={() => remove(admin.id ?? 0)}
          >
            <Trash2 />
          </ConfirmButton>
        </>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Admins" description="Accounts that can log in to this dashboard.">
        <Button asChild>
          <Link to="/admins/new" state={{ list }}>
            <Plus />
            New admin
          </Link>
        </Button>
      </PageHeader>
      <DataTable
        query={query}
        columns={columns}
        rowKey={(admin) => admin.id ?? 0}
        pagination={pagination}
        empty={<EmptyState icon={Users} title="No admins yet" />}
      />
    </>
  );
}
