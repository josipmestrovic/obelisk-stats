import { DEFAULT_COMMIT_MESSAGE } from "../config/defaults.js";
import type { PrivacySafeDataset, PublicRepositoryView } from "../privacy/redact.js";

export interface CommitMessageDataset {
  privateIdentifiers: readonly string[];
  publicNames: readonly string[];
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isNameChar(value: string | undefined): boolean {
  return value !== undefined && /[A-Za-z0-9_-]/.test(value);
}

function isTokenBoundary(
  message: string,
  index: number,
  side: "before" | "after",
  valueHasDot: boolean,
): boolean {
  if (index < 0 || index >= message.length) {
    return true;
  }
  const current = message[index];
  if (isNameChar(current)) {
    return false;
  }
  if (!valueHasDot && current === ".") {
    const neighbor = side === "before" ? message[index - 1] : message[index + 1];
    if (isNameChar(neighbor)) {
      return false;
    }
  }
  return true;
}

function containsWholeToken(message: string, value: string): boolean {
  if (value.length === 0) {
    return false;
  }
  const valueHasDot = value.includes(".");
  const pattern = new RegExp(escapeRegExp(value), "g");
  for (const match of message.matchAll(pattern)) {
    const start = match.index ?? 0;
    const end = start + value.length;
    if (
      isTokenBoundary(message, start - 1, "before", valueHasDot) &&
      isTokenBoundary(message, end, "after", valueHasDot)
    ) {
      return true;
    }
  }
  return false;
}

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

export function commitMessageDataset(
  dataset: PrivacySafeDataset,
  privateIdentifiers: readonly string[],
): CommitMessageDataset {
  return {
    privateIdentifiers,
    publicNames: publicRepositoryNames(dataset),
  };
}

export function commitMessageContainsDataset(
  message: string,
  datasetValues: CommitMessageDataset,
): boolean {
  for (const value of datasetValues.privateIdentifiers) {
    if (value.length > 0 && message.includes(value)) {
      return true;
    }
  }
  for (const value of datasetValues.publicNames) {
    if (value.includes("/") || value.includes("://")) {
      if (message.includes(value)) {
        return true;
      }
      continue;
    }
    if (containsWholeToken(message, value)) {
      return true;
    }
  }
  return false;
}

export function assertCommitMessageSafe(
  message: string,
  datasetValues: CommitMessageDataset,
): void {
  if (commitMessageContainsDataset(message, datasetValues)) {
    throw new Error("Commit message must not contain repository data");
  }
}

export function resolveCommitMessage(
  configured: string | undefined,
  datasetValues: CommitMessageDataset,
): string {
  const message =
    configured !== undefined && configured.length > 0
      ? configured
      : DEFAULT_COMMIT_MESSAGE;
  assertCommitMessageSafe(message, datasetValues);
  return message;
}
