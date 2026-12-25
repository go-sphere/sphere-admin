import {
  BackLink,
  FormCard,
  FormSection,
  PageHeader,
  QueryView,
  useAuth,
  useListPath,
} from "@sphere/admin";
import { unwrap, uploadFile } from "@sphere/client";
import { Avatar, AvatarFallback, AvatarImage } from "@sphere/ui/avatar";
import { Button } from "@sphere/ui/button";
import { Checkbox } from "@sphere/ui/checkbox";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldTitle } from "@sphere/ui/field";
import { Input } from "@sphere/ui/input";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImageUp } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { api, type EntpbAdmin, logout } from "../../api";
import { useAdmin } from "./useAdmin";

export function NewAdminPage() {
  const list = useListPath("/admins");
  return (
    <>
      <BackLink to={list}>Admins</BackLink>
      <PageHeader title="New admin" description="The account can log in once it is saved." />
      <AdminForm cancelTo={list} />
    </>
  );
}

export function EditAdminPage() {
  const id = Number(useParams().id);
  const list = useListPath("/admins");
  const query = useAdmin(id);
  return (
    <>
      <BackLink to={list}>Admins</BackLink>
      <QueryView query={query} fresh>
        {(admin) => (
          <>
            <PageHeader title={`Edit ${admin.username}`} />
            <AdminForm admin={admin} cancelTo={`/admins/${id}`} />
          </>
        )}
      </QueryView>
    </>
  );
}

/** Creates an admin, or edits the given one, and shows it afterwards. */
function AdminForm({ admin, cancelTo }: { admin?: EntpbAdmin; cancelTo: string }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const list = useListPath("/admins");
  const isSelf = admin !== undefined && admin.id === user?.id;
  const [roles, setRoles] = useState(admin?.roles ?? []);
  const [avatar, setAvatar] = useState(admin?.avatar ?? "");

  const roleOptions = useQuery({
    queryKey: ["admin-roles"],
    queryFn: async () => (await unwrap(api.adminRoleListList())).roles ?? [],
  });

  const upload = useMutation({
    mutationFn: async (file: File) =>
      uploadFile(await unwrap(api.uploadTokenCreate({ filename: file.name })), file),
    onSuccess: setAvatar,
  });

  const save = useMutation({
    mutationFn: async (form: FormData) => {
      const password = String(form.get("password"));
      const fields = {
        username: String(form.get("username")),
        nickname: String(form.get("nickname")),
        password,
        avatar,
        roles,
      };
      const saved = admin
        ? await unwrap(api.adminUpdateCreate({ admin: { ...fields, id: admin.id } }))
        : await unwrap(api.adminCreateCreate({ admin: fields }));
      return { id: saved.admin?.id, mustLogIn: isSelf && password !== "" };
    },
    onSuccess: async ({ id, mustLogIn }) => {
      await navigate(`/admins/${id}`, { replace: true, state: { list } });
      if (mustLogIn) {
        // The server ended every session of this account, this one included.
        toast.info("Password changed. Log in again.");
        await logout();
        return;
      }
      toast.success("Admin saved");
      await queryClient.invalidateQueries({ queryKey: ["admins"] });
    },
  });

  function toggleRole(role: string, checked: boolean) {
    setRoles((current) => (checked ? [...current, role] : current.filter((item) => item !== role)));
  }

  return (
    <FormCard
      onSave={save.mutate}
      cancelTo={cancelTo}
      disabled={
        save.isPending ||
        upload.isPending ||
        // On update the server takes an empty list for "unchanged", so roles cannot be cleared.
        (roles.length === 0 && (admin?.roles?.length ?? 0) > 0)
      }
    >
      <FormSection title="Profile" description="How the account appears to other admins.">
        <FieldGroup className="xl:grid xl:grid-cols-2 xl:items-start">
          <Field>
            <FieldLabel htmlFor="avatar">Avatar</FieldLabel>
            <div className="flex items-center gap-4">
              <Avatar className="size-14">
                <AvatarImage src={avatar} alt="" />
                <AvatarFallback className="bg-secondary text-secondary-foreground">
                  <ImageUp className="size-5" />
                </AvatarFallback>
              </Avatar>
              <input
                id="avatar"
                type="file"
                accept="image/*"
                className="peer sr-only"
                disabled={upload.isPending}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) upload.mutate(file);
                }}
              />
              <Button
                asChild
                variant="outline"
                size="sm"
                className="peer-focus-visible:border-ring peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50"
              >
                <label htmlFor="avatar">{upload.isPending ? "Uploading…" : "Choose image"}</label>
              </Button>
            </div>
          </Field>
          <Field>
            <FieldLabel htmlFor="nickname">Nickname</FieldLabel>
            <Input
              id="nickname"
              name="nickname"
              autoComplete="off"
              defaultValue={admin?.nickname}
            />
          </Field>
        </FieldGroup>
      </FormSection>
      <FormSection
        title="Login"
        description={admin && "A new password ends all sessions of the account."}
      >
        <FieldGroup className="xl:grid xl:grid-cols-2 xl:items-start">
          <Field>
            <FieldLabel htmlFor="username">Username</FieldLabel>
            <Input
              id="username"
              name="username"
              autoComplete="off"
              defaultValue={admin?.username}
              required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required={!admin}
            />
            {admin && <FieldDescription>Leave it empty to keep the password.</FieldDescription>}
          </Field>
        </FieldGroup>
      </FormSection>
      <FormSection
        title="Roles"
        description={
          isSelf
            ? "Another admin has to change your roles."
            : "Without a role the account can log in but not open any page."
        }
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:gap-x-7">
          {roleOptions.data?.map((role) => (
            <FieldLabel key={role} htmlFor={`role-${role}`}>
              <Field orientation="horizontal" data-disabled={isSelf}>
                <Checkbox
                  id={`role-${role}`}
                  checked={roles.includes(role)}
                  // The server ignores a change of the caller's own roles.
                  disabled={isSelf}
                  onCheckedChange={(checked) => toggleRole(role, checked === true)}
                />
                <FieldTitle>{role}</FieldTitle>
              </Field>
            </FieldLabel>
          ))}
        </div>
      </FormSection>
    </FormCard>
  );
}
