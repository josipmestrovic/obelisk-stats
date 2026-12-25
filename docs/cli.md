# CLI

Obelisk can generate cards locally with the CLI.

```bash
obelisk --config .github/obelisk.yml --out ./out --as-of 2026-12-25T00:00:00Z
obelisk --dry-run
```

From a checkout:

```bash
npm ci
npm run build
OBELISK_TOKEN=... node dist/cli.js --config .github/obelisk.yml --out ./out
```

The package does not install a global `obelisk` binary. Use `node dist/cli.js` after `npm run build`.

## Flags

| Flag | Default | Purpose |
| --- | --- | --- |
| `--config` | `.github/obelisk.yml` | Config path |
| `--out` | `./out` | Output directory for SVG files and `snippet.md` |
| `--as-of` | freeze clock once at startup | Optional ISO-8601 instant |
| `--dry-run` | off | Print the filter report; write no files |
| `--theme` | config value | `light`, `dark`, or `both` |
| `--token` | `OBELISK_TOKEN` | Read-only data token |
| `--help` | | Show usage |

`--token` and `OBELISK_TOKEN` are equivalent. `--token` wins when both are set. Token values are never logged.

A missing token fails the run with `Missing GitHub token`.

## Dry-run

`--dry-run` loads config, fetches data, applies `exclude_repos`, redacts private identifiers, runs plugin filters, and prints a report. It writes no files and creates no commit.

The report lists:

- `as_of`, `timezone`, `include_private`, and `exclude_forks`
- public excluded repository names
- `matched_private` and `unmatched` counts
- shown and hidden plugin item ids
- languages display mode, group labels, and public language labels
- calendar `style`

Private excluded repositories appear only as `matched_private: N`. Unmatched exclude entries appear only as a count.

## Output

A normal run writes per-plugin SVGs, combined `profile.{light,dark}.svg` files, and `snippet.md` into `--out`. Theme `both` writes light and dark files. Theme `light` or `dark` writes that theme only. A later run deletes stale generated SVG and snippet files that the new theme no longer produces.

Snippet URLs include `output.dir` when that directory is not `.`.

The CLI does not commit. Use the [GitHub Action](action.md) when generated files should be pushed to `output.branch`.

## Determinism

If `--as-of` is omitted, the CLI freezes one instant at startup. Day buckets use the config `timezone`. Re-running with the same token data, config, and `--as-of` produces the same SVG bytes.
