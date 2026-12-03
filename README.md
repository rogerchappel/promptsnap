# promptsnap

Golden-file snapshot testing for prompts, skills, and agent instruction packs — deterministic, redaction-aware, and friendly to code review.

## Why

Prompt changes can quietly alter behavior contracts. `promptsnap` gives local-first teams a simple way to normalize prompt artifacts, redact risky values, assert approximate token budgets, and review crisp diffs. It does **not** call LLM APIs.

## Install

Check whether the package is currently available from the npm registry before
choosing an installation method:

```sh
node scripts/check-registry-availability.mjs
```

The check exits successfully when npm reports a published version, exits with
status 1 when npm returns `E404` (not available), and exits with status 2 when
availability cannot be determined (for example, a network or registry error).
It does not publish or install anything.

If the check reports that the package is not available, clone the repository
and build the CLI from source:

```sh
git clone https://github.com/rogerchappel/promptsnap.git
cd promptsnap
npm ci
npm run build
node dist/cli.js --help
```

The final command runs the built CLI directly and prints its usage. You can use
`node dist/cli.js` in place of `promptsnap` in the examples below while working
from a source checkout.

If the check reports an available version, install it in another project with:

```sh
npm install --save-dev promptsnap
```

## Quickstart

From the source checkout created in [Install](#install), run the built CLI directly
so setup works before the package is published:

```sh
node dist/cli.js init
node dist/cli.js update prompts
node dist/cli.js check --format markdown
node dist/cli.js diff --format markdown
```

Snapshots are written to `__snapshots__/` by default. Commit snapshot changes alongside intentional prompt changes.

## Config

`promptsnap.config.json` controls discovery, normalization, redaction, and budgets:

```json
{
  "include": ["prompts/**/*.md", "skills/**/*.md", "*.prompt.md"],
  "exclude": ["__snapshots__/**", "node_modules/**", ".git/**", "dist/**"],
  "snapshotDir": "__snapshots__",
  "normalizers": ["line-endings", "trim-trailing-whitespace", "final-newline"],
  "redactions": [
    { "name": "bearer-token", "pattern": "(?i)Bearer\\s+[A-Za-z0-9._~+/=-]{16,}", "replacement": "Bearer [REDACTED]" }
  ],
  "tokenBudget": { "maxTokens": 8000, "warnTokens": 6000 }
}
```

The config file is validated when a command loads it. Invalid JSON, unknown fields,
unsupported normalizers, malformed redaction rules, and invalid token budgets fail
with the config path and exact offending field. All fields are optional; omitted
fields (including individual `tokenBudget` values) retain their defaults.

## Commands

- `promptsnap init [--force]` creates a config and a missing sample prompt. `--force`
  replaces only the config and preserves an existing `prompts/example.prompt.md`.
- `promptsnap update [paths...]` writes or refreshes snapshots. A full, config-driven update also removes valid promptsnap records whose source is no longer discovered; unrelated and malformed files are preserved.
- `promptsnap check [paths...]` exits non-zero for missing, changed, stale, or over-budget snapshots. Stale reconciliation runs only without explicit paths, so a scoped check does not report snapshots for unselected sources.
- `promptsnap diff [paths...] --format markdown` prints line-aligned, review-friendly diffs that retain unchanged context around insertions and deletions.

Token estimates above `warnTokens` and at or below `maxTokens` are reported as warnings in text, JSON, and Markdown output. Warnings do not make a command fail; estimates above `maxTokens` remain failing over-budget results.

Formats: `text`, `json`, `markdown`.

Command options are strict: `--force` is valid only for `init`, while `--format`
is valid only for `check`, `update`, and `diff`. `--help` and `--version` are
global, but they do not make an unknown command valid. `init` accepts no
positional operands and validates the complete invocation before creating files.
Repeated paths and overlapping
directory/file inputs are deduplicated, so each source is processed once. Inputs whose
canonical path resolves outside the project root (including symlinks) are skipped, both
when explicitly selected and during directory walks.

## CI Example

CI requires the committed `package-lock.json` and uses `npm ci`; it fails with a
clear error instead of falling back to an unpinned `npm install` when the lockfile
is missing. Keep the lockfile committed and update it with `npm install` locally.

```yaml
- run: npm ci
- run: npm run release:check
- run: npx promptsnap check --format markdown
```

## Safety

- Runtime is local-only and deterministic.
- No hidden network calls, model calls, telemetry, or remote storage.
- Common secrets, bearer tokens, private keys, and user-home paths are redacted before snapshot writes.
- Treat snapshots as source artifacts: review them before committing.

## Verify

```sh
npm run check
npm test
npm run smoke
npm run package:smoke
npm run release:check
```

## License

MIT

## Release Readiness

Use the checked-in scripts before opening or publishing a release:

```sh
npm run check
npm test
npm run smoke
npm run package:smoke
npm run release:check
```

`npm test` builds the TypeScript sources before running the compiled test suite,
so it is safe to run directly after `npm ci` in a clean checkout.

The package smoke packs the project, installs the tarball into a clean temporary
consumer, and exercises the installed `promptsnap` bin through both its local
shim and `npx --no-install`. It does not publish the package.

## Development

Run the same local checks that protect the package before opening a release or pull request:

- `npm run build`
- `npm test`
- `npm run check`
- `npm run smoke`
- `npm run package:smoke`
- `npm run release:check`
