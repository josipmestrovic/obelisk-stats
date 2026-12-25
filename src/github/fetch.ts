import { compareText } from "../compare.js";
import type { GitHubClient } from "./client.js";
import { GitHubClientError, isPermissionDenied } from "./client.js";
import type { StarHistoryClient } from "./star-history.js";
import type {
  PageInfo,
  RawContributionDay,
  RawDataset,
  RawLanguageSize,
  RawRepository,
  RawStarEvent,
  RawUserProfile,
} from "./types.js";

interface GraphQLRepositoryNode {
  id: string;
  name: string;
  nameWithOwner: string;
  isPrivate: boolean;
  isFork: boolean;
  description: string | null;
  url: string;
  stargazerCount: number;
  forkCount: number;
  owner: { login: string };
  repositoryTopics: { nodes: Array<{ topic: { name: string } | null } | null> };
  languages: {
    pageInfo: PageInfo;
    edges: Array<{ size: number; node: { name: string } } | null>;
  };
}

interface RepositoryConnection {
  pageInfo: PageInfo;
  nodes: Array<GraphQLRepositoryNode | null>;
}

interface ContributionNode {
  occurredAt: string;
  commitCount?: number;
  isRestricted: boolean;
  repository?: {
    id: string;
    nameWithOwner: string;
    isPrivate: boolean;
  } | null;
  issue?: {
    repository: {
      id: string;
      nameWithOwner: string;
      isPrivate: boolean;
    } | null;
  } | null;
  pullRequest?: {
    repository: {
      id: string;
      nameWithOwner: string;
      isPrivate: boolean;
    } | null;
  } | null;
}

interface ByRepositoryContribution {
  repository: {
    id: string;
    nameWithOwner: string;
    isPrivate: boolean;
  };
  contributions: {
    pageInfo: PageInfo;
    nodes: Array<ContributionNode | null>;
  };
}

export interface ContributionWindowBounds {
  year: number;
  from: string;
  to: string;
}

export function contributionWindows(
  years: readonly number[],
  createdAt: string,
  asOf: Date,
): ContributionWindowBounds[] {
  const createdMs = new Date(createdAt).getTime();
  const asOfMs = asOf.getTime();
  const windows: ContributionWindowBounds[] = [];
  const sortedYears = [...years].sort((left, right) => left - right);
  for (const year of sortedYears) {
    const yearStart = Date.UTC(year, 0, 1, 0, 0, 0, 0);
    const yearEnd = Date.UTC(year, 11, 31, 23, 59, 59, 999);
    const fromMs = Math.max(yearStart, createdMs);
    const toMs = Math.min(yearEnd, asOfMs);
    if (fromMs <= toMs) {
      windows.push({
        year,
        from: new Date(fromMs).toISOString(),
        to: new Date(toMs).toISOString(),
      });
    }
  }
  return windows;
}

function mapRepository(
  node: GraphQLRepositoryNode,
  owned: boolean,
): RawRepository {
  const languages: RawLanguageSize[] = [];
  for (const edge of node.languages.edges) {
    if (edge !== null) {
      languages.push({ name: edge.node.name, size: edge.size });
    }
  }
  languages.sort((left, right) => compareText(left.name, right.name));
  const topics: string[] = [];
  for (const topicNode of node.repositoryTopics.nodes) {
    if (topicNode?.topic?.name !== undefined) {
      topics.push(topicNode.topic.name);
    }
  }
  topics.sort(compareText);
  return {
    id: node.id,
    name: node.name,
    nameWithOwner: node.nameWithOwner,
    isPrivate: node.isPrivate,
    isFork: node.isFork,
    description: node.description,
    url: node.url,
    owner: node.owner.login,
    topics,
    stargazerCount: node.stargazerCount,
    forkCount: node.forkCount,
    languages,
    owned,
  };
}

interface RepositoryQueryResult {
  user: {
    repositories?: RepositoryConnection;
    repositoriesContributedTo?: RepositoryConnection;
  } | null;
}

