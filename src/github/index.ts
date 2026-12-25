export { createGitHubClient, createHttpTransport } from "./client.js";
export type { GitHubClient, GraphQLTransport } from "./client.js";
export {
  CONTRIBUTION_WINDOW,
  CONTRIBUTION_WINDOW_PAGE,
  CONTRIBUTED_REPOSITORIES,
  GRAPHQL_OPERATIONS,
  OWNED_REPOSITORIES,
  REPOSITORY_STARGAZERS,
  VIEWER_AND_USER,
} from "./queries.js";
export { fetchRawDataset, fetchStarEvents, attachStarEvents } from "./fetch.js";
export { applyExcludeRepos, remainingRepositoryIdsAfterGlobalExclude } from "./exclude-repos.js";
export { buildPluginAggregates } from "./aggregates.js";
export type { RawDataset } from "./types.js";
