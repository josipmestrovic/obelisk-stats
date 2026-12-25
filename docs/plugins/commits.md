# Commits

The commits card shows rebuilt commit totals from remaining repositories after `exclude_repos` and privacy redaction. Visible metrics render as a compact hero strip for one, two, or three items.

The plugin always renders. `include` / `exclude` choose rows on the card.

## Item ids

| Id | Meaning |
| --- | --- |
| `total_commits` | Sum of rebuilt daily commit counts |
| `avg_per_day` | Average commits per day |
| `highest_day` | Maximum rebuilt daily commit count |

Canonical order is `total_commits`, `avg_per_day`, `highest_day`.

## Include / exclude

```yaml
plugins:
  commits:
    include: [avg_per_day]
```

`include` keeps only the listed ids, in that order. `exclude` drops listed ids and keeps canonical order. If both are set, `include` wins.

Optional `exclude_repos` is unioned with the global list for this plugin only.

## Average per day

The denominator is the inclusive day count from the first rebuilt contribution day with commits through the `as_of` day in the configured timezone. If there are zero commits, the average is `0`.

## Data source

Per-repository commit contribution nodes, bucketed by `occurredAt` in the configured timezone. GitHub’s account-level contribution calendar is not used, because it cannot drop a single repository.

## Privacy

Private repositories may change the numeric totals when `include_private` is `true`. Private names never appear on the card.

See [`docs/configuration.md`](../configuration.md) and [`docs/privacy.md`](../privacy.md).
