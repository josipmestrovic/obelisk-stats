# Community

The community card shows account-level GitHub totals.

The plugin always renders. `include` / `exclude` choose rows on the card.

## Item ids

| Id | Meaning |
| --- | --- |
| `followers` | Follower count |
| `following` | Following count |
| `organizations` | Organization count |

Canonical order is `followers`, `following`, `organizations`.

## Include / exclude

```yaml
plugins:
  community:
    include: [followers, organizations]
```

Optional `exclude_repos` is accepted and unioned with the global list. Community totals stay account-level and are not reduced by `exclude_repos`.

## Data source

Account profile fields from the user query. Private runs also read `viewer.login` to confirm the token belongs to `config.user`.

## Privacy

Community totals are account-level. They are not reduced by `exclude_repos`. The card never lists organization or repository names.

See [`docs/configuration.md`](../configuration.md) and [`docs/privacy.md`](../privacy.md).
