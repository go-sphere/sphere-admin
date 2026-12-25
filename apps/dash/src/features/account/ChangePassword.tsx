import { FormDialog, useAdminForm } from "@sphere/admin";
import { Button } from "@sphere/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { changePassword } from "../../api";

const passwordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password"),
    next: z.string().min(8, "At least 8 characters"),
    repeated: z.string(),
  })
  .refine(({ next, repeated }) => next === repeated, {
    path: ["repeated"],
    message: "The two passwords differ",
  });

export function ChangePassword() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const form = useAdminForm({
    defaultValues: { current: "", next: "", repeated: "" },
    schema: passwordSchema,
    onSave: async ({ current, next }) => {
      await changePassword(current, next);
      toast.success("Password changed");
      await queryClient.invalidateQueries({ queryKey: ["admin-sessions"] });
    },
  });
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        Change password
      </Button>
      <FormDialog
        form={form}
        title="Change your password"
        description="You stay logged in here. All other sessions end."
        submitLabel="Change password"
        open={open}
        onOpenChange={setOpen}
      >
        <form.AppField name="current">
          {(field) => (
            <field.PasswordField label="Current password" autoComplete="current-password" />
          )}
        </form.AppField>
        <form.AppField name="next">
          {(field) => <field.PasswordField label="New password" />}
        </form.AppField>
        <form.AppField name="repeated">
          {(field) => <field.PasswordField label="New password again" />}
        </form.AppField>
      </FormDialog>
    </>
  );
}
