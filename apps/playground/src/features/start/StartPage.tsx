import { Facts, PageHeader, Panel, useAuth } from "@sphere/admin";
import { Button } from "@sphere/ui/button";
import { Input } from "@sphere/ui/input";
import { type Permission, sessionStore } from "../../session";
import { useWorkspace } from "../../workspace";

const permissions: Permission[] = ["products", "customers"];

/** A page for everyone who is logged in, so it is home for every user. */
export function StartPage() {
  const { user, can } = useAuth();
  const { workspace } = useWorkspace();
  return (
    <>
      <PageHeader
        title="Start"
        description="The parts of @sphere/admin at work, on pretend data."
      />
      <Panel title="You">
        <Facts
          items={[
            { label: "Name", value: user?.username },
            { label: "May open", value: permissions.filter(can).join(", ") },
            { label: "Workspace", value: workspace },
          ]}
        />
      </Panel>
      <Panel title="When the server ends the session" className="mt-4">
        <div className="flex flex-wrap items-center gap-3 p-5 pt-2 text-sm">
          <p className="w-full text-muted-foreground">
            A dialog asks for a new login, and what you typed is still here afterwards.
          </p>
          <Input aria-label="Some text" placeholder="Type something" className="max-w-xs" />
          <Button variant="outline" onClick={() => sessionStore.end()}>
            End the session
          </Button>
        </div>
      </Panel>
    </>
  );
}
