import { compareText } from "../compare.js";
import type { NormalizedConfig } from "../config/types.js";
import type { PrivacySafeDataset } from "../privacy/redact.js";
import { zonedDay } from "../time/clock.js";
import { addMonths, monthKey } from "./dates.js";
import { filterItems } from "./filter-items.js";
import { EMPTY_MESSAGES, type StargazersCardModel } from "./types.js";

export const STARGAZERS_ITEM_IDS = ["total", "sparkline"] as const;

export function monthlySparkline(
  events: PrivacySafeDataset["plugins"]["stargazers"]["stargazers"]["events"],
  asOf: string,
  timezone: string,
): number[] {
  if (events.length === 0) {
    return [];
  }
  const asOfMonth = monthKey(zonedDay(asOf, timezone));
  const months = events
    .map((event) => monthKey(zonedDay(event.starredAt, timezone)))
    .sort(compareText);
  const first = months[0];
  if (first === undefined) {
    return [];
  }

  const counts = new Map<string, number>();
  for (const month of months) {
    counts.set(month, (counts.get(month) ?? 0) + 1);
  }

  const buckets: number[] = [];
  let cursor = first;
  while (cursor <= asOfMonth) {
    buckets.push(counts.get(cursor) ?? 0);
    const next = addMonths(cursor, 1);
    if (next === cursor) {
      break;
    }
    cursor = next;
  }
  return buckets;
}

export function buildStargazersCard(
  dataset: PrivacySafeDataset,
  config: NormalizedConfig,
): StargazersCardModel {
  const selected = filterItems(
    STARGAZERS_ITEM_IDS,
    config.plugins.stargazers.include,
    config.plugins.stargazers.exclude,
  );
  if (selected.length === 0) {
    return {
      plugin: "stargazers",
      title: "Stargazers",
      empty: true,
      emptyMessage: EMPTY_MESSAGES.stargazers,
      showTotal: false,
      showSparkline: false,
      total: 0,
      sparkline: [],
    };
  }

  const slice = dataset.plugins.stargazers.stargazers;
  return {
    plugin: "stargazers",
    title: "Stargazers",
    empty: false,
    emptyMessage: null,
    showTotal: selected.includes("total"),
    showSparkline: selected.includes("sparkline"),
    total: slice.total,
    sparkline: monthlySparkline(slice.events, dataset.asOf, dataset.timezone),
  };
}
