# Calendar

The calendar card draws the rebuilt contribution grid.

The plugin always renders. Calendar has no `include` / `exclude` row ids. The full grid is always drawn.

## Options

| Field | Default | Notes |
| --- | --- | --- |
| `style` | `isometric` | `isometric` or `flat` |
| `exclude_repos` | `[]` | Unioned with the global exclude list |

## Layout

The calendar card is full width. With `columns: 2`, that width is two 495-pixel cards plus the gap. Isometric is the default style. Each day is an extruded SVG tower with lifted top, left, and right faces. Height follows the contribution level: 3, 8, 14, 22, or 32 unscaled pixels. Coordinates are computed from integer day indices in the configured timezone, using the frozen `as_of` instant.

The grid covers 53 weeks ending on the week that contains the `as_of` day. Weeks start on Sunday.

## Data source

Per-repository commits, issues opened, pull requests opened, and pull request reviews, bucketed by day after `exclude_repos`. Restricted or private days count only when `include_private` is `true`.

## Privacy

The grid shows contribution intensity only. It never labels repositories.

See [`docs/configuration.md`](../configuration.md) and [`docs/privacy.md`](../privacy.md).
