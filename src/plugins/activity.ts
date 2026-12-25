import type { NormalizedConfig } from "../config/types.js";
import type { PrivacySafeDataset } from "../privacy/redact.js";
import { filterItems } from "./filter-items.js";
import {
  EMPTY_MESSAGES,
  type ActivityCardModel,
  type ActivityItem,
} from "./types.js";

export const ACTIVITY_ITEM_IDS = [
  "commits",
  "prs_opened",
  "issues_opened",
  "contributed_to",
] as const;

const LABELS: Record<(typeof ACTIVITY_ITEM_IDS)[number], string> = {
  commits: "Commits",
  prs_opened: "Pull requests opened",
  issues_opened: "Issues opened",
  contributed_to: "Contributed to",
};

export function buildActivityCard(
  dataset: PrivacySafeDataset,
  config: NormalizedConfig,
): ActivityCardModel {
  const slice = dataset.plugins.activity.activity;
  const selected = filterItems(
    ACTIVITY_ITEM_IDS,
    config.plugins.activity.include,
    config.plugins.activity.exclude,
  );
  if (selected.length === 0) {
    return {
      plugin: "activity",
      title: "Activity",
      empty: true,
      emptyMessage: EMPTY_MESSAGES.activity,
      items: [],
    };
  }

  const values: Record<(typeof ACTIVITY_ITEM_IDS)[number], ActivityItem> = {
    commits: { id: "commits", label: LABELS.commits, value: slice.commits },
    prs_opened: {
      id: "prs_opened",
      label: LABELS.prs_opened,
      value: slice.prsOpened,
    },
    issues_opened: {
      id: "issues_opened",
      label: LABELS.issues_opened,
      value: slice.issuesOpened,
    },
    contributed_to: {
      id: "contributed_to",
      label: LABELS.contributed_to,
      value: slice.contributedTo,
    },
  };

  const items: ActivityItem[] = [];
  for (const id of selected) {
    if (
      id === "commits" ||
      id === "prs_opened" ||
      id === "issues_opened" ||
      id === "contributed_to"
    ) {
      items.push(values[id]);
    }
  }

  return {
    plugin: "activity",
    title: "Activity",
    empty: false,
    emptyMessage: null,
    items,
  };
}
