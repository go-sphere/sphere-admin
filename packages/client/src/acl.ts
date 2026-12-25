/** The permissions each role grants. Mirrors the ACL the server builds at startup. */
export type Grants<P extends string = string> = Readonly<Record<string, readonly P[]>>;

/** Reports whether any of roles grants permission. An unknown role grants nothing. */
export function isAllowed<P extends string>(
  grants: Grants<P>,
  roles: readonly string[],
  permission: P,
): boolean {
  return roles.some((role) => Object.hasOwn(grants, role) && grants[role]?.includes(permission));
}
