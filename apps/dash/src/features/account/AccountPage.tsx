import {
  Facts,
  FieldGrid,
  FormCard,
  FormSection,
  PageHeader,
  Panel,
  QueryView,
  useAdminForm,
} from "@sphere/admin";
import { unwrap } from "@sphere/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import { api, type EntpbAdmin, uploadImage } from "../../api";
import { ChangePassword } from "./ChangePassword";
import { Sessions } from "./Sessions";

const ACCOUNT = ["account"];

/** The caller's own account. It needs no permission, unlike the pages about other admins. */
export function AccountPage() {
  const query = useQuery({
    queryKey: ACCOUNT,
    queryFn: async () => (await unwrap(api.accountDetailList())).admin ?? {},
  });
  return (
    <>
      <PageHeader title="My account" />
      <QueryView query={query} fresh>
        {(account) => (
          <div className="grid grid-cols-1 gap-6">
            <ProfileForm account={account} />
            <Panel title="Login" aside={<ChangePassword />}>
              <Facts
                items={[
                  { label: "Username", value: account.username },
                  { label: "Roles", value: account.roles?.join(", ") || "None" },
                ]}
              />
            </Panel>
            <Sessions />
          </div>
        )}
      </QueryView>
    </>
  );
}

const profileSchema = z.object({ nickname: z.string().trim(), avatar: z.string() });

function ProfileForm({ account }: { account: EntpbAdmin }) {
  const queryClient = useQueryClient();
  const form = useAdminForm({
    defaultValues: { nickname: account.nickname ?? "", avatar: account.avatar ?? "" },
    schema: profileSchema,
    onSave: async (profile) => {
      const { admin } = await unwrap(api.accountUpdateCreate(profile));
      queryClient.setQueryData(ACCOUNT, admin);
      form.reset(profile);
      toast.success("Profile saved");
      await queryClient.invalidateQueries({ queryKey: ["admins"] });
    },
  });
  return (
    <FormCard form={form} cancelTo="/">
      <FormSection title="Profile" description="How you appear to other admins.">
        <FieldGrid>
          <form.AppField name="avatar">
            {(field) => <field.ImageField label="Avatar" upload={uploadImage} />}
          </form.AppField>
          <form.AppField name="nickname">
            {(field) => <field.TextField label="Nickname" />}
          </form.AppField>
        </FieldGrid>
      </FormSection>
    </FormCard>
  );
}
