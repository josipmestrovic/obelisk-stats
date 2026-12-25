# Community

The community card shows account-level GitHub totals.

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

## Data source

Account profile fields from the viewer/user query.

## Privacy

Community totals are account-level. They are not reduced by `exclude_repos`. The card never lists organization or repository names.
