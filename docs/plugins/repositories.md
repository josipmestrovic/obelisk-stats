# Repositories

The repositories card shows summary counts and optional public repository cards.

## Item ids

| Id | Meaning |
| --- | --- |
| `owned_public` | Owned public repositories remaining after `exclude_repos` |
| `stars` | Star total across remaining repositories |
| `forks` | Fork total across remaining repositories |
| `cards` | Public repository cards |

Canonical order is `owned_public`, `stars`, `forks`, `cards`.

## Include / exclude

```yaml
plugins:
  repositories:
    exclude: [cards]
```

## Cards

Cards list owned public remaining repositories only. Private repositories never get cards. `exclude_repos` removes public cards and reduces star and fork totals.

Card layout uses a name, description, primary language, star count, and fork count. The repository-card styling idea is attributed to Metrics. The implementation is original Obelisk code. The star icon path is the Primer Octicons star, used under MIT.

## Data source

Owned and contributed repository records after `exclude_repos` and redaction.

## Privacy

Private repository names, descriptions, URLs, topics, and owners never appear. When `include_private` is `true`, private repositories may change star and fork totals only.
