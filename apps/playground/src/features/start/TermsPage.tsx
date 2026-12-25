import { Button } from "@sphere/ui/button";
import { Link } from "react-router";

/** A page that needs no login. It has the whole window for itself. */
export function TermsPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-prose flex-col justify-center gap-4 p-6">
      <h1 className="font-semibold text-2xl tracking-tight">Terms of use</h1>
      <p className="text-muted-foreground">
        Everything here is pretend. What you change is gone when you reload the page.
      </p>
      <Button asChild className="self-start">
        <Link to="/">Back to the app</Link>
      </Button>
    </main>
  );
}
