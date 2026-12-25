# Changelog

All notable changes to this project are documented in this file by hand. This repository does not create tags or releases from CI. A human writes the release heading, tag, and GitHub Release. See [`docs/release.md`](docs/release.md).

## Unreleased

These notes cover the v1 work through Phase 5. They stay under **Unreleased** until a human publishes a release.

### Visual redesign and star totals

- Cards use title icons, row icons, tighter chrome, and a single composite footer.
- The isometric calendar draws lifted 3D towers whose height follows contribution level.
- Streaks show hero day counts and a 12-week contributions-per-week area sparkline.
- Languages keep color dots and thin bars when `show_percentages` is `false`.
- Achievements render as a compact two-column badge grid.
- Composite layout pairs cards in a new order and stretches two-column rows to equal height.
- Stars and forks count owned repositories only. Root `exclude_forks` defaults to `true` and also drops owned forks from star history and achievement stars.

### Fixed

- Public runs with `include_private: false` no longer query GraphQL `viewer`, so GitHub Actions `GITHUB_TOKEN` can load profile data. Private runs still require `viewer.login` to match `config.user`.
- GraphQL stargazer listing permission errors fall back to the public star-history API instead of failing the run.
- GitHub GraphQL failures now report a sanitized operation name, HTTP status, and error type/code/path.
- Contribution pagination now uses GitHub's real `ContributionsCollection` schema. Issues, pull requests, and reviews page through their own collection connections. Commit days page through `commitContributionsByRepository.contributions` because `commitContributions` is not a field.

### Filter features

- Per-card `include` / `exclude` on commits, activity, repositories, community, streaks, achievements, languages, and stargazers. If both keys are set, `include` wins and the loader warns.
- Languages `show_percentages: false` hides percentage numbers and keeps color dots and thin bars. Languages `groups` merge member languages before sorting.
- Global and per-plugin `exclude_repos` drop matching repositories from rebuilt aggregates. Matching happens before redaction. Private matches and unmatched entries are reported as counts only.

### Added

- Phase 1 skeleton: TypeScript package, schema stub, CI, composite action stub, example config, and third-party notices.
- Phase 2 data layer: config loader, full JSON Schema, static GraphQL queries, `exclude_repos`, privacy redaction, and sentinel tests.
- Phase 2 review fixes: language pagination, star history clipped to `as_of`, deterministic sorts, and privacy-safe error messages.
- Phase 3 renderer: plugin card models, include/exclude filters, languages groups and `show_percentages`, deterministic SVG cards, README snippet, snapshot tests, and per-plugin docs.
- Phase 3 review fixes: locale-independent sorts, layout, and empty-state cards.
- Phase 4 CLI and Action: full CLI flags, composite Action build/run/commit steps, privacy-safe dry-run report, generated file writes, and sentinel tests for logs, dry-run, outputs, and commit messages.
- Phase 4 review fixes: output-branch fetch/checkout, commit-message matching, snippet output paths, workspace confinement, stale SVG cleanup, and required commit token.
- Phase 4 follow-up review fixes: exact remote branch lookup, symlink-safe output directories, period boundaries in commit messages, and tracked-only stale file staging.
- Phase 4 path review fixes: re-check output directories after switching to the output branch, keep commit paths stable when the workspace path is a symlink, and avoid matching repository names inside dotted filenames.
- Phase 5 documentation: final README, config/privacy/CLI/Action/plugin docs, migration notes, profile-repo PR plan, and manual release instructions.

### Documentation

- README now includes install and usage, privacy summary, plugin index, example config, Action snippet, and attribution.
- Migration notes map the current profile plugin list onto Obelisk config.
- Release instructions keep tagging and GitHub Releases human-only.