async function paginateRepositories(
  client: GitHubClient,
  login: string,
  operation:
    | "OwnedRepositories"
    | "OwnedRepositoriesPublic"
    | "ContributedRepositories"
    | "ContributedRepositoriesPublic",
  owned: boolean,
): Promise<RawRepository[]> {
  const repositories: RawRepository[] = [];
  let after: string | null = null;
  let hasNextPage = true;
  while (hasNextPage) {
    const data: RepositoryQueryResult = await client.query<RepositoryQueryResult>(
      operation,
      { login, after },
    );
    if (data.user === null) {
      throw new GitHubClientError("GitHub user was not found");
    }
    const connection =
      operation === "OwnedRepositories" || operation === "OwnedRepositoriesPublic"
        ? data.user.repositories
        : data.user.repositoriesContributedTo;
    if (connection === undefined) {
      throw new GitHubClientError("GitHub GraphQL request failed");
    }
    for (const node of connection.nodes) {
      if (node !== null) {
        const mapped = mapRepository(node, owned);
        if (node.languages.pageInfo.hasNextPage) {
          mapped.languages = await fetchRemainingLanguages(
            client,
            node.id,
            mapped.languages,
            node.languages.pageInfo.endCursor,
          );
        }
        repositories.push(mapped);
      }
    }
    hasNextPage = connection.pageInfo.hasNextPage;
    after = connection.pageInfo.endCursor;
    if (hasNextPage && (after === null || after.length === 0)) {
      throw new GitHubClientError("GitHub GraphQL pagination cursor missing");
    }
  }
  return repositories;
}

function mergeRepositories(
  owned: readonly RawRepository[],
  contributed: readonly RawRepository[],
): RawRepository[] {
  const byId = new Map<string, RawRepository>();
  for (const repository of owned) {
    byId.set(repository.id, repository);
  }
  for (const repository of contributed) {
    const existing = byId.get(repository.id);
    if (existing === undefined) {
      byId.set(repository.id, { ...repository, owned: false });
    } else {
      byId.set(repository.id, { ...existing, owned: true });
    }
  }
  return [...byId.values()].sort((left, right) =>
    compareText(left.nameWithOwner, right.nameWithOwner),
  );
}

interface LanguageQueryResult {
  node: {
    id: string;
    languages: {
      pageInfo: PageInfo;
      edges: Array<{ size: number; node: { name: string } } | null>;
    };
  } | null;
}

async function fetchRemainingLanguages(
  client: GitHubClient,
  repositoryId: string,
  initial: RawLanguageSize[],
  startAfter: string | null,
): Promise<RawLanguageSize[]> {
  const languages = [...initial];
  let after = startAfter;
  let hasNextPage = true;
  while (hasNextPage) {
    if (after === null || after.length === 0) {
      throw new GitHubClientError("GitHub GraphQL pagination cursor missing");
    }
    const data: LanguageQueryResult = await client.query<LanguageQueryResult>(
      "RepositoryLanguages",
      { id: repositoryId, after },
    );
    if (data.node === null) {
      throw new GitHubClientError("GitHub GraphQL request failed");
    }
    for (const edge of data.node.languages.edges) {
      if (edge !== null) {
        languages.push({ name: edge.node.name, size: edge.size });
      }
    }
    hasNextPage = data.node.languages.pageInfo.hasNextPage;
    after = data.node.languages.pageInfo.endCursor;
  }
  languages.sort((left, right) => compareText(left.name, right.name));
  return languages;
}

function assertRepositoryCap(
  reported: number,
  returned: number,
): void {
  if (reported > returned) {
    throw new GitHubClientError(
      "Contribution window reported more repositories than the API returned",
    );
  }
}

function contributionDayKey(row: RawContributionDay): string {
  return `${row.repositoryId}\0${row.occurredAt}`;
}

function sortContributionDays(rows: RawContributionDay[]): RawContributionDay[] {
  return [...rows].sort((left, right) => {
    const byTime = compareText(left.occurredAt, right.occurredAt);
    if (byTime !== 0) {
      return byTime;
    }
    return compareText(left.repositoryId, right.repositoryId);
  });
}

