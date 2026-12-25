import { useLocation, useNavigate } from "react-router";
import { messages } from "../locale";
import { type Login, LoginForm } from "./login-form";

/** Shown to everyone, also when logged in: redirecting from here could loop with RequireAuth. */
export function LoginPage(props: {
  title: string;
  /** The URL of a square image. */
  logo: string;
  login: Login;
}) {
  const { title, logo, login } = props;
  const t = messages();
  const navigate = useNavigate();
  const { state } = useLocation();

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
          <LoginForm login={login} onDone={() => navigate(state?.from ?? "/", { replace: true })} />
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
