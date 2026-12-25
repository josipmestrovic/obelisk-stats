# Changelog

All notable changes to this project are documented in this file by hand. This repository does not create tags or releases from CI.

## Unreleased

### Added

- Phase 1 skeleton: TypeScript package, schema stub, CI, composite action stub, example config, and third-party notices.
- Phase 2 data layer: config loader, full JSON Schema, static GraphQL queries, `exclude_repos`, privacy redaction, and sentinel tests.
- Phase 2 review fixes: language pagination, star history clipped to `as_of`, deterministic sorts, and privacy-safe error messages.
- Phase 3 renderer: plugin card models, include/exclude filters, languages groups and `show_percentages`, deterministic SVG cards, README snippet, snapshot tests, and per-plugin docs.
- Phase 4 CLI and Action: full CLI flags, composite Action build/run/commit steps, privacy-safe dry-run report, generated file writes, and sentinel tests for logs, dry-run, outputs, and commit messages.
- Phase 4 review fixes: output-branch fetch/checkout, commit-message matching, snippet output paths, workspace confinement, stale SVG cleanup, and required commit token.
- Phase 4 follow-up review fixes: exact remote branch lookup, symlink-safe output directories, period boundaries in commit messages, and tracked-only stale file staging.
- Phase 4 path review fixes: re-check output directories after switching to the output branch, keep commit paths stable when the workspace path is a symlink, and avoid matching repository names inside dotted filenames.