function collectByRepository(
  groups: readonly ByRepositoryContribution[],
  countFromNode: (node: ContributionNode) => number,
): {
  rows: RawContributionDay[];
  needsPage: boolean;
  groups: ByRepositoryContribution[];
} {
  const rows: RawContributionDay[] = [];
  let needsPage = false;
  for (const group of groups) {
    if (group.contributions.pageInfo.hasNextPage) {
      needsPage = true;
    }
    for (const node of group.contributions.nodes) {
      if (node === null) {
        continue;
      }
      rows.push({
        repositoryId: group.repository.id,
        nameWithOwner: group.repository.nameWithOwner,
        isPrivate: group.repository.isPrivate,
        isRestricted: node.isRestricted,
        occurredAt: node.occurredAt,
        count: countFromNode(node),
      });
    }
  }
  return { rows, needsPage, groups: [...groups] };
}

interface IssueContributionsPageResult {
  user: {
    contributionsCollection: {
      issueContributions: {
        pageInfo: PageInfo;
        nodes: Array<ContributionNode | null>;
      };
    };
  } | null;
}

interface PullRequestContributionsPageResult {
  user: {
    contributionsCollection: {
      pullRequestContributions: {
        pageInfo: PageInfo;
        nodes: Array<ContributionNode | null>;
      };
    };
  } | null;
}

interface PullRequestReviewContributionsPageResult {
  user: {
    contributionsCollection: {
      pullRequestReviewContributions: {
        pageInfo: PageInfo;
        nodes: Array<ContributionNode | null>;
      };
    };
  } | null;
}

interface CommitContributionsByRepositoryPageResult {
  user: {
    contributionsCollection: {
      commitContributionsByRepository: ByRepositoryContribution[];
    };
  } | null;
}

interface StargazerQueryResult {
  node: {
    id: string;
    stargazers: {
      pageInfo: PageInfo;
      edges: Array<{ starredAt: string } | null>;
    };
  } | null;
}

function repositoryFromFlatNode(node: ContributionNode): {
  id: string;
  nameWithOwner: string;
  isPrivate: boolean;
} | null {
  if (node.repository !== undefined && node.repository !== null) {
    return node.repository;
  }
  if (node.issue?.repository !== undefined && node.issue.repository !== null) {
    return node.issue.repository;
  }
  if (
    node.pullRequest?.repository !== undefined &&
    node.pullRequest.repository !== null
  ) {
    return node.pullRequest.repository;
  }
  return null;
}

async function paginateFlatContributions(
  client: GitHubClient,
  login: string,
  from: string,
  to: string,
  kind: "issues" | "pullRequests" | "reviews",
): Promise<RawContributionDay[]> {
  const rows: RawContributionDay[] = [];
  let after: string | null = null;
  let hasNextPage = true;

  while (hasNextPage) {
    const connection = await queryFlatContributionPage(
      client,
      login,
      from,
      to,
      after,
      kind,
    );
    for (const node of connection.nodes) {
      if (node === null) {
        continue;
      }
      const repository = repositoryFromFlatNode(node);
      if (repository === null) {
        continue;
      }
      rows.push({
        repositoryId: repository.id,
        nameWithOwner: repository.nameWithOwner,
        isPrivate: repository.isPrivate,
        isRestricted: node.isRestricted,
        occurredAt: node.occurredAt,
        count: 1,
      });
    }

    hasNextPage = connection.pageInfo.hasNextPage;
    const cursor = connection.pageInfo.endCursor;
    if (hasNextPage && (cursor === null || cursor.length === 0)) {
      throw new GitHubClientError("GitHub GraphQL pagination cursor missing");
    }
    after = cursor;
  }

  return sortContributionDays(rows);
}

async function queryFlatContributionPage(
  client: GitHubClient,
  login: string,
  from: string,
  to: string,
  after: string | null,
  kind: "issues" | "pullRequests" | "reviews",
): Promise<{
  pageInfo: PageInfo;
  nodes: Array<ContributionNode | null>;
}> {
  if (kind === "issues") {
    const data = await client.query<IssueContributionsPageResult>(
      "IssueContributionsPage",
      { login, from, to, after },
    );
    if (data.user === null) {
      throw new GitHubClientError("GitHub user was not found");
    }
    return data.user.contributionsCollection.issueContributions;
  }
  if (kind === "pullRequests") {
    const data = await client.query<PullRequestContributionsPageResult>(
      "PullRequestContributionsPage",
      { login, from, to, after },
    );
    if (data.user === null) {
      throw new GitHubClientError("GitHub user was not found");
    }
    return data.user.contributionsCollection.pullRequestContributions;
  }
  const data = await client.query<PullRequestReviewContributionsPageResult>(
    "PullRequestReviewContributionsPage",
    { login, from, to, after },
  );
  if (data.user === null) {
    throw new GitHubClientError("GitHub user was not found");
  }
  return data.user.contributionsCollection.pullRequestReviewContributions;
}

