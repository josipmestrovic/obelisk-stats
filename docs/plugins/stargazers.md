# Stargazers

The stargazers card shows one unlabeled total and a sparkline.

## Item ids

| Id | Meaning |
| --- | --- |
| `total` | Unlabeled star-event total across remaining repositories |
| `sparkline` | Monthly buckets from the first remaining star through `as_of` |

Canonical order is `total`, `sparkline`.

## Include / exclude

```yaml
plugins:
  stargazers:
    include: [total, sparkline]
```

## Sparkline

Buckets are monthly and timezone-aware. The series is unlabeled. There is no legend of repository names.

## Data source

`starredAt` events from remaining repositories, addressed by GraphQL node id after the exclude step.

## Privacy

When `include_private` is `true`, private stars are included in the same unlabeled total and sparkline. No per-repository private series is rendered. Private repository names never appear.
