import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@sphere/ui/select";
import { cn } from "@sphere/ui/utils";
import { createContext, type ReactNode, useContext, useState } from "react";

const workspaces = ["Berlin", "Lisbon", "Shanghai"];

const WorkspaceContext = createContext({ workspace: "", setWorkspace: (_: string) => {} });

export const useWorkspace = () => useContext(WorkspaceContext);

/** The `wrapper` of the app: a context that the frame and all pages can read. */
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [workspace, setWorkspace] = useState("Berlin");
  return <WorkspaceContext value={{ workspace, setWorkspace }}>{children}</WorkspaceContext>;
}

/** The slot `Sidebar`. */
export function WorkspaceSelect({ collapsed }: { collapsed: boolean }) {
  const { workspace, setWorkspace } = useWorkspace();
  return (
    <Select value={workspace} onValueChange={setWorkspace}>
      <SelectTrigger
        aria-label="Workspace"
        className={cn(
          "w-full border-sidebar-border dark:bg-transparent dark:hover:bg-sidebar-accent/60",
          collapsed && "justify-center px-0 [&>svg]:hidden",
        )}
      >
        {collapsed ? workspace.slice(0, 1) : <SelectValue />}
      </SelectTrigger>
      <SelectContent position="popper">
        {workspaces.map((name) => (
          <SelectItem key={name} value={name}>
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
