import { localeTag, messages } from "../locale";

function createFormats(tag: string) {
  return {
    tag,
    dateTime: new Intl.DateTimeFormat(tag, { dateStyle: "medium", timeStyle: "short" }),
    date: new Intl.DateTimeFormat(tag, { dateStyle: "medium" }),
    relative: new Intl.RelativeTimeFormat(tag, { numeric: "auto", style: "short" }),
  };
}

let cached: ReturnType<typeof createFormats> | undefined;

/** They are slow to create, and this module loads before the app has set its language. */
function formats() {
  if (cached?.tag !== localeTag()) cached = createFormats(localeTag());
  return cached;
}

/** Formats the Unix seconds the API uses for timestamps. The API leaves out a zero. */
export function formatTime(seconds: number | null | undefined): string {
  return seconds ? formats().dateTime.format(seconds * 1000) : "—";
}

export function formatDate(seconds: number | null | undefined): string {
  return seconds ? formats().date.format(seconds * 1000) : "—";
}

/** Such as "812 B", "4.2 KB" or "18 MB". */
export function formatBytes(bytes: number): string {
  const names = ["B", "KB", "MB", "GB", "TB"];
  let size = bytes;
  while (size >= 1024 && names.length > 1) {
    size /= 1024;
    names.shift();
  }
  return `${names[0] === "B" || size >= 10 ? Math.round(size) : size.toFixed(1)} ${names[0]}`;
}

const units = [
  ["year", 365 * 86400],
  ["month", 30 * 86400],
  ["day", 86400],
  ["hour", 3600],
  ["minute", 60],
] as const;

/** Says how far seconds is from now, such as "5 min. ago" or "in 2 days". */
export function formatRelative(seconds: number, now = Date.now() / 1000): string {
  const distance = seconds - now;
  for (const [unit, size] of units) {
    if (Math.abs(distance) >= size)
      return formats().relative.format(Math.trunc(distance / size), unit);
  }
  return messages().justNow;
}
