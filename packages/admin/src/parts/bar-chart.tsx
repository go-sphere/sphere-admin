import { cn } from "@sphere/ui/utils";
import { type KeyboardEvent, useState } from "react";
import { messages } from "../locale";
import { niceTicks } from "./ticks";

export interface Series {
  label: string;
  /** A background class, such as "bg-chart". */
  color: string;
}

export interface Bar {
  /** The x value, shown under every few bars and in the tooltip. */
  label: string;
  /** One number per series, from the bottom up. */
  values: number[];
  /** Its period lies before the data starts, so nothing is known about it. */
  unknown?: boolean;
}

/** The colored keys of a chart, for a panel's aside. */
export function Legend({ series }: { series: Series[] }) {
  return series.map(({ label, color }) => (
    <span key={label} className="flex items-center gap-1.5">
      <span className={cn("size-2 rounded-xs", color)} />
      {label}
    </span>
  ));
}

const total = (bar: Bar) => bar.values.reduce((sum, value) => sum + value, 0);

/** Bars over time. Hovering, or the arrow keys, shows the numbers of one bar. */
export function BarChart(props: {
  label: string;
  series: Series[];
  bars: Bar[];
  ticks?: number;
  /** Puts the series side by side to compare them. Without it they add up to one bar. */
  grouped?: boolean;
}) {
  const { label, series, bars, ticks: labelCount = 6, grouped = false } = props;
  const [active, setActive] = useState<number | null>(null);
  const ticks = niceTicks(
    Math.max(...bars.map((bar) => (grouped ? Math.max(...bar.values) : total(bar)))),
  );
  const top = ticks.at(-1) ?? 1;
  const every = Math.ceil(bars.length / labelCount);
  const shown = active === null ? undefined : bars[active];

  function move(event: KeyboardEvent) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (event.key === "Escape") setActive(null);
    if (!step) return;
    event.preventDefault();
    setActive((current) =>
      Math.min(bars.length - 1, Math.max(0, (current ?? bars.length - 1 - step) + step)),
    );
  }

  return (
    <div className="flex gap-3 px-5 pt-4 pb-4 text-muted-foreground text-xs tabular-nums">
      <div className="relative h-52 w-7 shrink-0 text-right" aria-hidden="true">
        {ticks.map((tick) => (
          <span
            key={tick}
            className="absolute right-0 translate-y-1/2"
            style={{ bottom: `${(tick / top) * 100}%` }}
          >
            {tick}
          </span>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        {/* biome-ignore lint/a11y/useSemanticElements: an interactive chart has no element of its own */}
        <div
          role="group"
          aria-label={label}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: the arrow keys read the bars
          tabIndex={0}
          className="relative h-52 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onKeyDown={move}
          onBlur={() => setActive(null)}
          onPointerLeave={() => setActive(null)}
        >
          {ticks.map((tick) => (
            <div
              key={tick}
              className="absolute inset-x-0 border-t"
              style={{ bottom: `${(tick / top) * 100}%` }}
            />
          ))}
          <div
            className="absolute inset-y-0 left-0 bg-[repeating-linear-gradient(135deg,var(--border)_0_1px,transparent_1px_6px)]"
            style={{ width: `${(bars.filter((bar) => bar.unknown).length / bars.length) * 100}%` }}
          />
          <div className="absolute inset-0 flex">
            {bars.map((bar, index) => (
              <div
                key={bar.label}
                className={cn(
                  "flex min-w-0 flex-1",
                  grouped ? "items-end justify-center gap-px px-px" : "flex-col-reverse px-px",
                  index === active && "bg-accent",
                )}
                onPointerEnter={() => setActive(index)}
              >
                {bar.values.map((value, position) => (
                  <div
                    key={series[position]?.label}
                    className={cn(
                      "shrink-0",
                      grouped ? "min-w-0 max-w-5 flex-1 rounded-t-xs" : "last:rounded-t-xs",
                      series[position]?.color,
                    )}
                    // A few errors among thousands of requests stay visible.
                    style={{ height: `${(value / top) * 100}%`, minHeight: value > 0 ? 2 : 0 }}
                  />
                ))}
              </div>
            ))}
          </div>
          {shown && active !== null && (
            <div
              role="status"
              className="pointer-events-none absolute bottom-full z-10 mb-1 min-w-36 rounded-lg bg-sidebar px-3 py-2 text-sidebar-foreground shadow-lg"
              style={
                active < bars.length / 2
                  ? { left: `${(active / bars.length) * 100}%` }
                  : { right: `${((bars.length - 1 - active) / bars.length) * 100}%` }
              }
            >
              <div className="text-sidebar-muted">{shown.label}</div>
              {shown.unknown ? (
                messages().noData
              ) : (
                <>
                  {!grouped && <div className="font-semibold text-lg">{total(shown)}</div>}
                  {series.map(({ label: name, color }, position) => (
                    <div key={name} className="flex items-center gap-1.5">
                      <span className={cn("size-2 rounded-xs", color)} />
                      <span className="mr-auto pr-4">{name}</span>
                      {shown.values[position]}
                    </div>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
        <div className="mt-2 flex h-4" aria-hidden="true">
          {bars.map((bar, index) => (
            <span
              key={bar.label}
              className={cn("flex-1 overflow-visible whitespace-nowrap", grouped && "text-center")}
            >
              {index % every === 0 && bar.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
