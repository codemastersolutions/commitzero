# CommitZero

**`@codemastersolutions/commitzero`** — Conventional Commits CLI / library. Zero runtime dependencies.

## Readmes

- All readme files (README.md, README.pt-br.md, README.es.md) should be updated with new implementations and project changes, including new commands, modifications, usage examples, and configuration details, when necessary, in their respective languages.

## Quick reference

| Command                             | Description                                                        |
| ----------------------------------- | ------------------------------------------------------------------ |
| `pnpm build`                        | `tsc` (ESM) → `tsc` (CJS) → `scripts/postbuild-cjs.js`             |
| `pnpm test`                         | Build then run all tests (files listed explicitly in package.json) |
| `pnpm lint` / `pnpm lint:fix`       | ESLint flat config + typescript-eslint                             |
| `pnpm format` / `pnpm format:check` | Prettier                                                           |
| `pnpm coverage`                     | c8 on all tests (excludes `cli/commands/**`)                       |
| `pnpm clean`                        | `rm -rf dist`                                                      |

CI order: `lint` → `test`. No separate typecheck step; `tsc` build is the typecheck.

## Build

- Dual output: ESM (`dist/esm/`, module `ES2022`) + CJS (`dist/cjs/`, shim that re-imports ESM).
- CJS CLI entry (`dist/cjs/cli/index.js`) is a thin shim → `import("../../esm/cli/index.js")`.
- Postbuild writes `dist/cjs/package.json` with `{"type":"commonjs"}`.
- Library entry: `src/index.ts` re-exports `core/{rules,parser,formatter}.js`.

## Tests

- **Runner:** Node.js native test runner + `tsx` for ESM import support.
- **Pattern:** `node --import tsx --test <file1> <file2> ...` — files are **explicitly listed** (no glob).
- **Test directories:** `test/unit/`, `test/integration/`.
- **Build required first:** `pretest` runs `pnpm build`.
- **Single test:** `node --import tsx --test test/unit/parser.test.ts`
- **Env vars required by some tests:**
  - `COMMITSKIP_SELECT_PROMPT=1` — skip interactive select UI
  - `COMMITSKIP_ADD_PROMPT=1` — skip git-add prompt
  - `NODE_TEST=1` — set in CI
- Integration tests invoke the built CLI at `dist/esm/cli/index.js`.

## Coding conventions

- ESM throughout (`"type": "module"`). All relative imports use `.js` extension (TypeScript convention for ESM).
- Target: `ES2020`, lib: `ES2022`.
- i18n: `t(lang, key, params)` with dictionaries in `src/i18n/index.ts` (`en`, `pt`, `es`).
- `formatUnknownError()` for user-facing error messages (not raw `Error`).
- No runtime dependencies — only Node.js built-ins.

## Config

- `commitzero.config.json|js` (project config) + `commitzero.config.custom.json|js` (local-only, gitignored — overrides project config via spread merge).
- `init --custom` auto-gitignores the custom file.
- `pre-commit add/remove` writes to both config files if the custom one exists.

## Key env vars (runtime)

| Variable                                     | Purpose                                         |
| -------------------------------------------- | ----------------------------------------------- |
| `COMMITZERO_LANG`                            | Override language: `en`, `pt`, `es`             |
| `NO_ALT_SCREEN=1`                            | Disable alternate screen UI                     |
| `COMMITZERO_PRE_COMMIT_TIMEOUT`              | Timeout string (e.g. `"2m"`)                    |
| `COMMITZERO_GIT_BIN`                         | Explicit git binary path                        |
| `COMMITZERO_NPM_BIN` / `COMMITZERO_PNPM_BIN` | Explicit npm/pnpm binary paths                  |
| `COMMITZERO=1`                               | Used by hooks to indicate commitzero is running |
| `COMMITZERO_ALLOW_GIT_COMMIT=1`              | Bypass enforceCommitZero guard                  |

## Structure

```
src/
  index.ts          — library exports (parser, rules, formatter)
  cli/index.ts      — CLI entrypoint (shebang, command router)
  core/             — parser, rules, formatter (layered, no CLI deps)
  config/load.ts    — config loader (JSON then JS, custom overrides project)
  hooks/            — install, cleanup, postinstall, shell script gen
  i18n/index.ts     — dictionaries
  utils/            — binaries, size, time
  version/check.ts  — self-update checker
scripts/            — build helpers (postbuild, strip-comments, verify-readmes)
docs/               — HTML documentation site (separate Vite project)
```

## Gotchas

- `@codemastersolutions/commitzero` is both the published package **and** a devDependency of itself (self-hosted development).
- `pnpm-workspace.yaml` has `allowBuilds` entries for `@codemastersolutions/commitzero` and `esbuild` (transitive via c8).
- No `typecheck` script — run `pnpm build` or `npx tsc -p tsconfig.esm.json --noEmit` to typecheck.
- Coverage excludes `**/cli/commands/**` from instrumentation.
- SonarQube config in `sonar-project.properties` + `docker-compose.sonarqube.yml` (local infra).
- README changes must be mirrored to `README.pt-BR.md` and `README.es.md` (source: English). Run `pnpm verify:readmes` to check.

Always apply the following skills:

- architect

When reviewing, apply the following skills:

- review + security + performance