async function paginateCommitContributions(
  client: GitHubClient,
  login: string,
  from: string,
  to: string,
  initialRows: readonly RawContributionDay[],
  groups: readonly ByRepositoryContribution[],
): Promise<RawContributionDay[]> {
  const rows = [...initialRows];
  const seen = new Set(rows.map(contributionDayKey));
  const pending = groups
    .filter((group) => group.contributions.pageInfo.hasNextPage)
    .sort((left, right) => compareText(left.repository.id, right.repository.id));

  for (const group of pending) {
    let after = group.contributions.pageInfo.endCursor;
    let hasNextPage = true;
    while (hasNextPage) {
      if (after === null || after.length === 0) {
        throw new GitHubClientError("GitHub GraphQL pagination cursor missing");
      }
      const data = await client.query<CommitContributionsByRepositoryPageResult>(
        "CommitContributionsByRepositoryPage",
        { login, from, to, after },
      );
      if (data.user === null) {
        throw new GitHubClientError("GitHub user was not found");
      }
      const nextGroup =
        data.user.contributionsCollection.commitContributionsByRepository.find(
          (candidate) => candidate.repository.id === group.repository.id,
        );
      if (nextGroup === undefined) {
        throw new GitHubClientError("GitHub GraphQL request failed");
      }
      for (const node of nextGroup.contributions.nodes) {
        if (node === null) {
          continue;
        }
        const row: RawContributionDay = {
          repositoryId: nextGroup.repository.id,
          nameWithOwner: nextGroup.repository.nameWithOwner,
          isPrivate: nextGroup.repository.isPrivate,
          isRestricted: node.isRestricted,
          occurredAt: node.occurredAt,
          count: node.commitCount ?? 0,
        };
        const key = contributionDayKey(row);
        if (seen.has(key)) {
          continue;
        }
        seen.add(key);
        rows.push(row);
      }
      hasNextPage = nextGroup.contributions.pageInfo.hasNextPage;
      const cursor = nextGroup.contributions.pageInfo.endCursor;
      if (hasNextPage && (cursor === null || cursor.length === 0)) {
        throw new GitHubClientError("GitHub GraphQL pagination cursor missing");
      }
      if (hasNextPage && cursor === after) {
        throw new GitHubClientError("GitHub GraphQL pagination cursor missing");
      }
      after = cursor;
    }
  }

  return sortContributionDays(rows);
}

async function fetchWindow(
  client: GitHubClient,
  login: string,
  from: string,
  to: string,
): Promise<{
  commits: RawContributionDay[];
  issues: RawContributionDay[];
  pullRequests: RawContributionDay[];
  reviews: RawContributionDay[];
}> {
  const data = await client.query<{
    user: {
      contributionsCollection: {
        totalRepositoriesWithContributedCommits: number;
        totalRepositoriesWithContributedIssues: number;
        totalRepositoriesWithContributedPullRequests: number;
        totalRepositoriesWithContributedPullRequestReviews: number;
        commitContributionsByRepository: ByRepositoryContribution[];
        issueContributionsByRepository: ByRepositoryContribution[];
        pullRequestContributionsByRepository: ByRepositoryContribution[];
        pullRequestReviewContributionsByRepository: ByRepositoryContribution[];
      };
    } | null;
  }>("ContributionWindow", { login, from, to });

  if (data.user === null) {
    throw new GitHubClientError("GitHub user was not found");
  }

  const collection = data.user.contributionsCollection;
  assertRepositoryCap(
    collection.totalRepositoriesWithContributedCommits,
    collection.commitContributionsByRepository.length,
  );
  assertRepositoryCap(
    collection.totalRepositoriesWithContributedIssues,
    collection.issueContributionsByRepository.length,
  );
  assertRepositoryCap(
    collection.totalRepositoriesWithContributedPullRequests,
    collection.pullRequestContributionsByRepository.length,
  );
  assertRepositoryCap(
    collection.totalRepositoriesWithContributedPullRequestReviews,
    collection.pullRequestReviewContributionsByRepository.length,
  );

  const commits = collectByRepository(
    collection.commitContributionsByRepository,
    (node) => node.commitCount ?? 0,
  );
  const issues = collectByRepository(
    collection.issueContributionsByRepository,
    () => 1,
  );
  const pullRequests = collectByRepository(
    collection.pullRequestContributionsByRepository,
    () => 1,
  );
  const reviews = collectByRepository(
    collection.pullRequestReviewContributionsByRepository,
    () => 1,
  );

  return {
    commits: commits.needsPage
      ? await paginateCommitContributions(
          client,
          login,
          from,
          to,
          commits.rows,
          commits.groups,
        )
      : commits.rows,
    issues: issues.needsPage
      ? await paginateFlatContributions(client, login, from, to, "issues")
      : issues.rows,
    pullRequests: pullRequests.needsPage
      ? await paginateFlatContributions(client, login, from, to, "pullRequests")
      : pullRequests.rows,
    reviews: reviews.needsPage
      ? await paginateFlatContributions(client, login, from, to, "reviews")
      : reviews.rows,
  };
}

