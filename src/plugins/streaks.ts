import { compareText } from "../compare.js";
import type { NormalizedConfig } from "../config/types.js";
import type { PrivacySafeDataset } from "../privacy/redact.js";
import { zonedDay } from "../time/clock.js";
import { addDays } from "./dates.js";
import { filterItems } from "./filter-items.js";
import {
  EMPTY_MESSAGES,
  type StreaksCardModel,
  type StreaksItem,
} from "./types.js";

export const STREAKS_ITEM_IDS = [
  "current_streak",
  "longest_streak",
  "active_days",
] as const;

const LABELS: Record<(typeof STREAKS_ITEM_IDS)[number], string> = {
  current_streak: "Current streak",
  longest_streak: "Longest streak",
  active_days: "Active days",
};

export function activeDaySet(
  calendar: PrivacySafeDataset["plugins"]["streaks"]["calendar"],
): Set<string> {
  const days = new Set<string>();
  for (const day of calendar) {
    if (day.count > 0) {
      days.add(day.date);
    }
  }
  return days;
}

export function longestStreakFromDays(active: ReadonlySet<string>): number {
  const ordered = [...active].sort(compareText);
  if (ordered.length === 0) {
    return 0;
  }
  let longest = 1;
  let current = 1;
  for (let index = 1; index < ordered.length; index += 1) {
    const previous = ordered[index - 1];
    const day = ordered[index];
    if (previous === undefined || day === undefined) {
      continue;
    }
    if (addDays(previous, 1) === day) {
      current += 1;
      longest = Math.max(longest, current);
    } else {
      current = 1;
    }
  }
  return longest;
}

/**
 * Current streak counts consecutive active days ending on the as-of day.
 * If the as-of day is still empty, the streak may end on the previous day.
 */
export function currentStreakFromDays(
  active: ReadonlySet<string>,
  asOfDay: string,
): number {
  let cursor = asOfDay;
  if (!active.has(cursor)) {
    cursor = addDays(asOfDay, -1);
  }
  if (!active.has(cursor)) {
    return 0;
  }
  let streak = 0;
  while (active.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function buildStreaksCard(
  dataset: PrivacySafeDataset,
  config: NormalizedConfig,
): StreaksCardModel {
  const selected = filterItems(
    STREAKS_ITEM_IDS,
    config.plugins.streaks.include,
    config.plugins.streaks.exclude,
  );
  if (selected.length === 0) {
    return {
      plugin: "streaks",
      title: "Streaks",
      empty: true,
      emptyMessage: EMPTY_MESSAGES.streaks,
      items: [],
    };
  }

  const calendar = dataset.plugins.streaks.calendar;
  const active = activeDaySet(calendar);
  const asOfDay = zonedDay(dataset.asOf, dataset.timezone);
  const values: Record<(typeof STREAKS_ITEM_IDS)[number], StreaksItem> = {
    current_streak: {
      id: "current_streak",
      label: LABELS.current_streak,
      value: currentStreakFromDays(active, asOfDay),
    },
    longest_streak: {
      id: "longest_streak",
      label: LABELS.longest_streak,
      value: longestStreakFromDays(active),
    },
    active_days: {
      id: "active_days",
      label: LABELS.active_days,
      value: active.size,
    },
  };

  const items: StreaksItem[] = [];
  for (const id of selected) {
    if (
      id === "current_streak" ||
      id === "longest_streak" ||
      id === "active_days"
    ) {
      items.push(values[id]);
    }
  }

  return {
    plugin: "streaks",
    title: "Streaks",
    empty: false,
    emptyMessage: null,
    items,
  };
}
