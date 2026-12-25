# Migration notes

These notes map the current profile plugin list onto Obelisk. They document config only. The profile-repository pull request is a separate human step: [`docs/profile-pr.md`](profile-pr.md).

## Current profile plugin list

The profile repository currently generates cards from this plugin list:

```yaml
theme: default
columns: 2
output:
  branch: metrics
  dir: .
plugins:
  - activity
  - languages: { top: 8, ignore: [HTML, CSS, Shell, PLpgSQL, jq, Dockerfile] }
  - streaks: { timezone: Europe/Zagreb }
  - calendar: { style: isometric, span: 2 }
```

The live `metrics` branch currently publishes `activity`, `languages`, `streaks`, `calendar`, and combined `profile.{light,dark}.svg`.

## Field mapping

| Current profile field | Obelisk field |
| --- | --- |
| *(no user field)* | `user: josipmestrovic` (required) |
| `theme: default` | `theme: both` (light and dark SVGs) |
| `columns: 2` | `columns: 2` |
| `output.branch: metrics` | `output.branch: metrics` |
| `output.dir: .` | `output.dir: .` |
| plugin list | `plugins` object keyed by plugin id |
| `languages.ignore` | `languages.exclude` |
| `languages.top: 8` | `languages.top: 8` |
| `streaks.timezone: Europe/Zagreb` | root `timezone: Europe/Zagreb` |
| `calendar.style: isometric` | `calendar.style: isometric` |
| `calendar.span: 2` | root `columns: 2` |

Obelisk also supports filters that the current list does not use:

- per-card `include` / `exclude`
- languages `show_percentages: false`
- languages `groups`
- global and per-plugin `exclude_repos`
- root `exclude_forks` (default `true`)

## Proposed live profile config

This is the proposed live set after migration, matching the current cards plus the new filters:

```yaml
user: josipmestrovic
timezone: Europe/Zagreb
include_private: false
theme: both
columns: 2
exclude_forks: true
exclude_repos:
  - josipmestrovic/josipmestrovic
  - josipmestrovic/untracked-docs

output:
  branch: metrics
  dir: .
  commit_message: "Update Obelisk stats"

plugins:
  commits:
    include: [total_commits, avg_per_day, highest_day]
  activity:
    exclude: [contributed_to]
  repositories:
    exclude: [cards]
  community: {}
  streaks: {}
  achievements:
    exclude: [languages]
  languages:
    top: 8
    show_percentages: false
    exclude: [HTML, CSS, Shell, PLpgSQL, jq, Dockerfile]
    groups:
      "JS / TS": [JavaScript, TypeScript]
  calendar:
    style: isometric
  stargazers: {}
```

`josipmestrovic/obelisk-stats` can be added to `exclude_repos` if that repository’s languages or stars should stay out of the profile numbers.

## Behaviour to expect after migration

Obelisk always renders every plugin. Listing only `activity`, `languages`, `streaks`, and `calendar` still produces commits, repositories, community, achievements, and stargazers cards with default rows. `include` / `exclude` hide rows on a card. They do not remove the card.

The combined profile image remains a single `<picture>` on the README. Obelisk writes the snippet between `<!-- OBELISK:START -->` and `<!-- OBELISK:END -->`.

The repository example in [`examples/obelisk.yml`](../examples/obelisk.yml) enables the same filters and also shows commits, repositories, community, achievements, and stargazers options. That file is the documented product example. The live profile set above is the migration target for the profile repository.

## Secrets and workflow

- When `include_private` is `false`, the workflow `GITHUB_TOKEN` can be the data token for public profile data.
- Store a read-only PAT as `OBELISK_TOKEN` when `include_private` is `true`.
- The workflow `GITHUB_TOKEN` remains the commit token.
- Caller workflow permissions stay `contents: write`.
- Pin the Action to the phase-5 merge SHA once that SHA exists. Until then the profile-repo plan uses `PHASE5_SHA`.
