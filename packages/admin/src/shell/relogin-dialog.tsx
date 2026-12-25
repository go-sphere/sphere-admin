import { Button } from "@sphere/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@sphere/ui/dialog";
import { messages } from "../locale";
import { type Login, LoginForm } from "./login-form";

/**
 * Asks for a login over the page, when the server has ended the session. The page keeps what was typed.
 * It is not loaded on demand: by then a newer build may have replaced the file.
 */
export function ReloginDialog(props: { username: string; login: Login; onLogout: () => void }) {
  const t = messages();
  return (
    <Dialog open>
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-sm"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          const content = event.currentTarget as HTMLElement;
          content.querySelector<HTMLElement>("[name=password]")?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>{t.sessionEnded}</DialogTitle>
          <DialogDescription>{t.sessionEndedHint}</DialogDescription>
        </DialogHeader>
        <LoginForm login={props.login} username={props.username}>
          <Button type="button" variant="ghost" onClick={props.onLogout}>
            {t.logout}
          </Button>
        </LoginForm>
      </DialogContent>
    </Dialog>
  );
}
