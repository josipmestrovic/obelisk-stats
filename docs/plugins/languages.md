# Languages

The languages card ranks GitHub language sizes from remaining repositories. In this card, frequency means language size in bytes.

The plugin always renders. `include` / `exclude` choose labels after groups are applied.

## Pipeline

1. Sum language byte sizes across remaining repositories. Private repositories contribute size only.
2. Apply `groups` before sorting. Example: `"JS / TS": [JavaScript, TypeScript]` becomes one item whose size is the sum. Member languages do not also appear separately.
3. A language may belong to at most one group.
4. Apply `include` / `exclude` to the post-group labels.
5. Sort by size descending, then label ascending for ties.
6. Apply `top` (default `8`).
7. If `show_percentages` is `true` (default), render percent numbers and bars from the sizes of the displayed set.
8. If `show_percentages` is `false`, render color dots, labels, and thin relative bars with no percentage numbers.

## Options

| Field | Default | Notes |
| --- | --- | --- |
| `top` | `8` | Ranked list length, 1–20 |
| `show_percentages` | `true` | `false` hides percent numbers and keeps color dots and thin bars |
| `groups` | omitted | Merge languages before sorting |
| `include` / `exclude` | unset | Applied to post-group labels |
| `exclude_repos` | `[]` | Unioned with the global list for this plugin |

```yaml
plugins:
  languages:
    top: 8
    show_percentages: false
    exclude: [HTML, CSS, Shell]
    groups:
      "JS / TS": [JavaScript, TypeScript]
```

A group label must not collide with an ungrouped language name. After groups are applied, include/exclude labels must be a group label or a language that is not a group member. Omit `groups` when no merge is needed.

## Data source

Language sizes on remaining repositories after `exclude_repos` and redaction.

## Privacy

Private repositories contribute byte sizes only. Private names never appear as labels.

See [`docs/configuration.md`](../configuration.md) and [`docs/privacy.md`](../privacy.md).
