/**
 * What a page or a control can require: the permissions in internal/service/dash/service.go. Which role
 * has which is decided there.
 */
export type Permission = "admins" | "logs" | "system" | "key-values";
