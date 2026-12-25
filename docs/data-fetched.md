# Data fetched

Obelisk requests only the GraphQL fields listed below. Every operation is a static string in `src/github/queries.ts`. Variables are sent separately. Config values are never interpolated into query text. `exclude_forks` is applied after fetch and does not add GraphQL fields. `isFork` was already requested.

Repository-specific follow-up queries use node ids collected from earlier queries.

## `UserProfile`

Used when `include_private` is `false`. Variables: `$login`

This query does not request `viewer`. GitHub Actions `GITHUB_TOKEN` is an installation token and public runs identify the account with `config.user`.

- `user.login`
- `user.createdAt`
- `user.followers.totalCount`
- `user.following.totalCount`
- `user.organizations.totalCount`
- `user.contributionsCollection.contributionYears`

If `user.organizations` is forbidden, Obelisk retries `UserProfileWithoutOrganizations` and records the organization count as `0`.

## `ViewerAndUser`

Used when `include_private` is `true`. Variables: `$login`

A user token with private read access is required. `viewer.login` must match `config.user` with a case-insensitive exact match.

- `viewer.login`
- `user.login`
- `user.createdAt`
- `user.followers.totalCount`
- `user.following.totalCount`
- `user.organizations.totalCount`
- `user.contributionsCollection.contributionYears`

## `OwnedRepositories`

Variables: `$login`, `$after`

Connection: `user.repositories(first: 100, after: $after, ownerAffiliations: [OWNER], orderBy: { field: UPDATED_AT, direction: DESC })`

When `include_private` is `false`, Obelisk uses `OwnedRepositoriesPublic`, which adds `privacy: PUBLIC`.

- `pageInfo.hasNextPage`
- `pageInfo.endCursor`
- `nodes.id`
- `nodes.name`
- `nodes.nameWithOwner`
- `nodes.isPrivate`
- `nodes.isFork`
- `nodes.description`
- `nodes.url`
- `nodes.stargazerCount`
- `nodes.forkCount`
- `nodes.owner.login`
- `nodes.repositoryTopics(first: 20).nodes.topic.name`
- `nodes.languages(first: 100, orderBy: { field: SIZE, direction: DESC }).pageInfo.hasNextPage`
- `nodes.languages.pageInfo.endCursor`
- `nodes.languages.edges.size`
- `nodes.languages.edges.node.name`

## `ContributedRepositories`

Variables: `$login`, `$after`

Connection: `user.repositoriesContributedTo(first: 100, after: $after, includeUserRepositories: true, contributionTypes: [COMMIT, ISSUE, PULL_REQUEST, PULL_REQUEST_REVIEW])`

When `include_private` is `false`, Obelisk uses `ContributedRepositoriesPublic`, which adds `privacy: PUBLIC`.

The node fields are the same as `OwnedRepositories`.

## `ContributionWindow`

Variables: `$login`, `$from`, `$to`

`contributionsCollection` windows are at most one year. The fetcher walks every year in `contributionYears`, clipped by `createdAt` and the frozen `as_of` instant.

- `user.contributionsCollection.startedAt`
- `user.contributionsCollection.endedAt`
- `user.contributionsCollection.totalRepositoriesWithContributedCommits`
- `user.contributionsCollection.totalRepositoriesWithContributedIssues`
- `user.contributionsCollection.totalRepositoriesWithContributedPullRequests`
- `user.contributionsCollection.totalRepositoriesWithContributedPullRequestReviews`
- `commitContributionsByRepository(maxRepositories: 100).repository.id`
- `commitContributionsByRepository.repository.nameWithOwner`
- `commitContributionsByRepository.repository.isPrivate`
- `commitContributionsByRepository.contributions(first: 100).pageInfo.hasNextPage`
- `commitContributionsByRepository.contributions.pageInfo.endCursor`
- `commitContributionsByRepository.contributions.nodes.occurredAt`
- `commitContributionsByRepository.contributions.nodes.commitCount`
- `commitContributionsByRepository.contributions.nodes.isRestricted`
- `issueContributionsByRepository(maxRepositories: 100)` with the same repository and page fields, and `contributions.nodes.occurredAt` / `isRestricted`
- `pullRequestContributionsByRepository(maxRepositories: 100)` with the same repository and page fields, and `contributions.nodes.occurredAt` / `isRestricted`
- `pullRequestReviewContributionsByRepository(maxRepositories: 100)` with the same repository and page fields, and `contributions.nodes.occurredAt` / `isRestricted`

