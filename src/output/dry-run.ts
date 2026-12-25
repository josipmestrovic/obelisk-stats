import { compareText } from "../compare.js";
import type { NormalizedConfig, PluginId } from "../config/types.js";
import { PLUGIN_IDS } from "../config/types.js";
import { ACHIEVEMENT_IDS } from "../plugins/achievements-thresholds.js";
import { ACTIVITY_ITEM_IDS } from "../plugins/activity.js";
import { COMMITS_ITEM_IDS } from "../plugins/commits.js";
import { COMMUNITY_ITEM_IDS } from "../plugins/community.js";
import { filterItems } from "../plugins/filter-items.js";
import { applyLanguageGroups } from "../plugins/languages.js";
import { REPOSITORIES_ITEM_IDS } from "../plugins/repositories.js";
import { STARGAZERS_ITEM_IDS } from "../plugins/stargazers.js";
import { STREAKS_ITEM_IDS } from "../plugins/streaks.js";
import type { LanguagesCardModel, PluginCardModel } from "../plugins/types.js";
import type { PrivacySafeDataset } from "../privacy/redact.js";

export interface PrivacySafeExclude {
  matchedPublic: string[];
  matchedPrivateCount: number;
  unmatchedCount: number;
}

export interface DryRunInput {
  dataset: PrivacySafeDataset;
  config: NormalizedConfig;
  exclude: {
    global: PrivacySafeExclude;
    plugins: Record<PluginId, PrivacySafeExclude>;
  };
  cards: PluginCardModel[];
}

export interface PluginFilterSummary {
  plugin: PluginId;
  shown: string[];
  hidden: string[];
}

function formatScalar(value: string): string {
  if (/^[A-Za-z0-9_./+-]+$/.test(value)) {
    return value;
  }
  return JSON.stringify(value);
}

function formatList(values: readonly string[]): string {
  return `[${values.map((value) => formatScalar(value)).join(", ")}]`;
}

function shownHidden(
  canonical: readonly string[],
  include: readonly string[] | undefined,
  exclude: readonly string[] | undefined,
): { shown: string[]; hidden: string[] } {
  const shown = filterItems(canonical, include, exclude);
  const shownSet = new Set(shown);
  return {
    shown,
    hidden: canonical.filter((id) => !shownSet.has(id)),
  };
}

function languageLabels(dataset: PrivacySafeDataset, config: NormalizedConfig): string[] {
  const grouped = applyLanguageGroups(
    dataset.plugins.languages.languages,
    config.plugins.languages.groups,
  );
  return Object.keys(grouped).sort(compareText);
}

function languagesCard(cards: readonly PluginCardModel[]): LanguagesCardModel | undefined {
  for (const card of cards) {
    if (card.plugin === "languages") {
      return card;
    }
  }
  return undefined;
}

export function summarizePluginFilters(
  dataset: PrivacySafeDataset,
  config: NormalizedConfig,
  cards: readonly PluginCardModel[],
): PluginFilterSummary[] {
  const summaries: PluginFilterSummary[] = [];
  for (const plugin of PLUGIN_IDS) {
    if (plugin === "calendar") {
      summaries.push({ plugin, shown: [], hidden: [] });
      continue;
    }
    if (plugin === "languages") {
      const canonical = languageLabels(dataset, config);
      const selected = filterItems(
        canonical,
        config.plugins.languages.include,
        config.plugins.languages.exclude,
      );
      const card = languagesCard(cards);
      const shown = card?.items.map((item) => item.label) ?? selected;
      const shownSet = new Set(shown);
      summaries.push({
        plugin,
        shown,
        hidden: canonical.filter((label) => !shownSet.has(label)),
      });
      continue;
    }
    const canonical =
      plugin === "commits"
        ? COMMITS_ITEM_IDS
        : plugin === "activity"
          ? ACTIVITY_ITEM_IDS
          : plugin === "repositories"
            ? REPOSITORIES_ITEM_IDS
            : plugin === "community"
              ? COMMUNITY_ITEM_IDS
              : plugin === "streaks"
                ? STREAKS_ITEM_IDS
                : plugin === "achievements"
                  ? ACHIEVEMENT_IDS
                  : STARGAZERS_ITEM_IDS;
    const filter = config.plugins[plugin];
    const result = shownHidden(canonical, filter.include, filter.exclude);
    summaries.push({ plugin, shown: result.shown, hidden: result.hidden });
  }
  return summaries;
}

export function filteredItemIds(
  dataset: PrivacySafeDataset,
  config: NormalizedConfig,
  cards: readonly PluginCardModel[],
): string[] {
  const ids: string[] = [];
  for (const summary of summarizePluginFilters(dataset, config, cards)) {
    for (const item of summary.hidden) {
      ids.push(`${summary.plugin}.${item}`);
    }
  }
  return ids;
}

function appendExcludeBlock(
  lines: string[],
  indent: string,
  exclude: PrivacySafeExclude,
): void {
  lines.push(`${indent}matched_public: ${exclude.matchedPublic.length}`);
  lines.push(`${indent}matched_private: ${exclude.matchedPrivateCount}`);
  lines.push(`${indent}unmatched: ${exclude.unmatchedCount}`);
  lines.push(`${indent}public:`);
  if (exclude.matchedPublic.length === 0) {
    lines.push(`${indent}  []`);
    return;
  }
  for (const name of exclude.matchedPublic) {
    lines.push(`${indent}  - ${name}`);
  }
}

export function formatDryRunReport(input: DryRunInput): string {
  const { dataset, config, exclude, cards } = input;
  const lines: string[] = [
    "Obelisk dry-run",
    `as_of: ${dataset.asOf}`,
    `timezone: ${dataset.timezone}`,
    `include_private: ${dataset.includePrivate ? "true" : "false"}`,
    `exclude_forks: ${config.excludeForks ? "true" : "false"}`,
    "",
    "exclude_repos:",
  ];
  appendExcludeBlock(lines, "  ", exclude.global);
  lines.push("");
  lines.push("plugins:");

  const summaries = summarizePluginFilters(dataset, config, cards);
  for (const summary of summaries) {
    lines.push(`  ${summary.plugin}:`);
    const pluginExclude = exclude.plugins[summary.plugin];
    lines.push("    exclude_repos:");
    appendExcludeBlock(lines, "      ", pluginExclude);

    if (summary.plugin === "calendar") {
      lines.push(`    style: ${config.plugins.calendar.style}`);
      continue;
    }

    if (summary.plugin === "languages") {
      const languagePlugin = config.plugins.languages;
      const canonical = languageLabels(dataset, config);
      const excludedLabels =
        languagePlugin.include !== undefined
          ? canonical.filter((label) => !languagePlugin.include?.includes(label))
          : (languagePlugin.exclude ?? []);
      const groupLabels = Object.keys(languagePlugin.groups);
      lines.push(
        `    show_percentages: ${languagePlugin.showPercentages ? "true" : "false"}`,
      );
      lines.push(`    groups: ${formatList(groupLabels)}`);
      lines.push(`    excluded_labels: ${formatList(excludedLabels)}`);
      lines.push(`    shown: ${formatList(summary.shown)}`);
      continue;
    }

    lines.push(`    shown: ${formatList(summary.shown)}`);
    lines.push(`    hidden: ${formatList(summary.hidden)}`);
  }

  lines.push("");
  return lines.join("\n");
}
