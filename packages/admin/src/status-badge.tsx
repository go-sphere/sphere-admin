import { Badge } from "@sphere/ui/badge";
import type { Option } from "./options";

/** Red and amber mean that something needs attention. Everything else stays calm. */
export type Tone = "neutral" | "success" | "warning" | "destructive";

/**
 * How to show each value of an enum. Declare it once per enum with `satisfies StatusMap` and use it
 * for badges, filters and forms alike.
 */
export type StatusMap<S extends string = string> = Readonly<
  Record<S, { label: string; tone?: Tone }>
>;

const variants = {
  neutral: "secondary",
  success: "success",
  warning: "warning",
  destructive: "danger",
} as const;

/** A value the map does not know is shown as it is: the server may be newer than this page. */
export function StatusBadge<S extends string>(props: { map: StatusMap<S>; value?: S }) {
  if (!props.value) return "—";
  const { label = props.value, tone = "neutral" } = props.map[props.value] ?? {};
  return <Badge variant={variants[tone]}>{label}</Badge>;
}

/** The entries of map for SelectFilter or a form field. */
export function statusOptions<S extends string>(map: StatusMap<S>): Option<S>[] {
  return (Object.keys(map) as S[]).map((value) => ({ value, label: map[value].label }));
}
