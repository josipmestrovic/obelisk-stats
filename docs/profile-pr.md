# Profile-repo PR plan

This plan is documentation only. Do not open the profile-repository pull request from the Obelisk Phase 5 work. A human opens that PR after `josipmestrovic/obelisk-stats` has a phase-5 merge commit.

**Target repo:** `josipmestrovic/josipmestrovic`  
**Pin:** the merge commit SHA of Phase 5 on `josipmestrovic/obelisk-stats`. Until that SHA exists, this plan uses `PHASE5_SHA`.

## Replace

1. Delete `.github/workflows/cairn.yml`.
2. Add `.github/workflows/obelisk.yml`:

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
      - uses: josipmestrovic/obelisk-stats@PHASE5_SHA
        with:
          token: ${{ secrets.OBELISK_TOKEN }}
          config: .github/obelisk.yml
          build_from_source: true
```

3. Delete `.github/profile.yml`.
4. Add `.github/obelisk.yml` using the proposed live set in [`docs/migration.md`](migration.md).
5. Update `README.md` markers. Keep the current `<picture>` structure and wrap it with Obelisk markers:

```markdown
<!-- OBELISK:START -->
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/josipmestrovic/josipmestrovic/metrics/profile.dark.svg">
  <img alt="Profile stats" src="https://raw.githubusercontent.com/josipmestrovic/josipmestrovic/metrics/profile.light.svg">
</picture>
<!-- OBELISK:END -->
```

The snippet generator owns the content between those markers on later runs. Cache-bust query params are optional. The proposed default is none, because the SVG files themselves change.

6. First run: `workflow_dispatch` after merge. Confirm `metrics` branch files are Obelisk SVGs. Confirm the composite profile SVG contains `made with Obelisk` once and per-plugin SVGs contain no footer. Confirm no private repo names in the SVG text.

7. Secret: a human creates `OBELISK_TOKEN` as a read-only PAT. The workflow `GITHUB_TOKEN` remains the commit token.

## Human steps after the profile PR exists

Review, merge, dispatch the workflow, and verify the profile page. Force-push only if the human chooses it.

Obelisk currently renders every plugin. After this config lands, the combined profile image will include the default cards for plugins that the live YAML does not list. See [`docs/migration.md`](migration.md).
