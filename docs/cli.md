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
node dist/cli.js --config .github/obelisk.yml --out ./out
```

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

Token values are never logged.

## Dry-run

`--dry-run` loads config, fetches data, applies `exclude_repos`, redacts private identifiers, runs plugin filters, and prints a report. It writes no files and creates no commit.

The report lists:

- public excluded repository names
- `matched_private` and `unmatched` counts
- shown and hidden plugin item ids
- languages display mode, group labels, and public language labels

Private excluded repositories appear only as `matched_private: N`. Unmatched exclude entries appear only as a count.

## Output

A normal run writes per-plugin SVGs, combined `profile.{light,dark}.svg` files, and `snippet.md` into `--out`. The CLI does not commit.
