const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

/** Formats the Unix seconds the API uses for timestamps. The API leaves out a zero. */
export function formatTime(seconds: number | undefined): string {
  return seconds ? dateTime.format(seconds * 1000) : "—";
}
