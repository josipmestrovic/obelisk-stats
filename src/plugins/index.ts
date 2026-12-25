import type { NormalizedConfig, PluginId } from "../config/types.js";
import { PLUGIN_IDS } from "../config/types.js";
import type { PrivacySafeDataset } from "../privacy/redact.js";
import { buildAchievementsCard } from "./achievements.js";
import { buildActivityCard } from "./activity.js";
import { buildCalendarCard } from "./calendar.js";
import { buildCommitsCard } from "./commits.js";
import { buildCommunityCard } from "./community.js";
import { buildLanguagesCard } from "./languages.js";
import { buildRepositoriesCard } from "./repositories.js";
import { buildStargazersCard } from "./stargazers.js";
import { buildStreaksCard } from "./streaks.js";
import type { PluginCardModel } from "./types.js";

export { filterItems } from "./filter-items.js";
export {
  ACHIEVEMENT_IDS,
  ACHIEVEMENT_THRESHOLDS,
  rankForValue,
} from "./achievements-thresholds.js";
export { applyLanguageGroups, buildLanguagesCard } from "./languages.js";
export { buildAchievementsCard } from "./achievements.js";
export { buildActivityCard } from "./activity.js";
export { buildCalendarCard } from "./calendar.js";
export { buildCommitsCard, averageCommitsPerDay } from "./commits.js";
export { buildCommunityCard } from "./community.js";
export { buildRepositoriesCard } from "./repositories.js";
export { buildStargazersCard, monthlySparkline } from "./stargazers.js";
export {
  buildStreaksCard,
  currentStreakFromDays,
  longestStreakFromDays,
} from "./streaks.js";
export type { PluginCardModel } from "./types.js";

export function buildPluginCard(
  pluginId: PluginId,
  dataset: PrivacySafeDataset,
  config: NormalizedConfig,
): PluginCardModel {
  switch (pluginId) {
    case "commits":
      return buildCommitsCard(dataset, config);
    case "activity":
      return buildActivityCard(dataset, config);
    case "repositories":
      return buildRepositoriesCard(dataset, config);
    case "community":
      return buildCommunityCard(dataset, config);
    case "streaks":
      return buildStreaksCard(dataset, config);
    case "achievements":
      return buildAchievementsCard(dataset, config);
    case "languages":
      return buildLanguagesCard(dataset, config);
    case "calendar":
      return buildCalendarCard(dataset, config);
    case "stargazers":
      return buildStargazersCard(dataset, config);
  }
}

export function buildAllPluginCards(
  dataset: PrivacySafeDataset,
  config: NormalizedConfig,
): PluginCardModel[] {
  return PLUGIN_IDS.map((pluginId) => buildPluginCard(pluginId, dataset, config));
}
