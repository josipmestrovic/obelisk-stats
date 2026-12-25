# Obelisk

Static SVG statistics cards for GitHub profile READMEs.

Obelisk reads `.github/obelisk.yml`, fetches GitHub data, redacts private identifiers, and writes deterministic SVG cards plus a README snippet.

## Plugin gallery

Each enabled plugin can emit a light and/or dark SVG. Cards are 495 pixels wide. The calendar card is full width and defaults to isometric. Every card footer reads `made with Obelisk`.

| Plugin | Card |
| --- | --- |
| [`commits`](docs/plugins/commits.md) | Total commits, average per day, highest day |
| [`activity`](docs/plugins/activity.md) | Commits, pull requests opened, issues opened, contributed-to count |
| [`repositories`](docs/plugins/repositories.md) | Owned public count, stars, forks, public repository cards |
| [`community`](docs/plugins/community.md) | Followers, following, organizations |
| [`streaks`](docs/plugins/streaks.md) | Current streak, longest streak, active days |
| [`achievements`](docs/plugins/achievements.md) | S/A/B/C badges from aggregate thresholds |
| [`languages`](docs/plugins/languages.md) | Ranked languages, optional groups, optional percentages |
| [`calendar`](docs/plugins/calendar.md) | Full-width contribution grid |
| [`stargazers`](docs/plugins/stargazers.md) | Unlabeled star total and sparkline |

A combined `profile.light.svg` / `profile.dark.svg` stacks the plugin cards. The snippet generator writes the matching README `<picture>` block.

## Privacy

`include_private` may affect numeric aggregates only. Private repository names, descriptions, URLs, topics, and owners must never appear in SVGs, snippets, logs, commit messages, or action outputs. Redaction happens before plugins, logging, or snippet generation.

## Affiliation

Obelisk is an independent MIT project. It is not affiliated with GitHub.

## Usage

CLI:

```bash
npm ci
npm run build
OBELISK_TOKEN=... node dist/cli.js --config .github/obelisk.yml --out ./out
node dist/cli.js --dry-run
```

Action: see [`docs/action.md`](docs/action.md). The data token is `OBELISK_TOKEN`. The commit step uses `GITHUB_TOKEN` with `permissions.contents: write`. `build_from_source` defaults to `true`.

CLI reference: [`docs/cli.md`](docs/cli.md).

## Development

Requires Node 20.

```bash
npm ci
npm run typecheck
npm test
npm run lint
npm run build
```

The composite action builds from source by default (`build_from_source: true`). Compiled `dist/` output is not committed.

Configuration reference: [`docs/configuration.md`](docs/configuration.md).

Privacy model: [`docs/privacy.md`](docs/privacy.md).

GraphQL fields fetched: [`docs/data-fetched.md`](docs/data-fetched.md).

Example config: [`examples/obelisk.yml`](examples/obelisk.yml).
