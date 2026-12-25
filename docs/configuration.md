# Configuration

Obelisk reads `.github/obelisk.yml` and validates it against [`schema/obelisk.schema.json`](../schema/obelisk.schema.json).

See [`examples/obelisk.yml`](../examples/obelisk.yml) for a complete example.

## Root fields

| Field | Default | Notes |
| --- | --- | --- |
| `user` | required | GitHub login whose data is fetched |
| `timezone` | `UTC` | IANA timezone used to bucket contribution days |
| `include_private` | `false` | When `true`, private repositories affect numbers only |
| `theme` | `both` | `light`, `dark`, or `both` |
| `columns` | `2` | Combined profile layout, `1` or `2` |
| `exclude_repos` | `[]` | Global repository exclusions |
| `output.branch` | `metrics` | Output branch |
| `output.dir` | `.` | Output directory |
| `output.commit_message` | `Update Obelisk stats` | Commit message |
| `plugins` | all enabled | Plugin objects keyed by plugin id |

## `exclude_repos`

Entries are `owner/name`, or a bare `name` that resolves to `user/name`. Matching is case-insensitive on GitHub `nameWithOwner`.

- Global `exclude_repos` applies to every plugin.
- Optional per-plugin `exclude_repos` is unioned with the global list for that plugin only.
- A per-plugin list cannot re-include a globally excluded repository.
- Matching happens after fetch and before redaction, while raw names still exist.
- Unmatched entries are reported as a count only. Their raw strings are not logged.

Community totals stay account-level and are not reduced by `exclude_repos`.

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

## Languages

| Field | Default | Notes |
| --- | --- | --- |
| `top` | `8` | Ranked list length, 1–20 |
| `show_percentages` | `true` | When `false`, the card shows rank index and labels only |
| `groups` | `{}` | Merge languages before sorting |
| `include` / `exclude` | unset | Applied to post-group labels |

A language may belong to at most one group. A group label must not collide with an ungrouped language name. After groups are applied, include/exclude labels must be a group label or a language that is not a group member.

## Calendar

`style` is `isometric` or `flat`. Default is `isometric`.

## Achievements

`show_locked` defaults to `false`.
