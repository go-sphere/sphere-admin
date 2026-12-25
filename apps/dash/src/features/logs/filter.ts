import type { LogEntry } from "./log-buffer";

/** Text of an attribute value, as the page shows it. */
export function text(value: unknown): string {
  return typeof value === "string" ? value : JSON.stringify(value);
}

/** Whether every word occurs in the message, the logger's name or an attribute, in any case. */
export function matches(entry: LogEntry, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const attrs = Object.entries(entry.attrs).map(([key, value]) => `${key}=${text(value)}`);
  const haystack = [entry.message, entry.name, ...attrs].join("\n").toLowerCase();
  return words.every((word) => haystack.includes(word));
}
