import { compareText } from "../compare.js";
import type { NormalizedConfig } from "../config/types.js";
import type { PrivacySafeDataset } from "../privacy/redact.js";
import { zonedDay } from "../time/clock.js";
import { inclusiveDayCount } from "./dates.js";
import { filterItems } from "./filter-items.js";
import {
  EMPTY_MESSAGES,
  type CommitsCardModel,
  type CommitsItem,
} from "./types.js";

export const COMMITS_ITEM_IDS = [
  "total_commits",
  "avg_per_day",
  "highest_day",
] as const;

const LABELS: Record<(typeof COMMITS_ITEM_IDS)[number], string> = {
  total_commits: "Total commits",
  avg_per_day: "Average per day",
  highest_day: "Highest day",
};

export function averageCommitsPerDay(
  total: number,
  calendar: PrivacySafeDataset["plugins"]["commits"]["calendar"],
  asOf: string,
  timezone: string,
): number {
  if (total <= 0) {
    return 0;
  }
  const commitDays = calendar
    .filter((day) => day.commits > 0)
    .map((day) => day.date)
    .sort(compareText);
  const first = commitDays[0];
  if (first === undefined) {
    return 0;
  }
  const asOfDay = zonedDay(asOf, timezone);
  const days = Math.max(1, inclusiveDayCount(first, asOfDay));
  return total / days;
}

export function buildCommitsCard(
  dataset: PrivacySafeDataset,
  config: NormalizedConfig,
): CommitsCardModel {
  const slice = dataset.plugins.commits;
  const selected = filterItems(
    COMMITS_ITEM_IDS,
    config.plugins.commits.include,
    config.plugins.commits.exclude,
  );
  if (selected.length === 0) {
    return {
      plugin: "commits",
      title: "Commits",
      empty: true,
      emptyMessage: EMPTY_MESSAGES.commits,
      items: [],
    };
  }

  const values: Record<(typeof COMMITS_ITEM_IDS)[number], CommitsItem> = {
    total_commits: {
      id: "total_commits",
      label: LABELS.total_commits,
      value: slice.commits.total,
      kind: "integer",
    },
    avg_per_day: {
      id: "avg_per_day",
      label: LABELS.avg_per_day,
      value: averageCommitsPerDay(
        slice.commits.total,
        slice.calendar,
        dataset.asOf,
        dataset.timezone,
      ),
      kind: "average",
    },
    highest_day: {
      id: "highest_day",
      label: LABELS.highest_day,
      value: slice.commits.highestDay,
      kind: "integer",
    },
  };

  const items: CommitsItem[] = [];
  for (const id of selected) {
    if (id === "total_commits" || id === "avg_per_day" || id === "highest_day") {
      items.push(values[id]);
    }
  }

  return {
    plugin: "commits",
    title: "Commits",
    empty: false,
    emptyMessage: null,
    items,
  };
}
