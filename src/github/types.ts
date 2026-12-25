export interface PageInfo {
  hasNextPage: boolean;
  endCursor: string | null;
}

export interface RawLanguageSize {
  name: string;
  size: number;
}

export interface RawRepository {
  id: string;
  name: string;
  nameWithOwner: string;
  isPrivate: boolean;
  isFork: boolean;
  description: string | null;
  url: string;
  owner: string;
  topics: string[];
  stargazerCount: number;
  forkCount: number;
  languages: RawLanguageSize[];
  owned: boolean;
}

export interface RawContributionDay {
  repositoryId: string;
  nameWithOwner: string;
  isPrivate: boolean;
  isRestricted: boolean;
  occurredAt: string;
  count: number;
}

export interface RawStarEvent {
  repositoryId: string;
  starredAt: string;
}

export interface RawUserProfile {
  login: string;
  createdAt: string;
  followers: number;
  following: number;
  organizations: number;
  contributionYears: number[];
}

export interface RawDataset {
  user: RawUserProfile;
  repositories: RawRepository[];
  commits: RawContributionDay[];
  issues: RawContributionDay[];
  pullRequests: RawContributionDay[];
  reviews: RawContributionDay[];
  stars: RawStarEvent[];
}

export interface CalendarDay {
  date: string;
  commits: number;
  issues: number;
  pullRequests: number;
  reviews: number;
  count: number;
}

export interface AggregatedRepository {
  id: string;
  name: string;
  nameWithOwner: string;
  isPrivate: boolean;
  isFork: boolean;
  description: string | null;
  url: string;
  owner: string;
  topics: string[];
  stargazerCount: number;
  forkCount: number;
  languages: Record<string, number>;
  owned: boolean;
  commitCount: number;
  issueCount: number;
  pullRequestCount: number;
  reviewCount: number;
}

export interface PluginAggregates {
  repositories: AggregatedRepository[];
  languages: Record<string, number>;
  calendar: CalendarDay[];
  commitsTotal: number;
  issuesTotal: number;
  pullRequestsTotal: number;
  reviewsTotal: number;
  contributedTo: number;
  ownedPublic: number;
  ownedRemaining: number;
  stars: number;
  forks: number;
  starEvents: Array<{ starredAt: string; repositoryId: string }>;
  distinctLanguages: number;
}

export interface ExcludeMatchResult {
  remaining: RawRepository[];
  matchedPublic: string[];
  matchedPrivateCount: number;
  unmatchedCount: number;
  excludedIds: Set<string>;
}

export interface PluginRawSlice {
  repositories: RawRepository[];
  commits: RawContributionDay[];
  issues: RawContributionDay[];
  pullRequests: RawContributionDay[];
  reviews: RawContributionDay[];
  stars: RawStarEvent[];
}
