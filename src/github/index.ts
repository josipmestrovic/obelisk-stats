export { createGitHubClient, createHttpTransport } from "./client.js";
export type { GitHubClient, GraphQLTransport } from "./client.js";
export {
  COMMIT_CONTRIBUTIONS_BY_REPOSITORY_PAGE,
  CONTRIBUTION_WINDOW,
  CONTRIBUTED_REPOSITORIES,
  CONTRIBUTED_REPOSITORIES_PUBLIC,
  GRAPHQL_OPERATIONS,
  ISSUE_CONTRIBUTIONS_PAGE,
  OWNED_REPOSITORIES,
  OWNED_REPOSITORIES_PUBLIC,
  PULL_REQUEST_CONTRIBUTIONS_PAGE,
  PULL_REQUEST_REVIEW_CONTRIBUTIONS_PAGE,
  REPOSITORY_STARGAZERS,
  USER_PROFILE,
  USER_PROFILE_WITHOUT_ORGANIZATIONS,
  VIEWER_AND_USER,
} from "./queries.js";
export { fetchRawDataset, fetchStarEvents, attachStarEvents } from "./fetch.js";
export {
  applyExcludeRepos,
  remainingRepositoriesAfterGlobalExclude,
  remainingRepositoryIdsAfterGlobalExclude,
} from "./exclude-repos.js";
export { createStarHistoryClient } from "./star-history.js";
export { buildPluginAggregates } from "./aggregates.js";
export type { RawDataset } from "./types.js";