async function fetchStargazers(
  client: GitHubClient,
  repositoryId: string,
): Promise<RawStarEvent[]> {
  const events: RawStarEvent[] = [];
  let after: string | null = null;
  let hasNextPage = true;
  while (hasNextPage) {
    const data: StargazerQueryResult = await client.query<StargazerQueryResult>(
      "RepositoryStargazers",
      { id: repositoryId, after },
    );
    if (data.node === null) {
      throw new GitHubClientError("GitHub GraphQL request failed");
    }
    for (const edge of data.node.stargazers.edges) {
      if (edge !== null) {
        events.push({ repositoryId, starredAt: edge.starredAt });
      }
    }
    hasNextPage = data.node.stargazers.pageInfo.hasNextPage;
    after = data.node.stargazers.pageInfo.endCursor;
    if (hasNextPage && (after === null || after.length === 0)) {
      throw new GitHubClientError("GitHub GraphQL pagination cursor missing");
    }
  }
  return events;
}

interface UserProfileQueryResult {
  viewer?: { login: string } | null;
  user: {
    login: string;
    createdAt: string;
    followers: { totalCount: number };
    following: { totalCount: number };
    organizations?: { totalCount: number };
    contributionsCollection: { contributionYears: number[] };
  } | null;
}

function mapUserProfile(
  data: UserProfileQueryResult,
  organizationsFallback: number | undefined,
): RawUserProfile {
  if (data.user === null) {
    throw new GitHubClientError("GitHub user was not found");
  }
  return {
    login: data.user.login,
    createdAt: data.user.createdAt,
    followers: data.user.followers.totalCount,
    following: data.user.following.totalCount,
    organizations:
      data.user.organizations?.totalCount ?? organizationsFallback ?? 0,
    contributionYears: [...data.user.contributionsCollection.contributionYears],
  };
}

function isOrganizationsPermissionError(error: unknown): boolean {
  return (
    isPermissionDenied(error) &&
    error instanceof GitHubClientError &&
    (error.details.path === "user.organizations" ||
      error.details.path === "organizations")
  );
}

export async function fetchUserProfile(
  client: GitHubClient,
  login: string,
  includePrivate = false,
): Promise<RawUserProfile> {
  if (includePrivate) {
    const data = await client.query<UserProfileQueryResult>("ViewerAndUser", {
      login,
    });
    const viewerLogin = data.viewer?.login;
    if (
      viewerLogin === undefined ||
      viewerLogin.toLowerCase() !== login.toLowerCase()
    ) {
      throw new GitHubClientError("GitHub token does not match configured user");
    }
    return mapUserProfile(data, undefined);
  }

  try {
    const data = await client.query<UserProfileQueryResult>("UserProfile", {
      login,
    });
    return mapUserProfile(data, undefined);
  } catch (error) {
    if (!isOrganizationsPermissionError(error)) {
      throw error;
    }
    const data = await client.query<UserProfileQueryResult>(
      "UserProfileWithoutOrganizations",
      { login },
    );
    return mapUserProfile(data, 0);
  }
}

