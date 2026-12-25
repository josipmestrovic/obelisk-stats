import { compareText } from "../compare.js";
import type { NormalizedConfig } from "../config/types.js";
import type {
  PrivacySafeDataset,
  PublicRepositoryView,
  RedactedRepository,
} from "../privacy/redact.js";
import { filterItems } from "./filter-items.js";
import {
  EMPTY_MESSAGES,
  type PublicRepositoryCard,
  type RepositoriesCardModel,
  type RepositoriesItem,
} from "./types.js";

export const REPOSITORIES_ITEM_IDS = [
  "owned_public",
  "stars",
  "forks",
  "cards",
] as const;

const LABELS: Record<"owned_public" | "stars" | "forks", string> = {
  owned_public: "Owned public repositories",
  stars: "Stars",
  forks: "Forks",
};

function isPublicRepository(
  repository: RedactedRepository,
): repository is PublicRepositoryView {
  return repository.visibility === "public";
}

function primaryLanguage(languages: Record<string, number>): string | null {
  const ranked = Object.entries(languages).sort((left, right) => {
    if (right[1] !== left[1]) {
      return right[1] - left[1];
    }
    return compareText(left[0], right[0]);
  });
  return ranked[0]?.[0] ?? null;
}

function publicCards(
  repositories: readonly RedactedRepository[],
): PublicRepositoryCard[] {
  return repositories
    .filter(isPublicRepository)
    .filter((repository) => repository.owned)
    .sort((left, right) => compareText(left.nameWithOwner, right.nameWithOwner))
    .map((repository) => ({
      name: repository.name,
      nameWithOwner: repository.nameWithOwner,
      description: repository.description,
      url: repository.url,
      stars: repository.stargazerCount,
      forks: repository.forkCount,
      language: primaryLanguage(repository.languages),
    }));
}

export function buildRepositoriesCard(
  dataset: PrivacySafeDataset,
  config: NormalizedConfig,
): RepositoriesCardModel {
  const slice = dataset.plugins.repositories;
  const selected = filterItems(
    REPOSITORIES_ITEM_IDS,
    config.plugins.repositories.include,
    config.plugins.repositories.exclude,
  );
  if (selected.length === 0) {
    return {
      plugin: "repositories",
      title: "Repositories",
      empty: true,
      emptyMessage: EMPTY_MESSAGES.repositories,
      items: [],
      cards: [],
    };
  }

  const summary: Record<"owned_public" | "stars" | "forks", RepositoriesItem> = {
    owned_public: {
      id: "owned_public",
      label: LABELS.owned_public,
      value: slice.repositoriesSummary.ownedPublic,
    },
    stars: {
      id: "stars",
      label: LABELS.stars,
      value: slice.repositoriesSummary.stars,
    },
    forks: {
      id: "forks",
      label: LABELS.forks,
      value: slice.repositoriesSummary.forks,
    },
  };

  const items: RepositoriesItem[] = [];
  for (const id of selected) {
    if (id === "owned_public" || id === "stars" || id === "forks") {
      items.push(summary[id]);
    }
  }

  const cards = selected.includes("cards")
    ? publicCards(slice.repositories)
    : [];

  return {
    plugin: "repositories",
    title: "Repositories",
    empty: false,
    emptyMessage: null,
    items,
    cards,
  };
}
