# Configuration

Obelisk reads `.github/obelisk.yml` and validates it against [`schema/obelisk.schema.json`](../schema/obelisk.schema.json).

See [`examples/obelisk.yml`](../examples/obelisk.yml) for a complete example. That file is the README example and is covered by the config loader tests.

## Root fields

| Field | Default | Notes |
| --- | --- | --- |
| `user` | required | GitHub login whose data is fetched |
| `timezone` | `UTC` | IANA timezone used to bucket contribution days |
| `include_private` | `false` | When `true`, private repositories affect numbers only |
| `theme` | `both` | `light`, `dark`, or `both` |
| `columns` | `2` | Combined profile layout, `1` or `2` |
| `exclude_repos` | `[]` | Global repository exclusions |
| `exclude_forks` | `true` | When `true`, owned forks are omitted from star totals, fork totals, stargazer history, and achievement stars |
| `output.branch` | `metrics` | Output branch used by the Action commit step and snippet URLs |
| `output.dir` | `.` | Output directory on the output branch. The Action requires a relative path that stays inside the workspace. The commit step also requires a real directory with no symbolic-link components |
| `output.commit_message` | `Update Obelisk stats` | Commit message. Must not contain repository names from the dataset |
| `plugins` | `{}` | Plugin objects keyed by plugin id |

Unknown root keys fail schema validation.

## Plugins

Every plugin always renders. Omitting `plugins`, or omitting a plugin key, keeps that plugin enabled with defaults. There is no per-plugin enable flag.

Combined profile cards stack plugins in this fixed order:

1. `commits`
2. `activity`
3. `repositories`
4. `community`
5. `streaks`
6. `achievements`
7. `languages`
8. `stargazers`
9. `calendar`

`include` / `exclude` hide rows or badges on a card. They do not remove the card.

## `exclude_repos`

Entries are `owner/name`, or a bare `name` that resolves to `user/name`. Matching is case-insensitive on GitHub `nameWithOwner`.

- Global `exclude_repos` applies to every plugin.
- Optional per-plugin `exclude_repos` is unioned with the global list for that plugin only.
- A per-plugin list cannot re-include a globally excluded repository.
- Matching happens after fetch and before redaction, while raw names still exist.
- Unmatched entries are reported as a count only. Their raw strings are not logged.

Community totals stay account-level and are not reduced by `exclude_repos`.

`exclude_repos` removes matching repositories from rebuilt commit, activity, streak, calendar, language, star, and repository aggregates. Calendar still draws the full grid from the remaining repositories.

## `exclude_forks`

Default `true`. Stars and forks count only owned repositories. Contributed repositories never enter those totals. When `exclude_forks` is `true`, owned forks are also omitted from stars, forks, stargazer events, and achievement stars. `owned_public` still counts owned forks. Languages, calendar, commits, activity, and streaks still include contributed repositories.

## Plugin `include` / `exclude`

Shared rule:

1. If `include` is present and non-empty, keep only those ids, in `include` order. `exclude` is ignored.
2. Else if `exclude` is present, drop those ids and keep canonical order.
3. Else show all items in canonical order.
4. Empty `include: []` is a validation error.
5. If both keys are present, the loader emits a warning that `include` wins. Set only one.

Canonical item ids:

| Plugin | Item ids |
| --- | --- |
| `commits` | `total_commits`, `avg_per_day`, `highest_day` |
| `activity` | `commits`, `prs_opened`, `issues_opened`, `contributed_to` |
| `repositories` | `owned_public`, `stars`, `forks`, `cards` |
| `community` | `followers`, `following`, `organizations` |
| `streaks` | `current_streak`, `longest_streak`, `active_days` |
| `achievements` | `commits`, `stars`, `pull_requests`, `issues`, `followers`, `streak`, `repositories`, `languages` |
| `languages` | language names and group labels after merge |
| `stargazers` | `total`, `sparkline` |
| `calendar` | no row ids; optional `style` and `exclude_repos` |

Unknown plugin keys and unknown item ids fail schema validation.

Languages reuse the same helper on post-group labels.

## Languages

| Field | Default | Notes |
| --- | --- | --- |
| `top` | `8` | Ranked list length, 1–20 |
| `show_percentages` | `true` | When `false`, the card shows rank index and labels only |
| `groups` | omitted | Merge languages before sorting. Omit the key for no groups; an empty object fails schema validation |
| `include` / `exclude` | unset | Applied to post-group labels |
| `exclude_repos` | `[]` | Unioned with the global list for this plugin |

A language may belong to at most one group. A group label must not collide with an ungrouped language name. After groups are applied, include/exclude labels must be a group label or a language that is not a group member.

`show_percentages: false` hides percentage numbers. Ranked labels still show a color dot and a thin relative bar.

## Calendar

| Field | Default | Notes |
| --- | --- | --- |
| `style` | `isometric` | `isometric` or `flat` |
| `exclude_repos` | `[]` | Unioned with the global list for this plugin |

Calendar has no `include` / `exclude` row ids.

## Achievements

| Field | Default | Notes |
| --- | --- | --- |
| `include` / `exclude` | unset | Badge ids |
| `exclude_repos` | `[]` | Unioned with the global list for this plugin |
| `show_locked` | `false` | When `true`, badges below rank C still appear as locked |

Thresholds are documented in [`docs/plugins/achievements.md`](plugins/achievements.md).

## Determinism

| Input | Role |
| --- | --- |
| `timezone` | Day buckets for commits, streaks, calendar, and the stargazer sparkline |
| `--as-of` / Action `as_of` | Freeze instant. If omitted, the clock is read once at startup |

Plugins and the renderer never read the clock. Contribution windows are clipped to `as_of`.

## Output files

A normal run writes:

- `{plugin}.{light,dark}.svg` for each plugin and selected theme
- `profile.{light,dark}.svg`
- `snippet.md`

The snippet uses `user`, `output.branch`, and `output.dir` to build `raw.githubusercontent.com` URLs for the profile repository `user/user`. When `output.dir` is `.`, the URLs point at the branch root.
