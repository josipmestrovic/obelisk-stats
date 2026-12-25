# Streaks

The streaks card is computed from the rebuilt contribution calendar. It shows hero day counts for the selected streak metrics and a 12-week `contributions / week` area sparkline.

The plugin always renders. `include` / `exclude` choose rows on the card.

## Item ids

| Id | Meaning |
| --- | --- |
| `current_streak` | Consecutive active days ending on the as-of day, or on the previous day if the as-of day is still empty |
| `longest_streak` | Longest consecutive active-day run in the rebuilt calendar |
| `active_days` | Number of days with any counted contribution |

Canonical order is `current_streak`, `longest_streak`, `active_days`.

## Include / exclude

```yaml
plugins:
  streaks:
    exclude: [active_days]
```

Optional `exclude_repos` is unioned with the global list for this plugin only.

## Timezone

Days are bucketed in the configured timezone. A contribution near midnight can fall on different calendar days in `UTC` and `Europe/Zagreb`.

A day counts if remaining repositories had any counted contribution that day: commits, issues opened, pull requests opened, or pull request reviews.

The CLI and Action freeze `as_of` once at startup. Streaks use that instant.

## Data source

The rebuilt calendar for the streaks plugin slice, after `exclude_repos` and `include_private`.

## Privacy

The card shows counts only. It never lists repository names.

See [`docs/configuration.md`](../configuration.md) and [`docs/privacy.md`](../privacy.md).
