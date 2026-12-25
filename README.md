# Obelisk

Static SVG statistics cards for GitHub profile READMEs.

Obelisk reads `.github/obelisk.yml`, fetches GitHub data, redacts private identifiers, and writes deterministic SVG cards plus a README snippet.

## Install

Requires Node 20.

```bash
git clone https://github.com/josipmestrovic/obelisk-stats.git
cd obelisk-stats
npm ci
npm run build
```

Compiled `dist/` output is not committed. The composite Action builds from source by default.

## Usage

### CLI

Set a read-only GitHub token, then generate cards:

```bash
export OBELISK_TOKEN=...
node dist/cli.js --config .github/obelisk.yml --out ./out
node dist/cli.js --dry-run
```

`--dry-run` prints a privacy-safe filter report and writes no files. The CLI never commits.

Full flag list: [`docs/cli.md`](docs/cli.md).

### GitHub Action

When `include_private` is `false`, the workflow `GITHUB_TOKEN` can supply public profile data. Store a read-only PAT as `OBELISK_TOKEN` when private aggregate access is needed. The workflow `GITHUB_TOKEN` remains the commit token.

```yaml
name: Obelisk profile cards
on:
  schedule:
    - cron: "17 5 * * *"
  workflow_dispatch:
permissions:
  contents: write
jobs:
  obelisk:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: josipmestrovic/obelisk-stats@COMMIT_SHA
        with:
          token: ${{ secrets.OBELISK_TOKEN }}
          config: .github/obelisk.yml
          build_from_source: true
```

Pin `COMMIT_SHA` to a reviewed commit, or to a tag after a human publishes a release. `build_from_source` defaults to `true`.

Full Action reference: [`docs/action.md`](docs/action.md).

## Example config

Copy [`examples/obelisk.yml`](examples/obelisk.yml) to `.github/obelisk.yml` and set `user`. The example demonstrates the three filter features: per-card `include` / `exclude`, languages `show_percentages: false` with `groups`, and `exclude_repos`.

```yaml
user: josipmestrovic
timezone: Europe/Zagreb
include_private: false
theme: both
columns: 2
exclude_forks: true
exclude_repos:
  - josipmestrovic/josipmestrovic
  - josipmestrovic/obelisk-stats

output:
  branch: metrics
  dir: .
  commit_message: "Update Obelisk stats"

plugins:
  activity:
    exclude: [contributed_to]

  languages:
    top: 8
    show_percentages: false
    exclude: [HTML, CSS, Shell, PLpgSQL, jq, Dockerfile]
    groups:
      "JS / TS": [JavaScript, TypeScript]

  streaks: {}

  calendar:
    style: isometric

  commits:
    include: [avg_per_day]

  repositories:
    exclude: [cards]

  community: {}

  achievements:
    exclude: [languages]

  stargazers: {}
```

Every plugin always renders. Omitting a plugin key keeps that plugin enabled with defaults. Combined `profile.light.svg` / `profile.dark.svg` stacks the cards in this order: `commits`, `activity`, `repositories`, `community`, `streaks`, `achievements`, `languages`, `stargazers`, `calendar`. Two-column rows stretch paired cards to the same height.

Full config reference: [`docs/configuration.md`](docs/configuration.md).

## Plugin index

Each plugin emits a light and/or dark SVG. Cards are 495 pixels wide. The calendar card is full width and defaults to isometric. The composite profile image ends with one `made with Obelisk` footer. Per-plugin SVGs have no footer.

| Plugin | Card | Docs |
| --- | --- | --- |
| `commits` | Total commits, average per day, highest day | [`docs/plugins/commits.md`](docs/plugins/commits.md) |
| `activity` | Commits, pull requests opened, issues opened, contributed-to count | [`docs/plugins/activity.md`](docs/plugins/activity.md) |
| `repositories` | Owned public count, owned non-fork stars and forks, public repository cards | [`docs/plugins/repositories.md`](docs/plugins/repositories.md) |
| `community` | Followers, following, organizations | [`docs/plugins/community.md`](docs/plugins/community.md) |
| `streaks` | Current streak, longest streak, active days | [`docs/plugins/streaks.md`](docs/plugins/streaks.md) |
| `achievements` | S/A/B/C badges from aggregate thresholds | [`docs/plugins/achievements.md`](docs/plugins/achievements.md) |
| `languages` | Ranked languages, optional groups, optional percentages | [`docs/plugins/languages.md`](docs/plugins/languages.md) |
| `calendar` | Full-width contribution grid | [`docs/plugins/calendar.md`](docs/plugins/calendar.md) |
| `stargazers` | Unlabeled star total and sparkline | [`docs/plugins/stargazers.md`](docs/plugins/stargazers.md) |

The snippet generator writes a README `<picture>` block between `<!-- OBELISK:START -->` and `<!-- OBELISK:END -->`.

## Privacy

`include_private` may affect numeric aggregates only. Private repository names, descriptions, URLs, topics, and owners stay out of SVGs, snippets, logs, commit messages, Action outputs, and dry-run reports. Redaction happens before plugins, logging, or snippet generation.

`exclude_repos` matches while raw names still exist. Public excluded names may be listed. Private matches and unmatched entries appear only as counts.

Privacy model: [`docs/privacy.md`](docs/privacy.md).

GraphQL fields fetched: [`docs/data-fetched.md`](docs/data-fetched.md).

## Determinism

The CLI and Action freeze one `as_of` instant at startup. Plugins and the renderer use that instant and the configured timezone. Two runs with the same fixture, `as_of`, and timezone produce byte-identical SVGs.

## Migration and release

- Migration notes from the current profile plugin list: [`docs/migration.md`](docs/migration.md)
- Human-only profile-repo PR plan: [`docs/profile-pr.md`](docs/profile-pr.md)
- Manual tag and GitHub Release steps: [`docs/release.md`](docs/release.md)
- Changelog: [`CHANGELOG.md`](CHANGELOG.md)

## Attribution

Obelisk is an independent MIT project. It is not affiliated with GitHub.

The star icon path is Primer Octicons `star-16`, used under the MIT License.

Three ideas are attributed to [Metrics](https://github.com/lowlighter/metrics):

- repository-card styling
- the MIT Octicon star path as a visual motif
- the rank-letter concept (S/A/B/C)

No Metrics source code is included. Achievement thresholds are original Obelisk numbers. Full notices: [`THIRD_PARTY_NOTICES`](THIRD_PARTY_NOTICES).

## Development

```bash
npm ci
npm run typecheck
npm test
npm run lint
npm run build
```

CI is read-only and does not create tags or releases.
