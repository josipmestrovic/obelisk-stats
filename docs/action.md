# GitHub Action

Obelisk ships as a composite action. `build_from_source` defaults to `true`, so the action installs dependencies, compiles TypeScript, and runs `node dist/action.js` from the checked-out action tree. Compiled `dist/` output is not committed.

## Tokens

| Token | Source | Purpose |
| --- | --- | --- |
| Data token | input `token` → `OBELISK_TOKEN` | Read-only GitHub GraphQL access |
| Commit token | input `github_token` → `GITHUB_TOKEN` | Used only in the commit step |

The default `GITHUB_TOKEN` is not used as the data token, because it cannot read the user's other private repositories. Store a read-only PAT as `OBELISK_TOKEN` when private aggregate access is needed.

The caller workflow needs:

```yaml
permissions:
  contents: write
```

## Inputs

| Input | Default | Purpose |
| --- | --- | --- |
| `token` | required | Read-only data token |
| `github_token` | `${{ github.token }}` | Commit token |
| `config` | `.github/obelisk.yml` | Config path |
| `dry_run` | `false` | Skip writes and commit |
| `build_from_source` | `true` | Build from the action checkout |
| `as_of` | empty | Optional freeze instant |

## Outputs

All outputs are public:

| Output | Meaning |
| --- | --- |
| `changed` | `true` or `false` |
| `files` | Generated public filenames |
| `excluded_public_repos` | Count of matched public excluded repositories |
| `excluded_private_repos` | Count of matched private excluded repositories |
| `filtered_items` | Hidden plugin ids and item ids |

No output contains a private repository name.

## Commit

The commit step runs only when `dry_run` is false and generated SVG bytes changed. The commit message is `output.commit_message`, or `Update Obelisk stats`. The message must not include repository names from the dataset.

## Caller workflow

```yaml
name: Obelisk profile cards
on:
  workflow_dispatch:
permissions:
  contents: write
jobs:
  obelisk:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: josipmestrovic/obelisk-stats@main
        with:
          token: ${{ secrets.OBELISK_TOKEN }}
          config: .github/obelisk.yml
          build_from_source: true
```

Set `dry_run: true` to print the privacy-safe filter report without writing files or committing.

## Dry-run

Action dry-run uses the same report as the CLI. Public excluded repository names may be listed. Private excluded repositories appear only as counts.
