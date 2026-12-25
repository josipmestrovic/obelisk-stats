# Activity

The activity card shows rebuilt contribution counts from remaining repositories.

The plugin always renders. `include` / `exclude` choose rows on the card.

## Item ids

| Id | Meaning |
| --- | --- |
| `commits` | Rebuilt commit total |
| `prs_opened` | Rebuilt pull requests opened |
| `issues_opened` | Rebuilt issues opened |
| `contributed_to` | Count of remaining repositories with any counted contribution |

Canonical order is `commits`, `prs_opened`, `issues_opened`, `contributed_to`.

Pull request reviews are used when rebuilding the calendar. They are not an activity row.

## Include / exclude

```yaml
plugins:
  activity:
    exclude: [contributed_to]
```

Optional `exclude_repos` is unioned with the global list for this plugin only.

## Data source

Per-repository commit, issue, pull request, and review contribution nodes after `exclude_repos`.

## Privacy

`contributed_to` is a count. It never lists repository names. Private repositories count as numbers only when `include_private` is `true`.

See [`docs/configuration.md`](../configuration.md) and [`docs/privacy.md`](../privacy.md).
