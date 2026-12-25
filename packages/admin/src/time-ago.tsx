import { formatRelative, formatTime } from "./format";
import { Hint } from "./icon-button";

/** How long ago something happened, with the exact time as a tooltip. Takes Unix seconds. */
export function TimeAgo({ seconds }: { seconds: number | null | undefined }) {
  if (!seconds) return "—";
  return (
    <Hint text={formatTime(seconds)}>
      <time dateTime={new Date(seconds * 1000).toISOString()}>{formatRelative(seconds)}</time>
    </Hint>
  );
}
