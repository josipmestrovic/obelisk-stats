# Achievements

Achievements are computed from aggregates. Rank letter is the highest threshold met. Below C, the badge is omitted unless `show_locked` is `true` (default `false`).

The plugin always renders. `include` / `exclude` choose badges on the card.

## Item ids

| Id | Meaning |
| --- | --- |
| `commits` | Rebuilt commit total |
| `stars` | Owned star total after `exclude_forks` |
| `pull_requests` | Pull requests opened |
| `issues` | Issues opened |
| `followers` | Follower count |
| `streak` | Longest streak in days |
| `repositories` | Owned remaining repositories |
| `languages` | Distinct languages after groups |

## Thresholds

These numbers are original Obelisk thresholds. Only the S/A/B/C rank-letter idea is attributed to Metrics.

| Achievement | C | B | A | S |
| --- | --- | --- | --- | --- |
| `commits` | 100 | 500 | 1,000 | 5,000 |
| `stars` | 10 | 50 | 100 | 500 |
| `pull_requests` | 10 | 50 | 100 | 500 |
| `issues` | 10 | 50 | 100 | 500 |
| `followers` | 10 | 50 | 100 | 500 |
| `streak` (longest, days) | 7 | 30 | 100 | 365 |
| `repositories` (owned remaining) | 5 | 10 | 20 | 50 |
| `languages` (distinct after groups) | 3 | 5 | 8 | 12 |

## Include / exclude

```yaml
plugins:
  achievements:
    exclude: [languages]
    show_locked: false
```

Optional `exclude_repos` is unioned with the global list for this plugin only.

## Data source

Achievements plugin aggregates after `exclude_repos` and redaction. Language count uses the same `groups` map as the languages plugin.

## Privacy

Badges show public labels and numbers only. Private repositories may change the underlying counts when `include_private` is `true`.

If every selected badge is below rank C and `show_locked` is `false`, the card shows `No ranked achievements`.

See [`docs/configuration.md`](../configuration.md) and [`docs/privacy.md`](../privacy.md).
