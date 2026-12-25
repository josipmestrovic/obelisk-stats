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

export const USER_PROFILE = `
query UserProfile($login: String!) {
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

export const USER_PROFILE_WITHOUT_ORGANIZATIONS = `
query UserProfileWithoutOrganizations($login: String!) {
  user(login: $login) {
    login
    createdAt
    followers {
      totalCount
    }
    following {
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

export const OWNED_REPOSITORIES_PUBLIC = `
query OwnedRepositoriesPublic($login: String!, $after: String) {
  user(login: $login) {
    repositories(
      first: 100
      after: $after
      privacy: PUBLIC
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

export const CONTRIBUTED_REPOSITORIES_PUBLIC = `
query ContributedRepositoriesPublic($login: String!, $after: String) {
  user(login: $login) {
    repositoriesContributedTo(
      first: 100
      after: $after
      includeUserRepositories: true
      privacy: PUBLIC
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

export const ISSUE_CONTRIBUTIONS_PAGE = `
query IssueContributionsPage(
  $login: String!
  $from: DateTime!
  $to: DateTime!
  $after: String
) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      issueContributions(first: 100, after: $after) {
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
    }
  }
}
`;

export const PULL_REQUEST_CONTRIBUTIONS_PAGE = `
query PullRequestContributionsPage(
  $login: String!
  $from: DateTime!
  $to: DateTime!
  $after: String
) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      pullRequestContributions(first: 100, after: $after) {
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
    }
  }
}
`;

export const PULL_REQUEST_REVIEW_CONTRIBUTIONS_PAGE = `
query PullRequestReviewContributionsPage(
  $login: String!
  $from: DateTime!
  $to: DateTime!
  $after: String
) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      pullRequestReviewContributions(first: 100, after: $after) {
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

export const COMMIT_CONTRIBUTIONS_BY_REPOSITORY_PAGE = `
query CommitContributionsByRepositoryPage(
  $login: String!
  $from: DateTime!
  $to: DateTime!
  $after: String
) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      commitContributionsByRepository(maxRepositories: 100) {
        repository {
          id
          nameWithOwner
          isPrivate
        }
        contributions(first: 100, after: $after) {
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
  UserProfile: USER_PROFILE,
  UserProfileWithoutOrganizations: USER_PROFILE_WITHOUT_ORGANIZATIONS,
  OwnedRepositories: OWNED_REPOSITORIES,
  OwnedRepositoriesPublic: OWNED_REPOSITORIES_PUBLIC,
  ContributedRepositories: CONTRIBUTED_REPOSITORIES,
  ContributedRepositoriesPublic: CONTRIBUTED_REPOSITORIES_PUBLIC,
  ContributionWindow: CONTRIBUTION_WINDOW,
  IssueContributionsPage: ISSUE_CONTRIBUTIONS_PAGE,
  PullRequestContributionsPage: PULL_REQUEST_CONTRIBUTIONS_PAGE,
  PullRequestReviewContributionsPage: PULL_REQUEST_REVIEW_CONTRIBUTIONS_PAGE,
  CommitContributionsByRepositoryPage: COMMIT_CONTRIBUTIONS_BY_REPOSITORY_PAGE,
  RepositoryStargazers: REPOSITORY_STARGAZERS,
  RepositoryLanguages: REPOSITORY_LANGUAGES,
} as const;

export type GraphQLOperationName = keyof typeof GRAPHQL_OPERATIONS;
