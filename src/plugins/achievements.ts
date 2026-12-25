import type { NormalizedConfig } from "../config/types.js";
import type { PrivacySafeDataset } from "../privacy/redact.js";
import {
  ACHIEVEMENT_IDS,
  ACHIEVEMENT_LABELS,
  rankForValue,
  type AchievementId,
} from "./achievements-thresholds.js";
import { filterItems } from "./filter-items.js";
import { distinctLanguagesAfterGroups } from "./languages.js";
import {
  EMPTY_MESSAGES,
  type AchievementBadge,
  type AchievementsCardModel,
} from "./types.js";

function achievementValues(
  dataset: PrivacySafeDataset,
  config: NormalizedConfig,
): Record<AchievementId, number> {
  const slice = dataset.plugins.achievements.achievements;
  return {
    commits: slice.commits,
    stars: slice.stars,
    pull_requests: slice.pullRequests,
    issues: slice.issues,
    followers: slice.followers,
    streak: slice.streak,
    repositories: slice.repositories,
    languages: distinctLanguagesAfterGroups(
      dataset.plugins.achievements.languages,
      config.plugins.languages.groups,
    ),
  };
}

export function buildAchievementsCard(
  dataset: PrivacySafeDataset,
  config: NormalizedConfig,
): AchievementsCardModel {
  const selected = filterItems(
    ACHIEVEMENT_IDS,
    config.plugins.achievements.include,
    config.plugins.achievements.exclude,
  );
  const values = achievementValues(dataset, config);
  const showLocked = config.plugins.achievements.showLocked;
  const items: AchievementBadge[] = [];

  for (const id of selected) {
    if (
      id !== "commits" &&
      id !== "stars" &&
      id !== "pull_requests" &&
      id !== "issues" &&
      id !== "followers" &&
      id !== "streak" &&
      id !== "repositories" &&
      id !== "languages"
    ) {
      continue;
    }
    const value = values[id];
    const rank = rankForValue(id, value);
    if (rank === null && !showLocked) {
      continue;
    }
    items.push({
      id,
      label: ACHIEVEMENT_LABELS[id],
      value,
      rank,
      locked: rank === null,
    });
  }

  if (items.length === 0) {
    return {
      plugin: "achievements",
      title: "Achievements",
      empty: true,
      emptyMessage:
        selected.length === 0
          ? EMPTY_MESSAGES.achievements
          : "No ranked achievements",
      items: [],
    };
  }

  return {
    plugin: "achievements",
    title: "Achievements",
    empty: false,
    emptyMessage: null,
    items,
  };
}
