# Obelisk

Static SVG statistics cards for GitHub profile READMEs.

Obelisk reads `.github/obelisk.yml`, fetches GitHub data, redacts private identifiers, and in later phases will write deterministic SVG cards plus a README snippet.

## Privacy

`include_private` may affect numeric aggregates only. Private repository names, descriptions, URLs, topics, and owners must never appear in SVGs, snippets, logs, commit messages, or action outputs. Redaction happens before plugins, logging, or snippet generation.

## Affiliation

Obelisk is an independent MIT project. It is not affiliated with GitHub.

## Development

Requires Node 20.

```bash
npm ci
npm run typecheck
npm test
npm run lint
npm run build
```

The composite action builds from source by default (`build_from_source: true`). Compiled `dist/` output is not committed.

Configuration reference: [`docs/configuration.md`](docs/configuration.md).

Privacy model: [`docs/privacy.md`](docs/privacy.md).

GraphQL fields fetched: [`docs/data-fetched.md`](docs/data-fetched.md).

Example config: [`examples/obelisk.yml`](examples/obelisk.yml).
