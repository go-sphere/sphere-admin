import { Button } from "@sphere/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@sphere/ui/field";
import { Input } from "@sphere/ui/input";
import { useActionState } from "react";
import { useLocation, useNavigate } from "react-router";
import { errorMessage } from "./error-message";
import { messages } from "./locale";

/** Shown to everyone, also when logged in: redirecting from here could loop with RequireAuth. */
export function LoginPage(props: {
  title: string;
  /** The URL of a square image. */
  logo: string;
  login: (username: string, password: string) => Promise<void>;
}) {
  const { title, logo, login } = props;
  const t = messages();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [failed, submit, pending] = useActionState(
    async (_previous: { username: string; error: string }, form: FormData) => {
      const username = String(form.get("username"));
      try {
        await login(username, String(form.get("password")));
      } catch (cause) {
        return { username, error: errorMessage(cause) };
      }
      navigate(state?.from ?? "/", { replace: true });
      return { username, error: "" };
    },
    { username: "", error: "" },
  );

  return (
    <main className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="relative hidden overflow-hidden bg-sidebar lg:block">
        <Sliders />
        <img src={logo} alt="" className="absolute top-12 left-12 size-20" />
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <img src={logo} alt="" className="mb-6 size-14 lg:hidden" />
          <h1 className="font-semibold text-2xl tracking-tight">{title}</h1>
          <p className="mt-1 mb-8 text-muted-foreground text-sm">{t.loginHint}</p>
          <form action={submit}>
            <FieldGroup className="gap-5">
              <Field>
                <FieldLabel htmlFor="username">{t.username}</FieldLabel>
                <Input
                  id="username"
                  name="username"
                  autoComplete="username"
                  // React resets the form after each try, to this.
                  defaultValue={failed.username}
                  className="h-10 bg-card"
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="password">{t.password}</FieldLabel>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  className="h-10 bg-card"
                  required
                />
              </Field>
              {failed.error && <FieldError>{failed.error}</FieldError>}
              <Button type="submit" size="lg" disabled={pending}>
                {pending ? t.loggingIn : t.login}
              </Button>
            </FieldGroup>
          </form>
        </div>
      </div>
    </main>
  );
}

/** Decoration: a panel of sliders. */
function Sliders() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 600 900"
      preserveAspectRatio="xMinYMax slice"
      className="absolute inset-0 size-full stroke-sidebar-accent"
      strokeWidth="22"
      strokeLinecap="round"
    >
      {[
        [330, 470],
        [420, 300],
        [510, 390],
        [600, 180],
        [690, 330],
        [780, 240],
      ].map(([y = 0, x = 0]) => (
        <g key={y}>
          <path d={`M-20 ${y}H${x}`} />
          <circle cx={x} cy={y} r="24" className="fill-sidebar-foreground" />
        </g>
      ))}
    </svg>
  );
}
