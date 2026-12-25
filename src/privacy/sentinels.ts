export const PRIVACY_SENTINELS = [
  "PRIV_SENTINEL_REPO_9f3a",
  "PRIV_SENTINEL_OWNED_9f3a",
  "PRIV_SENTINEL_DESC_9f3a",
  "PRIV_SENTINEL_TOPIC_9f3a",
  "PRIV_SENTINEL_OWNER_9f3a",
] as const;

export function findSentinel(
  value: string,
  sentinels: readonly string[] = PRIVACY_SENTINELS,
): string | undefined {
  for (const sentinel of sentinels) {
    if (sentinel.length > 0 && value.includes(sentinel)) {
      return sentinel;
    }
  }
  return undefined;
}

export function assertNoSentinels(
  value: string,
  context: string,
  sentinels: readonly string[] = PRIVACY_SENTINELS,
): void {
  const found = findSentinel(value, sentinels);
  if (found !== undefined) {
    throw new Error(`${context} leaked a private identifier`);
  }
}

export function scanUnknown(
  value: unknown,
  context: string,
  sentinels: readonly string[] = PRIVACY_SENTINELS,
): void {
  assertNoSentinels(JSON.stringify(value), context, sentinels);
}

export function redactForbidden(
  value: string,
  forbidden: readonly string[],
): string {
  let output = value;
  const ordered = [...forbidden]
    .filter((item) => item.length > 0)
    .sort((left, right) => right.length - left.length);
  for (const item of ordered) {
    if (output.includes(item)) {
      output = output.split(item).join("[redacted]");
    }
  }
  return output;
}
