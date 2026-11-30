# Moorage Templates

Curated Docker Compose stack templates for [Moorage](https://github.com/Literally-davca/moorage).

## Adding to Moorage

1. In Moorage, open **Templates → Sources** (or click **Add official templates** directly in the UI).
2. Or add the raw index URL manually:

```
https://raw.githubusercontent.com/Literally-davca/moorage-templates/main/index.json
```

Moorage fetches `index.json` daily and caches templates locally. You always review the rendered `compose.yaml` and `.env` before deploying.

## Template Structure

Each template lives in its own top-level folder (`^[a-z0-9][a-z0-9_-]{0,62}$`):

- `template.yaml` – metadata (`id`, `name`, `version`, `description`, `category`, `website`, `notes`, optional `sidecarFor`, optional `setup`, `variables`)
- `compose.yaml` – Docker Compose file with `${VAR}` placeholders
- `.env` (optional) – default environment template

Allowed `generate` types for variables: `password`, `hex32`, `uuid`.

Optional `template.yaml` fields:

- `sidecarFor` (`[id, ...]`) – attaches this stack on deploy to a chosen main stack's external `<stack>_default` network and records a manual dependency in Moorage.
- `setup` (`[{service, label, pattern}]`) – RE2 regex with a single capturing group matching a first-run code or password in live container logs.

## Validating & Updating `index.json`

Run:

```sh
node scripts/build-index.mjs
```

In CI, `node scripts/build-index.mjs --check` verifies all templates and checks that `index.json` is up to date.

## License

MIT
