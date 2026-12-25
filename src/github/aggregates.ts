import { compareText } from "../compare.js";
import { zonedDay } from "../time/clock.js";
import { repositoryCountsTowardStars } from "./star-scope.js";
import type {
  AggregatedRepository,
  CalendarDay,
  PluginAggregates,
  PluginRawSlice,
  RawContributionDay,
  RawRepository,
} from "./types.js";

function sortedRecord(input: Record<string, number>): Record<string, number> {
  const output: Record<string, number> = {};
  for (const key of Object.keys(input).sort(compareText)) {
    const value = input[key];
    if (value !== undefined) {
      output[key] = value;
    }
  }
  return output;
}

function languageMap(repository: RawRepository): Record<string, number> {
  const languages: Record<string, number> = {};
  for (const language of repository.languages) {
    languages[language.name] = (languages[language.name] ?? 0) + language.size;
  }
  return sortedRecord(languages);
}

function visibleRepositories(
  repositories: readonly RawRepository[],
  includePrivate: boolean,
): RawRepository[] {
  const visible = includePrivate
    ? [...repositories]
    : repositories.filter((repository) => !repository.isPrivate);
  visible.sort((left, right) => compareText(left.nameWithOwner, right.nameWithOwner));
  return visible;
}

function countByRepository(
  rows: readonly RawContributionDay[],
  repositoryId: string,
): number {
  let total = 0;
  for (const row of rows) {
    if (row.repositoryId === repositoryId) {
      total += row.count;
    }
  }
  return total;
}

function addCalendarCount(
  days: Map<string, CalendarDay>,
  date: string,
  field: "commits" | "issues" | "pullRequests" | "reviews",
  count: number,
): void {
  const existing = days.get(date) ?? {
    date,
    commits: 0,
    issues: 0,
    pullRequests: 0,
    reviews: 0,
    count: 0,
  };
  existing[field] += count;
  existing.count += count;
  days.set(date, existing);
}

export function buildPluginAggregates(
  slice: PluginRawSlice,
  includePrivate: boolean,
  timezone: string,
  excludeForks = true,
): PluginAggregates {
  const repositories = visibleRepositories(slice.repositories, includePrivate);
  const visibleIds = new Set(repositories.map((repository) => repository.id));

  const aggregated: AggregatedRepository[] = repositories.map((repository) => ({
    id: repository.id,
    name: repository.name,
    nameWithOwner: repository.nameWithOwner,
    isPrivate: repository.isPrivate,
    isFork: repository.isFork,
    description: repository.description,
    url: repository.url,
    owner: repository.owner,
    topics: [...repository.topics].sort(compareText),
    stargazerCount: repository.stargazerCount,
    forkCount: repository.forkCount,
    languages: languageMap(repository),
    owned: repository.owned,
    commitCount: countByRepository(slice.commits, repository.id),
    issueCount: countByRepository(slice.issues, repository.id),
    pullRequestCount: countByRepository(slice.pullRequests, repository.id),
    reviewCount: countByRepository(slice.reviews, repository.id),
  }));

  const languages: Record<string, number> = {};
  for (const repository of aggregated) {
    for (const [name, size] of Object.entries(repository.languages)) {
      languages[name] = (languages[name] ?? 0) + size;
    }
  }

  const days = new Map<string, CalendarDay>();
  const applyRows = (
    rows: readonly RawContributionDay[],
    field: "commits" | "issues" | "pullRequests" | "reviews",
  ): number => {
    let total = 0;
    for (const row of rows) {
      if (!visibleIds.has(row.repositoryId)) {
        continue;
      }
      if (row.isRestricted && !includePrivate) {
        continue;
      }
      total += row.count;
      addCalendarCount(days, zonedDay(row.occurredAt, timezone), field, row.count);
    }
    return total;
  };

  const commitsTotal = applyRows(slice.commits, "commits");
  const issuesTotal = applyRows(slice.issues, "issues");
  const pullRequestsTotal = applyRows(slice.pullRequests, "pullRequests");
  const reviewsTotal = applyRows(slice.reviews, "reviews");

  const calendar = [...days.values()].sort((left, right) =>
    compareText(left.date, right.date),
  );

  let contributedTo = 0;
  let ownedPublic = 0;
  let ownedRemaining = 0;
  let stars = 0;
  let forks = 0;
  for (const repository of aggregated) {
    if (
      repository.commitCount +
        repository.issueCount +
        repository.pullRequestCount +
        repository.reviewCount >
      0
    ) {
      contributedTo += 1;
    }
    if (repository.owned) {
      ownedRemaining += 1;
      if (!repository.isPrivate) {
        ownedPublic += 1;
      }
    }
    if (repositoryCountsTowardStars(repository, excludeForks)) {
      stars += repository.stargazerCount;
      forks += repository.forkCount;
    }
  }

  const starRepositoryIds = new Set(
    aggregated
      .filter((repository) =>
        repositoryCountsTowardStars(repository, excludeForks),
      )
      .map((repository) => repository.id),
  );

  const starEvents = slice.stars
    .filter((event) => starRepositoryIds.has(event.repositoryId))
    .map((event) => ({
      starredAt: event.starredAt,
      repositoryId: event.repositoryId,
    }))
    .sort((left, right) => {
      const byTime = compareText(left.starredAt, right.starredAt);
      if (byTime !== 0) {
        return byTime;
      }
      return compareText(left.repositoryId, right.repositoryId);
    });

  const languageRecord = sortedRecord(languages);

  return {
    repositories: aggregated,
    languages: languageRecord,
    calendar,
    commitsTotal,
    issuesTotal,
    pullRequestsTotal,
    reviewsTotal,
    contributedTo,
    ownedPublic,
    ownedRemaining,
    stars,
    forks,
    starEvents,
    distinctLanguages: Object.keys(languageRecord).length,
  };
}

export function longestStreak(calendar: readonly CalendarDay[]): number {
  if (calendar.length === 0) {
    return 0;
  }
  const active = calendar
    .filter((day) => day.count > 0)
    .map((day) => day.date)
    .sort(compareText);
  if (active.length === 0) {
    return 0;
  }
  let longest = 1;
  let current = 1;
  for (let index = 1; index < active.length; index += 1) {
    const previous = active[index - 1];
    const day = active[index];
    if (previous === undefined || day === undefined) {
      continue;
    }
    const previousDate = new Date(`${previous}T00:00:00Z`);
    const currentDate = new Date(`${day}T00:00:00Z`);
    const deltaDays =
      (currentDate.getTime() - previousDate.getTime()) / (24 * 60 * 60 * 1000);
    if (deltaDays === 1) {
      current += 1;
      longest = Math.max(longest, current);
    } else if (deltaDays > 1) {
      current = 1;
    }
  }
  return longest;
}
