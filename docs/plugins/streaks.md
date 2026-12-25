# Streaks

The streaks card is computed from the rebuilt contribution calendar.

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

## Timezone

Days are bucketed in the configured timezone. A contribution near midnight can fall on different calendar days in `UTC` and `Europe/Zagreb`.

A day counts if remaining repositories had any counted contribution that day: commits, issues opened, pull requests opened, or pull request reviews.

## Data source

The rebuilt calendar for the streaks plugin slice, after `exclude_repos` and `include_private`.

## Privacy

The card shows counts only. It never lists repository names.
