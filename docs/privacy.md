# Privacy

Private repository names, descriptions, URLs, topics, and owners must never appear in SVGs, snippets, logs, commit messages, Action outputs, or dry-run reports.

## Boundary

Internal raw records may contain private identifiers. The privacy boundary is `src/privacy/redact.ts`.

Pipeline order:

1. Load and validate config
2. Fetch GitHub data with static GraphQL queries
3. Apply `exclude_repos` while raw names still exist
4. Redact remaining private repositories into opaque numeric buckets
5. Run plugins on the privacy-safe dataset
6. Log only after redaction, through `src/privacy/log.ts`

After redaction, a private repository keeps counts, language sizes, star events, and contribution days. It does not keep a name, description, URL, topics, or owner.

Display filters (`include` / `exclude`, `groups`, `show_percentages`) run in plugins, after redaction. Those filters operate on public item ids and language labels.

## `include_private`

- `false` (default): private repositories are omitted from aggregates.
- `true`: private repositories affect numbers only.

Private star history is added to the unlabeled stargazer total when `include_private` is `true`. Repositories cards never list private repositories.

## `exclude_repos` and logs

A private name listed in `exclude_repos` is not written to logs, even as “excluded X”. Matched private repositories appear only as `matched_private` counts. Unmatched exclude entries appear only as a count, because an unmatched name may be a private repository the token cannot see.

Public excluded repository names may be listed. Config files may contain private names because the user wrote them. Runtime output still must not echo a name that matches a private repository or that matches nothing.

Dry-run reports, Action outputs, and commit messages follow the same rule. Action outputs expose exclusion counts and hidden plugin item ids only.

The commit message is `output.commit_message`, or `Update Obelisk stats`. The Action generate step rejects a commit message that contains a private identifier or a public repository name from the dataset. Private identifiers match as substrings. Public `owner/name` values match as substrings. Bare public names match as whole tokens. A period is a token boundary unless the repository name itself contains a dot, so a bare name does not match inside a dotted filename.

## Logging

All runtime log lines go through `src/privacy/log.ts`. The logger scans each line for private identifiers collected from the fetched dataset and replaces any match before the line is stored or written.

Fetch progress is logged only after redaction. Token values are never logged.

## GraphQL

Every GraphQL operation is a static string in `src/github/queries.ts`. Repository-specific follow-up queries use node ids collected from earlier queries. Private names are never interpolated into query text.

When `include_private` is `false`, Obelisk does not query `viewer` and requests only public repositories. GraphQL failures log the operation name, HTTP status, and sanitized error type, code, and field path. Tokens, repository names, descriptions, and other private metadata stay out of those messages.

See [`docs/data-fetched.md`](data-fetched.md) for every GraphQL field requested.

## Tests

Fixture sentinels `PRIV_SENTINEL_REPO_9f3a`, `PRIV_SENTINEL_OWNED_9f3a`, `PRIV_SENTINEL_DESC_9f3a`, `PRIV_SENTINEL_TOPIC_9f3a`, and `PRIV_SENTINEL_OWNER_9f3a` are asserted absent from the redacted dataset, logs, SVGs, snippets, dry-run reports, Action outputs, and commit messages.
