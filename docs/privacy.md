# Privacy

Private repository names, descriptions, URLs, topics, and owners must never appear in SVGs, snippets, logs, commit messages, action outputs, or dry-run reports.

## Boundary

Internal raw records may contain private identifiers. The privacy boundary is `src/privacy/redact.ts`.

Pipeline order:

1. Load and validate config
2. Fetch GitHub data with static GraphQL queries
3. Apply `exclude_repos` while raw names still exist
4. Redact remaining private repositories into opaque numeric buckets
5. Log only after redaction, through `src/privacy/log.ts`

After redaction, a private repository keeps counts, language sizes, star events, and contribution days. It does not keep a name, description, URL, topics, or owner.

## `include_private`

- `false` (default): private repositories are omitted from aggregates.
- `true`: private repositories affect numbers only.

Private star history is added to the unlabeled stargazer total when `include_private` is `true`. Repositories cards never list private repositories.

## `exclude_repos` and logs

A private name listed in `exclude_repos` is not written to logs, even as “excluded X”. Matched private repositories appear only as `matched_private` counts. Unmatched exclude entries appear only as a count, because an unmatched name may be a private repository the token cannot see.

Public excluded repository names may be listed. Config files may contain private names because the user wrote them. Runtime output still must not echo a name that matches a private repository or that matches nothing.

Dry-run reports, Action outputs, and commit messages follow the same rule. Action outputs expose exclusion counts and hidden plugin item ids only.

## Logging

All runtime log lines go through `src/privacy/log.ts`. The logger scans each line for private identifiers collected from the fetched dataset and replaces any match before the line is stored or written.

Fetch progress is logged only after redaction.

## GraphQL

Every operation is a static string in `src/github/queries.ts`. Repository-specific follow-up queries use node ids collected from earlier queries. Private names are never interpolated into query text.

See [`docs/data-fetched.md`](data-fetched.md) for every GraphQL field requested.
