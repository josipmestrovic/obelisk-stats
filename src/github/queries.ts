/**
 * Every GitHub GraphQL operation used by Obelisk is a static string in this file.
 * Variables are passed separately. Query text never interpolates config values.
 */

export const VIEWER_AND_USER = `
query ViewerAndUser($login: String!) {
  viewer {
    login
  }
  user(login: $login) {
    login
    createdAt
    followers {
      totalCount
    }
    following {
      totalCount
    }
    organizations {
      totalCount
    }
    contributionsCollection {
      contributionYears
    }
  }
}
`;

export const OWNED_REPOSITORIES = `
query OwnedRepositories($login: String!, $after: String) {
  user(login: $login) {
    repositories(
      first: 100
      after: $after
      ownerAffiliations: [OWNER]
      orderBy: { field: UPDATED_AT, direction: DESC }
    ) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        id
        name
        nameWithOwner
        isPrivate
        isFork
        description
        url
        stargazerCount
        forkCount
        owner {
          login
        }
        repositoryTopics(first: 20) {
          nodes {
            topic {
              name
            }
          }
        }
        languages(first: 100, orderBy: { field: SIZE, direction: DESC }) {
          pageInfo {
            hasNextPage
            endCursor
          }
          edges {
            size
            node {
              name
            }
          }
        }
      }
    }
  }
}
`;

export const CONTRIBUTED_REPOSITORIES = `
query ContributedRepositories($login: String!, $after: String) {
  user(login: $login) {
    repositoriesContributedTo(
      first: 100
      after: $after
      includeUserRepositories: true
      contributionTypes: [COMMIT, ISSUE, PULL_REQUEST, PULL_REQUEST_REVIEW]
    ) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        id
        name
        nameWithOwner
        isPrivate
        isFork
        description
        url
        stargazerCount
        forkCount
        owner {
          login
        }
        repositoryTopics(first: 20) {
          nodes {
            topic {
              name
            }
          }
        }
        languages(first: 100, orderBy: { field: SIZE, direction: DESC }) {
          pageInfo {
            hasNextPage
            endCursor
          }
          edges {
            size
            node {
              name
            }
          }
        }
      }
    }
  }
}
`;

export const CONTRIBUTION_WINDOW = `
query ContributionWindow($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      startedAt
      endedAt
      totalRepositoriesWithContributedCommits
      totalRepositoriesWithContributedIssues
      totalRepositoriesWithContributedPullRequests
      totalRepositoriesWithContributedPullRequestReviews
      commitContributionsByRepository(maxRepositories: 100) {
        repository {
          id
          nameWithOwner
          isPrivate
        }
        contributions(first: 100) {
          pageInfo {
            hasNextPage
            endCursor
          }
          nodes {
            occurredAt
            commitCount
            isRestricted
          }
        }
      }
      issueContributionsByRepository(maxRepositories: 100) {
        repository {
          id
          nameWithOwner
          isPrivate
        }
        contributions(first: 100) {
          pageInfo {
            hasNextPage
            endCursor
          }
          nodes {
            occurredAt
            isRestricted
          }
        }
      }
      pullRequestContributionsByRepository(maxRepositories: 100) {
        repository {
          id
          nameWithOwner
          isPrivate
        }
        contributions(first: 100) {
          pageInfo {
            hasNextPage
            endCursor
          }
          nodes {
            occurredAt
            isRestricted
          }
        }
      }
      pullRequestReviewContributionsByRepository(maxRepositories: 100) {
        repository {
          id
          nameWithOwner
          isPrivate
        }
        contributions(first: 100) {
          pageInfo {
            hasNextPage
            endCursor
          }
          nodes {
            occurredAt
            isRestricted
          }
        }
      }
    }
  }
}
`;

export const CONTRIBUTION_WINDOW_PAGE = `
query ContributionWindowPage(
  $login: String!
  $from: DateTime!
  $to: DateTime!
  $commitAfter: String
  $issueAfter: String
  $pullRequestAfter: String
  $reviewAfter: String
) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      commitContributions(first: 100, after: $commitAfter) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          occurredAt
          commitCount
          isRestricted
          repository {
            id
            nameWithOwner
            isPrivate
          }
        }
      }
      issueContributions(first: 100, after: $issueAfter) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          occurredAt
          isRestricted
          issue {
            repository {
              id
              nameWithOwner
              isPrivate
            }
          }
        }
      }
      pullRequestContributions(first: 100, after: $pullRequestAfter) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          occurredAt
          isRestricted
          pullRequest {
            repository {
              id
              nameWithOwner
              isPrivate
            }
          }
        }
      }
      pullRequestReviewContributions(first: 100, after: $reviewAfter) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          occurredAt
          isRestricted
          repository {
            id
            nameWithOwner
            isPrivate
          }
        }
      }
    }
  }
}
`;

export const REPOSITORY_STARGAZERS = `
query RepositoryStargazers($id: ID!, $after: String) {
  node(id: $id) {
    ... on Repository {
      id
      stargazers(first: 100, after: $after) {
        pageInfo {
          hasNextPage
          endCursor
        }
        edges {
          starredAt
        }
      }
    }
  }
}
`;

export const REPOSITORY_LANGUAGES = `
query RepositoryLanguages($id: ID!, $after: String) {
  node(id: $id) {
    ... on Repository {
      id
      languages(first: 100, after: $after, orderBy: { field: SIZE, direction: DESC }) {
        pageInfo {
          hasNextPage
          endCursor
        }
        edges {
          size
          node {
            name
          }
        }
      }
    }
  }
}
`;

export const GRAPHQL_OPERATIONS = {
  ViewerAndUser: VIEWER_AND_USER,
  OwnedRepositories: OWNED_REPOSITORIES,
  ContributedRepositories: CONTRIBUTED_REPOSITORIES,
  ContributionWindow: CONTRIBUTION_WINDOW,
  ContributionWindowPage: CONTRIBUTION_WINDOW_PAGE,
  RepositoryStargazers: REPOSITORY_STARGAZERS,
  RepositoryLanguages: REPOSITORY_LANGUAGES,
} as const;

export type GraphQLOperationName = keyof typeof GRAPHQL_OPERATIONS;
