import { Button } from "@sphere/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@sphere/ui/field";
import { Input } from "@sphere/ui/input";
import { type ReactNode, useActionState, useId } from "react";
import { messages } from "../locale";
import { errorMessage } from "../parts/error-message";
import { PasswordInput } from "../parts/password-input";

export type Login = (username: string, password: string) => Promise<void>;

/** Username, password and Log in. A refused login shows why below them. */
export function LoginForm(props: {
  login: Login;
  /** The name to begin with. */
  username?: string;
  onDone?: () => void;
  /** Below the button. */
  children?: ReactNode;
}) {
  const { login, onDone, children } = props;
  const t = messages();
  const id = useId();
  const [failed, submit, pending] = useActionState(
    async (_previous: { username: string; error: string }, form: FormData) => {
      const username = String(form.get("username"));
      try {
        await login(username, String(form.get("password")));
      } catch (cause) {
        return { username, error: errorMessage(cause) };
      }
      onDone?.();
      return { username, error: "" };
    },
    { username: props.username ?? "", error: "" },
  );
  return (
    <form action={submit}>
      <FieldGroup className="gap-5">
        <Field>
          <FieldLabel htmlFor={`${id}-username`}>{t.username}</FieldLabel>
          <Input
            id={`${id}-username`}
            name="username"
            autoComplete="username"
            // React resets the form after each try, to this.
            defaultValue={failed.username}
            className="h-10 bg-card"
            required
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-password`}>{t.password}</FieldLabel>
          <PasswordInput
            id={`${id}-password`}
            name="password"
            autoComplete="current-password"
            className="h-10 bg-card"
            required
          />
        </Field>
        {failed.error && <FieldError>{failed.error}</FieldError>}
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? t.loggingIn : t.login}
        </Button>
        {children}
      </FieldGroup>
    </form>
  );
}
