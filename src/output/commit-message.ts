import { DEFAULT_COMMIT_MESSAGE } from "../config/defaults.js";
import type { PrivacySafeDataset, PublicRepositoryView } from "../privacy/redact.js";
import { findSentinel } from "../privacy/sentinels.js";

export function publicRepositoryNames(dataset: PrivacySafeDataset): string[] {
  const names = new Set<string>();
  const collect = (repositories: PrivacySafeDataset["global"]["repositories"]): void => {
    for (const repository of repositories) {
      if (repository.visibility !== "public") {
        continue;
      }
      const view: PublicRepositoryView = repository;
      names.add(view.name);
      names.add(view.nameWithOwner);
      names.add(view.owner);
    }
  };
  collect(dataset.global.repositories);
  for (const slice of Object.values(dataset.plugins)) {
    collect(slice.repositories);
  }
  for (const name of dataset.exclude.matchedPublic) {
    names.add(name);
    const slash = name.lastIndexOf("/");
    if (slash >= 0) {
      names.add(name.slice(slash + 1));
    }
  }
  return [...names].filter((value) => value.length > 0);
}

export function commitMessageContainsDataset(
  message: string,
  datasetValues: readonly string[],
): boolean {
  return findSentinel(message, datasetValues) !== undefined;
}

export function assertCommitMessageSafe(
  message: string,
  datasetValues: readonly string[],
): void {
  if (commitMessageContainsDataset(message, datasetValues)) {
    throw new Error("Commit message must not contain repository data");
  }
}

export function resolveCommitMessage(
  configured: string | undefined,
  datasetValues: readonly string[],
): string {
  const message =
    configured !== undefined && configured.length > 0
      ? configured
      : DEFAULT_COMMIT_MESSAGE;
  assertCommitMessageSafe(message, datasetValues);
  return message;
}