export async function fetchRawDataset(
  client: GitHubClient,
  login: string,
  asOf: Date,
  includePrivate = false,
): Promise<RawDataset> {
  const user = await fetchUserProfile(client, login, includePrivate);
  const owned = await paginateRepositories(
    client,
    login,
    includePrivate ? "OwnedRepositories" : "OwnedRepositoriesPublic",
    true,
  );
  const contributed = await paginateRepositories(
    client,
    login,
    includePrivate ? "ContributedRepositories" : "ContributedRepositoriesPublic",
    false,
  );
  const repositories = mergeRepositories(owned, contributed);

  const commits: RawContributionDay[] = [];
  const issues: RawContributionDay[] = [];
  const pullRequests: RawContributionDay[] = [];
  const reviews: RawContributionDay[] = [];

  const windows = contributionWindows(user.contributionYears, user.createdAt, asOf);
  for (const window of windows) {
    const slice = await fetchWindow(client, login, window.from, window.to);
    commits.push(...slice.commits);
    issues.push(...slice.issues);
    pullRequests.push(...slice.pullRequests);
    reviews.push(...slice.reviews);
  }

  return {
    user,
    repositories,
    commits,
    issues,
    pullRequests,
    reviews,
    stars: [],
  };
}

export interface StarRepositoryRef {
  id: string;
  nameWithOwner: string;
  isPrivate: boolean;
}

export interface StarFetchResult {
  events: RawStarEvent[];
  countedRepositoryIds: Set<string>;
}

function synthesizeHistoryEvents(
  repositoryId: string,
  days: ReadonlyArray<{ date: string; count: number }>,
  asOfMs: number,
): RawStarEvent[] {
  const events: RawStarEvent[] = [];
  for (const day of days) {
    const starredAt = `${day.date}T00:00:00.000Z`;
    if (new Date(starredAt).getTime() > asOfMs) {
      continue;
    }
    for (let index = 0; index < day.count; index += 1) {
      events.push({ repositoryId, starredAt });
    }
  }
  return events;
}

export async function fetchStarEvents(
  client: GitHubClient,
  repositories: readonly StarRepositoryRef[],
  asOf: Date,
  starHistory?: StarHistoryClient,
): Promise<StarFetchResult> {
  const stars: RawStarEvent[] = [];
  const countedRepositoryIds = new Set<string>();
  const asOfMs = asOf.getTime();
  const sorted = [...repositories].sort((left, right) =>
    compareText(left.id, right.id),
  );
  for (const repository of sorted) {
    try {
      const events = await fetchStargazers(client, repository.id);
      for (const event of events) {
        if (new Date(event.starredAt).getTime() <= asOfMs) {
          stars.push(event);
        }
      }
      countedRepositoryIds.add(repository.id);
      continue;
    } catch (error) {
      if (!isPermissionDenied(error)) {
        throw error;
      }
    }

    if (starHistory === undefined) {
      continue;
    }

    try {
      const days = await starHistory.fetchDailyCounts(repository.nameWithOwner);
      stars.push(...synthesizeHistoryEvents(repository.id, days, asOfMs));
      countedRepositoryIds.add(repository.id);
    } catch (error) {
      if (
        error instanceof GitHubClientError &&
        (isPermissionDenied(error) ||
          error.message === "GitHub star history request failed: status=404" ||
          error.message === "GitHub star history request failed: status=422")
      ) {
        continue;
      }
      throw error;
    }
  }
  stars.sort((left, right) => {
    const byTime = compareText(left.starredAt, right.starredAt);
    if (byTime !== 0) {
      return byTime;
    }
    return compareText(left.repositoryId, right.repositoryId);
  });
  return { events: stars, countedRepositoryIds };
}

export function attachStarEvents(
  dataset: RawDataset,
  stars: readonly RawStarEvent[],
  countedRepositoryIds?: ReadonlySet<string>,
): RawDataset {
  const counts = new Map<string, number>();
  for (const event of stars) {
    counts.set(event.repositoryId, (counts.get(event.repositoryId) ?? 0) + 1);
  }
  return {
    ...dataset,
    repositories: dataset.repositories.map((repository) => {
      if (
        countedRepositoryIds !== undefined &&
        !countedRepositoryIds.has(repository.id)
      ) {
        return repository;
      }
      return {
        ...repository,
        stargazerCount: counts.get(repository.id) ?? 0,
      };
    }),
    stars: [...stars],
  };
}
