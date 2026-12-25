import { compareText } from "../compare.js";
import type { NormalizedConfig } from "../config/types.js";
import type { PrivacySafeDataset } from "../privacy/redact.js";
import { filterItems } from "./filter-items.js";
import { EMPTY_MESSAGES, type LanguageRow, type LanguagesCardModel } from "./types.js";

export function applyLanguageGroups(
  sizes: Record<string, number>,
  groups: Record<string, string[]>,
): Record<string, number> {
  const memberToGroup = new Map<string, string>();
  for (const [label, members] of Object.entries(groups)) {
    for (const member of members) {
      memberToGroup.set(member, label);
    }
  }

  const grouped: Record<string, number> = {};
  for (const [name, size] of Object.entries(sizes)) {
    const label = memberToGroup.get(name) ?? name;
    grouped[label] = (grouped[label] ?? 0) + size;
  }
  return grouped;
}

function sortLanguageEntries(
  entries: Array<{ label: string; size: number }>,
): Array<{ label: string; size: number }> {
  return [...entries].sort((left, right) => {
    if (right.size !== left.size) {
      return right.size - left.size;
    }
    return compareText(left.label, right.label);
  });
}

function percentOf(size: number, total: number): number {
  if (total <= 0) {
    return 0;
  }
  return Math.round((size / total) * 1000) / 10;
}

export function buildLanguagesCard(
  dataset: PrivacySafeDataset,
  config: NormalizedConfig,
): LanguagesCardModel {
  const plugin = config.plugins.languages;
  const grouped = applyLanguageGroups(
    dataset.plugins.languages.languages,
    plugin.groups,
  );
  const canonical = Object.keys(grouped).sort(compareText);
  const selected = filterItems(canonical, plugin.include, plugin.exclude);
  const ranked = sortLanguageEntries(
    selected.map((label) => ({
      label,
      size: grouped[label] ?? 0,
    })),
  ).slice(0, plugin.top);

  if (ranked.length === 0) {
    return {
      plugin: "languages",
      title: "Languages",
      empty: true,
      emptyMessage: EMPTY_MESSAGES.languages,
      showPercentages: plugin.showPercentages,
      items: [],
    };
  }

  const displayedTotal = ranked.reduce((sum, item) => sum + item.size, 0);
  const items: LanguageRow[] = ranked.map((item, index) => {
    const row: LanguageRow = {
      rank: index + 1,
      label: item.label,
      size: item.size,
    };
    if (plugin.showPercentages) {
      row.percent = percentOf(item.size, displayedTotal);
    }
    return row;
  });

  return {
    plugin: "languages",
    title: "Languages",
    empty: false,
    emptyMessage: null,
    showPercentages: plugin.showPercentages,
    items,
  };
}

export function distinctLanguagesAfterGroups(
  sizes: Record<string, number>,
  groups: Record<string, string[]>,
): number {
  return Object.keys(applyLanguageGroups(sizes, groups)).length;
}
