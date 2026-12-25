import { compareText } from "../compare.js";
import type { PluginId } from "../config/types.js";
import { PLUGIN_IDS } from "../config/types.js";
import { longestStreak } from "../github/aggregates.js";
import type {
  AggregatedRepository,
  PluginAggregates,
  RawDataset,
  RawRepository,
} from "../github/types.js";

export interface PublicRepositoryView {
  visibility: "public";
  opaqueIndex: number;
  nameWithOwner: string;
  name: string;
  owner: string;
  description: string | null;
  url: string;
  topics: string[];
  isFork: boolean;
  owned: boolean;
  stargazerCount: number;
  forkCount: number;
  languages: Record<string, number>;
}

export interface PrivateRepositoryView {
  visibility: "private";
  opaqueIndex: number;
  isFork: boolean;
  owned: boolean;
  stargazerCount: number;
  forkCount: number;
  languages: Record<string, number>;
}

export type RedactedRepository = PublicRepositoryView | PrivateRepositoryView;

export interface RedactedStarEvent {
  starredAt: string;
  opaqueIndex: number;
}

export interface PrivacySafePluginDataset {
  repositories: RedactedRepository[];
  languages: Record<string, number>;
  calendar: PluginAggregates["calendar"];
  commits: {
    total: number;
    highestDay: number;
  };
  activity: {
    commits: number;
    prsOpened: number;
    issuesOpened: number;
    contributedTo: number;
  };
  streaks: {
    calendar: PluginAggregates["calendar"];
    activeDays: number;
    longestStreak: number;
  };
  stargazers: {
    total: number;
    events: RedactedStarEvent[];
  };
  achievements: {
    commits: number;
    stars: number;
    pullRequests: number;
    issues: number;
    followers: number;
    streak: number;
    repositories: number;
    languages: number;
  };
  repositoriesSummary: {
    ownedPublic: number;
    stars: number;
    forks: number;
  };
}

export interface PrivacySafeDataset {
  user: string;
  asOf: string;
  timezone: string;
  includePrivate: boolean;
  community: {
    followers: number;
    following: number;
    organizations: number;
  };
  exclude: {
    matchedPublic: string[];
    matchedPrivateCount: number;
    unmatchedCount: number;
  };
  global: PrivacySafePluginDataset;
  plugins: Record<PluginId, PrivacySafePluginDataset>;
}

export function collectPrivateIdentifiers(
  repositories: readonly RawRepository[],
): string[] {
  const values = new Set<string>();
  for (const repository of repositories) {
    if (!repository.isPrivate) {
      continue;
    }
    values.add(repository.name);
    values.add(repository.nameWithOwner);
    values.add(repository.owner);
    values.add(repository.url);
    if (repository.description !== null && repository.description.length > 0) {
      values.add(repository.description);
    }
    for (const topic of repository.topics) {
      values.add(topic);
    }
    try {
      const parsed = new URL(repository.url);
      values.add(parsed.pathname);
      values.add(`${parsed.host}${parsed.pathname}`);
    } catch {
      // Ignore unparsable URLs; the raw URL is already recorded.
    }
  }
  return [...values].filter((value) => value.length > 0);
}

function redactRepository(
  repository: AggregatedRepository,
  opaqueIndex: number,
): RedactedRepository {
  if (repository.isPrivate) {
    return {
      visibility: "private",
      opaqueIndex,
      isFork: repository.isFork,
      owned: repository.owned,
      stargazerCount: repository.stargazerCount,
      forkCount: repository.forkCount,
      languages: { ...repository.languages },
    };
  }
  return {
    visibility: "public",
    opaqueIndex,
    nameWithOwner: repository.nameWithOwner,
    name: repository.name,
    owner: repository.owner,
    description: repository.description,
    url: repository.url,
    topics: [...repository.topics],
    isFork: repository.isFork,
    owned: repository.owned,
    stargazerCount: repository.stargazerCount,
    forkCount: repository.forkCount,
    languages: { ...repository.languages },
  };
}

export function redactPluginAggregates(
  aggregates: PluginAggregates,
  followers: number,
): PrivacySafePluginDataset {
  const sorted = [...aggregates.repositories].sort((left, right) =>
    compareText(left.nameWithOwner, right.nameWithOwner),
  );
  const indexById = new Map<string, number>();
  const repositories = sorted.map((repository, opaqueIndex) => {
    indexById.set(repository.id, opaqueIndex);
    return redactRepository(repository, opaqueIndex);
  });

  const events: RedactedStarEvent[] = [];
  for (const event of aggregates.starEvents) {
    const opaqueIndex = indexById.get(event.repositoryId);
    if (opaqueIndex === undefined) {
      continue;
    }
    events.push({ starredAt: event.starredAt, opaqueIndex });
  }
  events.sort((left, right) => {
    const byTime = compareText(left.starredAt, right.starredAt);
    if (byTime !== 0) {
      return byTime;
    }
    return left.opaqueIndex - right.opaqueIndex;
  });

  const highestDay = aggregates.calendar.reduce(
    (max, day) => Math.max(max, day.commits),
    0,
  );
  const activeDays = aggregates.calendar.filter((day) => day.count > 0).length;
  const streak = longestStreak(aggregates.calendar);

  return {
    repositories,
    languages: { ...aggregates.languages },
    calendar: aggregates.calendar.map((day) => ({ ...day })),
    commits: {
      total: aggregates.commitsTotal,
      highestDay,
    },
    activity: {
      commits: aggregates.commitsTotal,
      prsOpened: aggregates.pullRequestsTotal,
      issuesOpened: aggregates.issuesTotal,
      contributedTo: aggregates.contributedTo,
    },
    streaks: {
      calendar: aggregates.calendar.map((day) => ({ ...day })),
      activeDays,
      longestStreak: streak,
    },
    stargazers: {
      total: events.length,
      events,
    },
    achievements: {
      commits: aggregates.commitsTotal,
      stars: aggregates.stars,
      pullRequests: aggregates.pullRequestsTotal,
      issues: aggregates.issuesTotal,
      followers,
      streak,
      repositories: aggregates.ownedRemaining,
      languages: aggregates.distinctLanguages,
    },
    repositoriesSummary: {
      ownedPublic: aggregates.ownedPublic,
      stars: aggregates.stars,
      forks: aggregates.forks,
    },
  };
}

export function redactDataset(options: {
  user: string;
  asOf: string;
  timezone: string;
  includePrivate: boolean;
  community: PrivacySafeDataset["community"];
  exclude: PrivacySafeDataset["exclude"];
  global: PluginAggregates;
  plugins: Record<PluginId, PluginAggregates>;
}): PrivacySafeDataset {
  const plugins = {} as Record<PluginId, PrivacySafePluginDataset>;
  for (const pluginId of PLUGIN_IDS) {
    plugins[pluginId] = redactPluginAggregates(
      options.plugins[pluginId],
      options.community.followers,
    );
  }
  return {
    user: options.user,
    asOf: options.asOf,
    timezone: options.timezone,
    includePrivate: options.includePrivate,
    community: { ...options.community },
    exclude: {
      matchedPublic: [...options.exclude.matchedPublic],
      matchedPrivateCount: options.exclude.matchedPrivateCount,
      unmatchedCount: options.exclude.unmatchedCount,
    },
    global: redactPluginAggregates(options.global, options.community.followers),
    plugins,
  };
}

export function privateIdentifiersFromRaw(dataset: RawDataset): string[] {
  return collectPrivateIdentifiers(dataset.repositories);
}
