import { compareText } from "../compare.js";
import type { NormalizedConfig, PluginId } from "../config/types.js";
import { PLUGIN_IDS } from "../config/types.js";
import type {
  ExcludeMatchResult,
  PluginRawSlice,
  RawContributionDay,
  RawDataset,
  RawRepository,
  RawStarEvent,
} from "./types.js";

function matchesExclude(
  repository: RawRepository,
  excludeRepos: readonly string[],
  user: string,
): boolean {
  const nameWithOwner = repository.nameWithOwner.toLowerCase();
  const bareName = repository.name.toLowerCase();
  const ownedByUser = repository.owner.toLowerCase() === user.toLowerCase();
  for (const entry of excludeRepos) {
    const needle = entry.toLowerCase();
    if (needle === nameWithOwner) {
      return true;
    }
    if (!needle.includes("/") && ownedByUser && needle === bareName) {
      return true;
    }
    if (!needle.includes("/") && needle === `${user.toLowerCase()}/${bareName}`) {
      return true;
    }
  }
  return false;
}

export function matchExcludeRepos(
  repositories: readonly RawRepository[],
  excludeRepos: readonly string[],
  user: string,
): ExcludeMatchResult {
  const remaining: RawRepository[] = [];
  const matchedPublic: string[] = [];
  const excludedIds = new Set<string>();
  let matchedPrivateCount = 0;
  const matchedKeys = new Set<string>();

  const sorted = [...repositories].sort((left, right) =>
    compareText(left.nameWithOwner, right.nameWithOwner),
  );

  for (const repository of sorted) {
    if (matchesExclude(repository, excludeRepos, user)) {
      excludedIds.add(repository.id);
      matchedKeys.add(repository.nameWithOwner.toLowerCase());
      matchedKeys.add(repository.name.toLowerCase());
      if (repository.isPrivate) {
        matchedPrivateCount += 1;
      } else {
        matchedPublic.push(repository.nameWithOwner);
      }
    } else {
      remaining.push(repository);
    }
  }

  let unmatchedCount = 0;
  for (const entry of excludeRepos) {
    const needle = entry.toLowerCase();
    const qualified = needle.includes("/")
      ? needle
      : `${user.toLowerCase()}/${needle}`;
    if (!matchedKeys.has(needle) && !matchedKeys.has(qualified)) {
      unmatchedCount += 1;
    }
  }

  matchedPublic.sort(compareText);

  return {
    remaining,
    matchedPublic,
    matchedPrivateCount,
    unmatchedCount,
    excludedIds,
  };
}

function filterContributions(
  rows: readonly RawContributionDay[],
  excludedIds: Set<string>,
): RawContributionDay[] {
  return rows.filter((row) => !excludedIds.has(row.repositoryId));
}

function filterStars(
  rows: readonly RawStarEvent[],
  remainingIds: Set<string>,
): RawStarEvent[] {
  return rows.filter((row) => remainingIds.has(row.repositoryId));
}

export function sliceDataset(
  dataset: RawDataset,
  remaining: readonly RawRepository[],
  excludedIds: Set<string>,
): PluginRawSlice {
  const remainingIds = new Set(remaining.map((repository) => repository.id));
  return {
    repositories: [...remaining],
    commits: filterContributions(dataset.commits, excludedIds),
    issues: filterContributions(dataset.issues, excludedIds),
    pullRequests: filterContributions(dataset.pullRequests, excludedIds),
    reviews: filterContributions(dataset.reviews, excludedIds),
    stars: filterStars(dataset.stars, remainingIds),
  };
}

export interface ExcludeApplication {
  global: ExcludeMatchResult;
  plugins: Record<PluginId, ExcludeMatchResult>;
  slices: Record<PluginId, PluginRawSlice> & { global: PluginRawSlice };
}

export function applyExcludeRepos(
  dataset: RawDataset,
  config: NormalizedConfig,
): ExcludeApplication {
  const global = matchExcludeRepos(
    dataset.repositories,
    config.excludeRepos,
    config.user,
  );
  const plugins = {} as Record<PluginId, ExcludeMatchResult>;
  const slices = {
    global: sliceDataset(dataset, global.remaining, global.excludedIds),
  } as Record<PluginId, PluginRawSlice> & { global: PluginRawSlice };

  for (const pluginId of PLUGIN_IDS) {
    const pluginExclude = config.plugins[pluginId].excludeRepos;
    const matched = matchExcludeRepos(
      dataset.repositories,
      pluginExclude,
      config.user,
    );
    plugins[pluginId] = matched;
    slices[pluginId] = sliceDataset(dataset, matched.remaining, matched.excludedIds);
  }

  return { global, plugins, slices };
}

export function remainingRepositoriesAfterGlobalExclude(
  dataset: RawDataset,
  config: NormalizedConfig,
): RawRepository[] {
  return matchExcludeRepos(
    dataset.repositories,
    config.excludeRepos,
    config.user,
  ).remaining;
}

export function remainingRepositoryIdsAfterGlobalExclude(
  dataset: RawDataset,
  config: NormalizedConfig,
): string[] {
  return remainingRepositoriesAfterGlobalExclude(dataset, config).map(
    (repository) => repository.id,
  );
}
