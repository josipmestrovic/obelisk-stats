import type { NormalizedConfig } from "../config/types.js";
import type { PrivacySafeDataset } from "../privacy/redact.js";
import { zonedDay } from "../time/clock.js";
import { addDays, weekdaySunday0 } from "./dates.js";
import type { CalendarCardModel, CalendarCell } from "./types.js";

export const CALENDAR_WEEKS = 53;

function contributionLevel(
  count: number,
  max: number,
): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0 || max <= 0) {
    return 0;
  }
  const ratio = count / max;
  if (ratio >= 0.75) {
    return 4;
  }
  if (ratio >= 0.5) {
    return 3;
  }
  if (ratio >= 0.25) {
    return 2;
  }
  return 1;
}

export function calendarWindow(asOfDay: string): {
  startDate: string;
  endDate: string;
  weeks: number;
} {
  const weekday = weekdaySunday0(asOfDay);
  const weekEndSaturday = addDays(asOfDay, 6 - weekday);
  const startDate = addDays(weekEndSaturday, -(CALENDAR_WEEKS * 7 - 1));
  return {
    startDate,
    endDate: asOfDay,
    weeks: CALENDAR_WEEKS,
  };
}

export function buildCalendarCard(
  dataset: PrivacySafeDataset,
  config: NormalizedConfig,
): CalendarCardModel {
  const asOfDay = zonedDay(dataset.asOf, dataset.timezone);
  const window = calendarWindow(asOfDay);
  const counts = new Map<string, number>();
  for (const day of dataset.plugins.calendar.calendar) {
    counts.set(day.date, day.count);
  }

  const cells: CalendarCell[] = [];
  let cursor = window.startDate;
  let max = 0;
  const pending: Array<{ date: string; count: number; weekIndex: number; dayIndex: number }> =
    [];
  for (let index = 0; index < CALENDAR_WEEKS * 7; index += 1) {
    const count = counts.get(cursor) ?? 0;
    if (cursor <= window.endDate) {
      max = Math.max(max, count);
    }
    pending.push({
      date: cursor,
      count: cursor <= window.endDate ? count : 0,
      weekIndex: Math.floor(index / 7),
      dayIndex: index % 7,
    });
    cursor = addDays(cursor, 1);
  }

  for (const cell of pending) {
    cells.push({
      ...cell,
      level: contributionLevel(cell.count, max),
    });
  }

  return {
    plugin: "calendar",
    title: "Calendar",
    empty: false,
    emptyMessage: null,
    style: config.plugins.calendar.style,
    startDate: window.startDate,
    endDate: window.endDate,
    weeks: window.weeks,
    cells,
  };
}
