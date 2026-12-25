import {
  FieldGrid,
  FormCard,
  FormSection,
  PageHeader,
  QueryView,
  useAdminForm,
  useAuth,
} from "@sphere/admin";
import { unwrap } from "@sphere/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { z } from "zod";
import { api, type EntpbAdmin, uploadImage } from "../../api";
import { useAdmin } from "./useAdmin";

export function NewAdminPage() {
  return (
    <>
      <PageHeader title="New admin" description="The account can log in once it is saved." />
      <AdminForm cancelTo="/admins" />
    </>
  );
}

export function EditAdminPage() {
  const id = Number(useParams().id);
  const query = useAdmin(id);
  return (
    <QueryView query={query} fresh>
      {(admin) => (
        <>
          <PageHeader
            title={`Edit ${admin.username}`}
            parents={[{ title: admin.username ?? "", to: `/admins/${id}` }]}
          />
          <AdminForm admin={admin} cancelTo={`/admins/${id}`} />
        </>
      )}
    </QueryView>
  );
}

const adminSchema = z.object({
  username: z.string().trim().min(1, "Enter a username"),
  nickname: z.string().trim(),
  avatar: z.string(),
  roles: z.array(z.string()),
});
const newPassword = z.string().min(8, "At least 8 characters");
const newAdminSchema = adminSchema.extend({ password: newPassword });
const editAdminSchema = adminSchema.extend({ password: newPassword.or(z.literal("")) });

/** Creates an admin, or edits the given one, and shows it afterwards. */
function AdminForm({ admin, cancelTo }: { admin?: EntpbAdmin; cancelTo: string }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const isSelf = admin !== undefined && admin.id === user?.id;

  const roleOptions = useQuery({
    queryKey: ["admin-roles"],
    queryFn: async () => (await unwrap(api.adminRoleListList())).roles ?? [],
  });

  // On update the server takes an empty list for "unchanged", so roles cannot be cleared.
  const hadRoles = (admin?.roles?.length ?? 0) > 0;
  const form = useAdminForm({
    defaultValues: {
      username: admin?.username ?? "",
      nickname: admin?.nickname ?? "",
      password: "",
      avatar: admin?.avatar ?? "",
      roles: admin?.roles ?? [],
    },
    schema: (admin ? editAdminSchema : newAdminSchema).refine(
      ({ roles }) => roles.length > 0 || !hadRoles,
      { path: ["roles"], message: "An admin keeps at least one role" },
    ),
    onSave: async (fields) => {
      const saved = admin
        ? await unwrap(api.adminUpdateCreate({ admin: { ...fields, id: admin.id } }))
        : await unwrap(api.adminCreateCreate({ admin: fields }));
      await navigate(`/admins/${saved.admin?.id}`, { replace: true });
      toast.success("Admin saved");
      await queryClient.invalidateQueries({ queryKey: ["admins"] });
    },
  });

  return (
    <FormCard form={form} cancelTo={cancelTo}>
      <FormSection title="Profile" description="How the account appears to other admins.">
        <FieldGrid>
          <form.AppField name="avatar">
            {(field) => <field.ImageField label="Avatar" upload={uploadImage} />}
          </form.AppField>
          <form.AppField name="nickname">
            {(field) => <field.TextField label="Nickname" />}
          </form.AppField>
        </FieldGrid>
      </FormSection>
      <FormSection
        title="Login"
        description={
          isSelf
            ? "Change your own password under My account."
            : admin && "A new password ends all sessions of the account."
        }
      >
        <FieldGrid>
          <form.AppField name="username">
            {(field) => <field.TextField label="Username" />}
          </form.AppField>
          {!isSelf && (
            <form.AppField name="password">
              {(field) => (
                <field.PasswordField
                  label="Password"
                  description={admin && "Leave it empty to keep the password."}
                />
              )}
            </form.AppField>
          )}
        </FieldGrid>
      </FormSection>
      <FormSection
        title="Access"
        description={
          isSelf
            ? "Another admin has to change your roles."
            : "Without a role the account can log in but not open any page."
        }
      >
        <form.AppField name="roles">
          {(field) => (
            <field.CheckboxesField
              label="Roles"
              options={(roleOptions.data ?? []).map((role) => ({ value: role, label: role }))}
              // The server ignores a change of the caller's own roles.
              disabled={isSelf}
            />
          )}
        </form.AppField>
      </FormSection>
    </FormCard>
  );
}
