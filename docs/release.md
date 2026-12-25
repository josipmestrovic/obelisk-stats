# Manual release

Tagging and GitHub Releases are human-only. This repository will not grow a tag-creating workflow. CI is read-only (`permissions.contents: read`) and runs typecheck, tests, lint, and a schema self-check.

## Before a release

1. Merge the stacked Phase 1–5 pull requests in order, after human review.
2. Confirm `main` is green: `npm run typecheck`, `npm test`, `npm run lint`, and `npm run build`.
3. Confirm [`examples/obelisk.yml`](../examples/obelisk.yml) still validates against [`schema/obelisk.schema.json`](../schema/obelisk.schema.json).
4. Move the [`CHANGELOG.md`](../CHANGELOG.md) **Unreleased** notes under a version heading such as `## 1.0.0 - YYYY-MM-DD`.

## Tag and GitHub Release

A human runs these steps. Do not add a workflow that creates tags.

```bash
git checkout main
git pull origin main
git tag -a v1.0.0 -m "Obelisk v1.0.0"
git push origin v1.0.0
```

Then create a GitHub Release from that tag in the GitHub UI, or with the GitHub CLI if the human prefers:

```bash
gh release create v1.0.0 --title "Obelisk v1.0.0" --notes-file CHANGELOG.md
```

Use the changelog section for that version as the release notes. Keep `dist/` uncommitted. Consumers should keep `build_from_source: true` until a human later publishes a release tarball.

## After the release

- Pin caller workflows to the tag or to the release commit SHA.
- The profile-repository PR stays a separate human step. See [`docs/profile-pr.md`](profile-pr.md). Pin that workflow to the phase-5 merge SHA, or to the release tag after it exists.
