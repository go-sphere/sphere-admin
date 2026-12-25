import { Facts, PageHeader, Panel, useAuth } from "@sphere/admin";
import type { Permission } from "../../session";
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
    </>
  );
}
