# Data fetched

Obelisk requests only the GraphQL fields listed below. Every operation is a static string in `src/github/queries.ts`. Variables are sent separately. Config values are never interpolated into query text.

Repository-specific follow-up queries use node ids collected from earlier queries.

## `ViewerAndUser`

Variables: `$login`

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

## `ContributionWindowPage`

Variables: `$login`, `$from`, `$to`, `$commitAfter`, `$issueAfter`, `$pullRequestAfter`, `$reviewAfter`

Used only when a by-repository contribution connection reports another page. Pagination then walks the matching collection connection and groups nodes by repository id.

- `commitContributions(first: 100, after: $commitAfter).pageInfo.hasNextPage`
- `commitContributions.pageInfo.endCursor`
- `commitContributions.nodes.occurredAt`
- `commitContributions.nodes.commitCount`
- `commitContributions.nodes.isRestricted`
- `commitContributions.nodes.repository.id`
- `commitContributions.nodes.repository.nameWithOwner`
- `commitContributions.nodes.repository.isPrivate`
- `issueContributions(first: 100, after: $issueAfter)` with the same page fields, plus `nodes.issue.repository.id`, `nameWithOwner`, and `isPrivate`
- `pullRequestContributions(first: 100, after: $pullRequestAfter)` with the same page fields, plus `nodes.pullRequest.repository.id`, `nameWithOwner`, and `isPrivate`
- `pullRequestReviewContributions(first: 100, after: $reviewAfter)` with the same page fields, plus `nodes.repository.id`, `nameWithOwner`, and `isPrivate`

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
