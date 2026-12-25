export function repositoryCountsTowardStars(
  repository: { owned: boolean; isFork: boolean },
  excludeForks: boolean,
): boolean {
  if (!repository.owned) {
    return false;
  }
  if (excludeForks && repository.isFork) {
    return false;
  }
  return true;
}
