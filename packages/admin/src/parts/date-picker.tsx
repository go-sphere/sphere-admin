import { Button } from "@sphere/ui/button";
import { Calendar } from "@sphere/ui/calendar";
import { Input } from "@sphere/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@sphere/ui/popover";
import { cn } from "@sphere/ui/utils";
import { CalendarDays } from "lucide-react";
import { type ComponentProps, useState } from "react";
import { calendarLocale, messages } from "../locale";
import { fromDay, toDay } from "./date-range";
import { formatDate, formatTime } from "./format";

const YEARS_AHEAD = 10;

/** Looks like an input and opens the calendar. */
function Trigger({ className, children, ...button }: ComponentProps<typeof Button>) {
  return (
    <PopoverTrigger asChild>
      <Button
        type="button"
        variant="outline"
        className={cn(
          "justify-start border-input bg-transparent px-3 font-normal hover:bg-transparent dark:bg-input/30",
          className,
        )}
        {...button}
      >
        <CalendarDays className="text-muted-foreground" />
        {children}
      </Button>
    </PopoverTrigger>
  );
}

/** Picks a day, or with `time` a day and a time, in local time. The value is in Unix seconds. */
export function DatePicker({
  value,
  onChange,
  time = false,
  className,
  ...button
}: Omit<ComponentProps<typeof Button>, "value" | "onChange"> & {
  value: number | null;
  onChange: (value: number | null) => void;
  time?: boolean;
}) {
  const t = messages();
  const [open, setOpen] = useState(false);
  const selected = value ? new Date(value * 1000) : undefined;
  const clock = selected ? selected.toTimeString().slice(0, 5) : "00:00";

  function update(day: Date, at: string) {
    const [hours = 0, minutes = 0] = at.split(":").map(Number);
    const date = new Date(day);
    date.setHours(time ? hours : 0, time ? minutes : 0, 0, 0);
    onChange(Math.floor(date.getTime() / 1000));
  }

  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <Trigger className={cn("w-full", !value && "text-muted-foreground", className)} {...button}>
        {value ? (time ? formatTime : formatDate)(value) : t.pickDate}
      </Trigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          locale={calendarLocale()}
          mode="single"
          captionLayout="dropdown"
          endMonth={new Date(new Date().getFullYear() + YEARS_AHEAD, 11)}
          defaultMonth={selected}
          selected={selected}
          required
          onSelect={(day) => {
            update(day, clock);
            if (!time) setOpen(false);
          }}
        />
        <div className="flex items-center gap-2 border-t p-3">
          {time && (
            <Input
              type="time"
              aria-label={t.time}
              className="w-28"
              value={clock}
              disabled={!selected}
              onChange={(event) => selected && update(selected, event.target.value)}
            />
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="ml-auto"
            disabled={value === null}
            onClick={() => {
              onChange(null);
              setOpen(false);
            }}
          >
            {t.clear}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** The ranges to choose with one click. They end today. */
const PRESET_DAYS = [1, 7, 30];

/** Picks the days from one to another. The value is "2026-01-01~2026-01-31", see parseDateRange. */
export function DateRangePicker(props: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const { label, value, onChange } = props;
  const t = messages();
  const [open, setOpen] = useState(false);
  // The first of two clicks is kept here, so that a list does not load for half a range.
  const [first, setFirst] = useState<Date>();
  const [from, to] = value.split("~").map(fromDay);
  const save = (start: Date, end: Date) => {
    setFirst(undefined);
    setOpen(false);
    onChange(`${toDay(start)}~${toDay(end)}`);
  };
  const show = (date: Date | undefined) => formatDate(date && date.getTime() / 1000);

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setFirst(undefined);
        setOpen(next);
      }}
      modal
    >
      <Trigger
        aria-label={from ? t.dateRange(label, show(from), show(to)) : label}
        className={cn("bg-card hover:bg-card", !from && "text-muted-foreground")}
      >
        {from ? `${show(from)} – ${show(to)}` : label}
      </Trigger>
      <PopoverContent align="start" className="flex w-auto flex-col p-0 sm:flex-row">
        <div className="flex gap-1 border-b p-2 sm:flex-col sm:border-r sm:border-b-0">
          {PRESET_DAYS.map((days) => (
            <Button
              key={days}
              type="button"
              variant="ghost"
              size="sm"
              className="justify-start"
              onClick={() => {
                const start = new Date();
                start.setDate(start.getDate() - days + 1);
                save(start, new Date());
              }}
            >
              {days === 1 ? t.today : t.lastDays(days)}
            </Button>
          ))}
        </div>
        <Calendar
          locale={calendarLocale()}
          mode="range"
          defaultMonth={from}
          selected={first ? { from: first } : { from, to }}
          onDayClick={(day) => {
            if (!first) setFirst(day);
            else if (day < first) save(day, first);
            else save(first, day);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
