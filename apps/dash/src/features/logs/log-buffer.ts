import type { ApiDashV1LogEntry, ApiDashV1TailResponse } from "../../api/generated";

export const MAX_ENTRIES = 2000;

export interface LogEntry {
  seq: number;
  time: Date;
  level: string;
  name: string;
  message: string;
  attrs: Record<string, unknown>;
}

export interface LogBuffer {
  entries: LogEntry[];
  /** How many entries to keep. Loading older ones raises it, so that they stay visible. */
  limit: number;
  /** Whether entries between two shown ones were lost. */
  gap: boolean;
}

export const emptyBuffer: LogBuffer = { entries: [], limit: MAX_ENTRIES, gap: false };

function toEntry(entry: ApiDashV1LogEntry): LogEntry {
  const { seconds = 0, nanos = 0 } = entry.time ?? {};
  return {
    seq: entry.seq ?? 0,
    time: new Date(seconds * 1000 + nanos / 1e6),
    level: entry.level ?? "",
    name: entry.name ?? "",
    message: entry.message ?? "",
    // A Struct is a plain object in the JSON, not the {fields} wrapper swagger declares.
    attrs: (entry.attrs ?? {}) as Record<string, unknown>,
  };
}

/** Adds a frame of the live stream. A restarted server numbers its entries from the start again. */
export function append(buffer: LogBuffer, frame: ApiDashV1TailResponse): LogBuffer {
  const base = frame.reset ? emptyBuffer : buffer;
  const last = base.entries.at(-1)?.seq ?? 0;
  const added = (frame.entries ?? []).map(toEntry).filter((entry) => entry.seq > last);
  return {
    entries: [...base.entries, ...added].slice(-base.limit),
    limit: base.limit,
    gap: base.gap || Boolean(frame.truncated) || (frame.dropped ?? 0) > 0,
  };
}

/** Adds a page of history in front. */
export function prepend(buffer: LogBuffer, older: ApiDashV1LogEntry[]): LogBuffer {
  const first = buffer.entries[0]?.seq ?? Number.POSITIVE_INFINITY;
  const added = older.map(toEntry).filter((entry) => entry.seq < first);
  return {
    ...buffer,
    entries: [...added, ...buffer.entries],
    limit: buffer.limit + added.length,
  };
}
