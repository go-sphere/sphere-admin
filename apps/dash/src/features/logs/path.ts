/** The address of the logs page with its filters set. */
export function logsPath(filters: { q?: string; level?: string }): string {
  return `/logs?${new URLSearchParams(filters)}`;
}
