# GitHub Action

Obelisk ships as a composite action. `build_from_source` defaults to `true`, so the action installs dependencies, compiles TypeScript, and runs `node dist/action.js` from the checked-out action tree. Compiled `dist/` output is not committed.

Pin the Action to a commit SHA, or to a tag after a human publishes a release. See [`docs/release.md`](release.md).

## Tokens

| Token | Source | Purpose |
| --- | --- | --- |
| Data token | input `token` → `OBELISK_TOKEN` | Read-only GitHub GraphQL access |
| Commit token | input `github_token` → `GITHUB_TOKEN` | Used only in the commit step |

When `include_private` is `false`, the workflow `GITHUB_TOKEN` can be used as the data token for public profile data. Store a read-only PAT as `OBELISK_TOKEN` when `include_private` is `true`, because the default token cannot read the user's other private repositories.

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

When `build_from_source` is `true`, the Action runs `npm ci --include=dev` and `npm run build` in the action checkout. When it is `false`, `dist/action.js` must already exist. This repository does not commit compiled output, so keep the default.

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

The generate step writes files to a staging directory. `output.dir` must be a relative path that stays inside the workspace. Generate and dry-run confine that path. After checking out `output.branch`, the commit step re-resolves `output.dir` and rejects symbolic-link components. The commit step runs only when `dry_run` is false. It looks up the exact remote `output.branch`, compares generated SVG bytes with the files already on that branch, and commits when those SVG bytes changed, when a generated path is still a symlink, or when tracked stale generated files need removal. Destination file symlinks are replaced with regular files before copy. `snippet.md` is copied with the SVGs.

The commit step requires a commit token before it reports publication. A missing token fails with `Missing commit token`.

The commit message is `output.commit_message`, or `Update Obelisk stats`. The generate step rejects a message that contains repository data from the dataset.

If the output branch does not exist yet, the Action creates it from the current checkout.

## Caller workflow

```yaml
name: Obelisk profile cards
on:
  schedule:
    - cron: "17 5 * * *"
  workflow_dispatch:
permissions:
  contents: write
jobs:
  obelisk:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: josipmestrovic/obelisk-stats@COMMIT_SHA
        with:
          token: ${{ secrets.OBELISK_TOKEN }}
          config: .github/obelisk.yml
          build_from_source: true
```

Replace `COMMIT_SHA` with a reviewed commit. After a human tags a release, a tag such as `v1.0.0` is also a valid pin.

Set `dry_run: true` to print the privacy-safe filter report without writing files or committing.

The profile repository workflow that will consume this Action is planned in [`docs/profile-pr.md`](profile-pr.md). That pull request is human-opened after this repository has a phase-5 merge SHA.

## Dry-run

Action dry-run uses the same report as the CLI. Public excluded repository names may be listed. Private excluded repositories appear only as counts.
