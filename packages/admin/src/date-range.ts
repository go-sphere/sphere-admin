/** Unix seconds, both included. A missing end is open. */
export interface DateRange {
  from?: number;
  to?: number;
}

const pad = (value: number) => String(value).padStart(2, "0");

/** The day in local time, as in an <input type="date">. */
export function toDay(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The start of the day in local time. Undefined when day is not a date. */
export function fromDay(day: string): Date | undefined {
  const [, year, month, date] = /^(\d{4})-(\d\d)-(\d\d)$/.exec(day) ?? [];
  if (!year) return undefined;
  return new Date(Number(year), Number(month) - 1, Number(date));
}

const seconds = (date: Date) => Math.floor(date.getTime() / 1000);

/**
 * Turns the value of a DateRangeFilter, such as "2026-01-01~2026-01-31", into the times to send to the
 * API: from the start of the first day to the last second of the last one, in local time.
 */
export function parseDateRange(value: string): DateRange {
  const [first = "", last = ""] = value.split("~");
  const from = fromDay(first);
  const end = fromDay(last);
  // The next day's start, not 24 hours later: days are 23 or 25 hours long when the clocks change.
  end?.setDate(end.getDate() + 1);
  return { from: from && seconds(from), to: end && seconds(end) - 1 };
}
