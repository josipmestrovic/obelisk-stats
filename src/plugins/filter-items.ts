/**
 * Shared include/exclude rule for plugin item ids and post-group language labels.
 *
 * 1. If include is present and non-empty, keep only those ids, in include order.
 * 2. Else if exclude is present, drop those ids and keep canonical order.
 * 3. Else show all items in canonical order.
 */
export function filterItems(
  canonical: readonly string[],
  include: readonly string[] | undefined,
  exclude: readonly string[] | undefined,
): string[] {
  const allowed = new Set(canonical);
  if (include !== undefined && include.length > 0) {
    return include.filter((id) => allowed.has(id));
  }
  if (exclude !== undefined && exclude.length > 0) {
    const dropped = new Set(exclude);
    return canonical.filter((id) => !dropped.has(id));
  }
  return [...canonical];
}
