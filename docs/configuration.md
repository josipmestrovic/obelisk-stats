# Configuration

Obelisk reads `.github/obelisk.yml` and validates it against [`schema/obelisk.schema.json`](../schema/obelisk.schema.json).

Phase 1 ships a schema stub. The stub already names the fields that later phases will enforce:

- `exclude_repos` — repositories removed from statistics
- plugin `include` / `exclude` — granular card items
- `plugins.languages.show_percentages` — ranked list without percentages or bars when `false`
- `plugins.languages.groups` — merge related languages before sorting

See [`examples/obelisk.yml`](../examples/obelisk.yml) for a complete example.

The loader, defaults, and full JSON Schema land in Phase 2.