If a window reports more contributing repositories than the API returns, the run fails with a public error that does not name repositories.

## `IssueContributionsPage`

Variables: `$login`, `$from`, `$to`, `$after`

Used only when an `issueContributionsByRepository` connection reports another page. Pagination then walks `issueContributions` and groups nodes by repository id.

- `issueContributions(first: 100, after: $after).pageInfo.hasNextPage`
- `issueContributions.pageInfo.endCursor`
- `issueContributions.nodes.occurredAt`
- `issueContributions.nodes.isRestricted`
- `issueContributions.nodes.issue.repository.id`
- `issueContributions.nodes.issue.repository.nameWithOwner`
- `issueContributions.nodes.issue.repository.isPrivate`

## `PullRequestContributionsPage`

Variables: `$login`, `$from`, `$to`, `$after`

Used only when a `pullRequestContributionsByRepository` connection reports another page.

- `pullRequestContributions(first: 100, after: $after)` with the same page fields, plus `nodes.pullRequest.repository.id`, `nameWithOwner`, and `isPrivate`

## `PullRequestReviewContributionsPage`

Variables: `$login`, `$from`, `$to`, `$after`

Used only when a `pullRequestReviewContributionsByRepository` connection reports another page.

- `pullRequestReviewContributions(first: 100, after: $after)` with the same page fields, plus `nodes.repository.id`, `nameWithOwner`, and `isPrivate`

## `CommitContributionsByRepositoryPage`

Variables: `$login`, `$from`, `$to`, `$after`

Used only when a `commitContributionsByRepository` group reports another page of commit days. GitHub has no collection-level `commitContributions` connection, so remaining days are read from `commitContributionsByRepository.contributions(first: 100, after: $after)` in the same `[from, to]` window. Follow-up pages keep only the overflowing repository, deduplicate by repository id and `occurredAt`, and sort by `occurredAt` then repository id.

- `commitContributionsByRepository(maxRepositories: 100).repository.id`
- `commitContributionsByRepository.repository.nameWithOwner`
- `commitContributionsByRepository.repository.isPrivate`
- `commitContributionsByRepository.contributions(first: 100, after: $after).pageInfo.hasNextPage`
- `commitContributionsByRepository.contributions.pageInfo.endCursor`
- `commitContributionsByRepository.contributions.nodes.occurredAt`
- `commitContributionsByRepository.contributions.nodes.commitCount`
- `commitContributionsByRepository.contributions.nodes.isRestricted`

## `RepositoryLanguages`

Variables: `$id`, `$after`

Used only when a repository `languages` connection reports another page. The repository is addressed by GraphQL node id.

- `node.id`
- `node.languages(first: 100, after: $after, orderBy: { field: SIZE, direction: DESC }).pageInfo.hasNextPage`
- `node.languages.pageInfo.endCursor`
- `node.languages.edges.size`
- `node.languages.edges.node.name`

## `RepositoryStargazers`

Variables: `$id`, `$after`

The repository is addressed by GraphQL node id after the `exclude_repos` step.

- `node.id`
- `node.stargazers(first: 100, after: $after).pageInfo.hasNextPage`
- `node.stargazers.pageInfo.endCursor`
- `node.stargazers.edges.starredAt`

Stargazer user identities are not requested.

GitHub Apps and `GITHUB_TOKEN` cannot list GraphQL stargazers for repositories they do not administer. When that field returns a permission error, Obelisk reads public daily counts from `GET /repos/{owner}/{repo}/stargazers/history` and keeps the repository `stargazerCount` if history is also unavailable.
