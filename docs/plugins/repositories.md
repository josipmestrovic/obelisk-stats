# Repositories

The repositories card shows summary counts and optional public repository cards.

The plugin always renders. `include` / `exclude` choose rows and whether public cards appear.

## Item ids

| Id | Meaning |
| --- | --- |
| `owned_public` | Owned public repositories remaining after `exclude_repos` |
| `stars` | Star total across owned remaining repositories. Owned forks are omitted when `exclude_forks` is `true` |
| `forks` | Fork total across owned remaining repositories. Owned forks are omitted when `exclude_forks` is `true` |
| `cards` | Public repository cards |

Canonical order is `owned_public`, `stars`, `forks`, `cards`.

## Include / exclude

```yaml
plugins:
  repositories:
    exclude: [cards]
```

Optional `exclude_repos` is unioned with the global list for this plugin only.

## Cards

Cards list owned public remaining repositories only. Private repositories never get cards. `exclude_repos` removes public cards and reduces star and fork totals. Contributed repositories never add stars or forks.

Card layout uses a name, description, primary language, star count, and fork count. The repository-card styling idea is attributed to Metrics. The implementation is original Obelisk code. The star icon path is the Primer Octicons star, used under MIT.

## Data source

Owned repository records after `exclude_repos` and redaction. Contributed repositories stay in the dataset for activity cards and do not affect star or fork totals.

## Privacy

Private repository names, descriptions, URLs, topics, and owners never appear. When `include_private` is `true`, private repositories may change star and fork totals only.

See [`docs/configuration.md`](../configuration.md) and [`docs/privacy.md`](../privacy.md).
