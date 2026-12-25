# Stargazers

The stargazers card shows one unlabeled total and a sparkline.

The plugin always renders. `include` / `exclude` choose whether the total, the sparkline, or both appear.

## Item ids

| Id | Meaning |
| --- | --- |
| `total` | Unlabeled star-event total across owned remaining repositories. Owned forks are omitted when `exclude_forks` is `true` |
| `sparkline` | Monthly buckets from the first remaining star through `as_of` |

Canonical order is `total`, `sparkline`.

## Include / exclude

```yaml
plugins:
  stargazers:
    include: [total, sparkline]
```

Optional `exclude_repos` is unioned with the global list for this plugin only.

## Sparkline

Buckets are monthly and timezone-aware. The series is unlabeled. There is no legend of repository names.

## Data source

`starredAt` events from owned remaining repositories that count toward stars, addressed by GraphQL node id after the exclude step. Contributed repositories and, when `exclude_forks` is `true`, owned forks are not queried. Events after `as_of` are omitted. When GraphQL stargazer listing is forbidden for the current token, public daily star-history counts are used instead.

## Privacy

When `include_private` is `true`, private stars are included in the same unlabeled total and sparkline. No per-repository private series is rendered. Private repository names never appear.

See [`docs/configuration.md`](../configuration.md) and [`docs/privacy.md`](../privacy.md).
