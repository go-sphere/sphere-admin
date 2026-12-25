import type { Grants } from "@sphere/client";

/** The resources the server passes to withPermission in internal/server/dash/web.go. */
export type Permission = "admin";

/** Keep this in step with initDefaultRolesACL in the same file. */
export const grants: Grants<Permission> = {
  all: ["admin"],
  admin: ["admin"],
};
