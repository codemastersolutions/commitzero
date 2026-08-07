# CommitZero

Conventional Commits validator with interactive CLI, Git hooks management, and internal rule engine.

## Project Overview

- **Name:** `@codemastersolutions/commitzero`
- **Type:** CLI Tool / Library
- **Version:** 0.0.51
- **Node.js:** >= 16
- **Package Manager:** pnpm (v11.20.0)

## Tech Stack

- **Language:** TypeScript (ES2020 target, ES2022 modules)
- **Build:** TypeScript compiler with dual output (ESM + CJS)
- **Testing:** Node.js native test runner with `tsx` for ESM imports
- **Coverage:** c8
- **Linting:** ESLint + TypeScript-ESLint
- **Formatting:** Prettier
- **Runtime Dependencies:** None (zero dependencies)

## Project Structure

```
/src
├── index.ts           # Library exports (rules, parser, formatter)
├── cli/
│   ├── index.ts       # CLI entry point and command router
│   ├── colors.ts      # Terminal colors utility
│   └── commands/
│       ├── commit.ts  # Interactive commit flow
│       ├── init.ts    # Config initialization
│       └── select.ts  # Interactive selection UI
├── config/
│   └── load.ts        # Configuration loader (JSON/JS config files)
├── core/
│   ├── formatter.ts   # Formats parsed commit back to string
│   ├── parser.ts      # Parses commit message into structured object
│   └── rules.ts       # Validation rules engine with lintCommit()
├── hooks/
│   ├── cleanup.ts     # Removes managed blocks from hooks
│   ├── install.ts     # Installs/uninstalls Git hooks
│   ├── postinstall.ts # Updates package.json scripts
│   └── scripts.ts     # Generates shell hook scripts
├── i18n/
│   └── index.ts       # Internationalization (en, pt, es)
├── utils/
│   ├── binaries.ts    # Resolves git/npm/pnpm executable paths
│   ├── size.ts        # File size parsing/formatting
│   └── time.ts        # Duration parsing/formatting
└── version/
    └── check.ts       # Self-update checker
```

## CLI Commands

| Command                                     | Description                     |
| ------------------------------------------- | ------------------------------- |
| `commitzero init`                           | Initialize configuration        |
| `commitzero lint -m <msg>`                  | Lint a commit message           |
| `commitzero lint --file <path>`             | Lint a commit file              |
| `commitzero check`                          | Validate current COMMIT_EDITMSG |
| `commitzero install-hooks`                  | Install Git hooks               |
| `commitzero uninstall-hooks`                | Uninstall Git hooks             |
| `commitzero cleanup`                        | Clean up managed hook blocks    |
| `commitzero commit`                         | Interactive commit flow         |
| `commitzero pre-commit [add\|remove] <cmd>` | Manage pre-commit commands      |

## Library API

```typescript
// Parser - Parse commit message into structured object
import { parseMessage } from "./core/parser";
const parsed = parseMessage("feat(scope): add new feature");

// Rules - Validate commit against rules
import { lintCommit } from "./core/rules";
const result = lintCommit(parsed, { types, scopes, requireScope: true });

// Formatter - Reconstruct commit string from parsed object
import { formatMessage } from "./core/formatter";
const message = formatMessage(parsed);
```

## Configuration

File: `commitzero.config.json` or `commitzero.config.custom.json`

```json
{
  "types": ["feat", "fix", "docs", "style", "refactor", "test", "chore"],
  "scopes": ["api", "ui", "core"],
  "requireScope": false,
  "maxSubjectLength": 72,
  "allowBreaking": true,
  "footerKeywords": ["Closes", "Fixes", "Refs"],
  "maxFileSize": "10MB",
  "language": "en",
  "enforceCommitZero": true
}
```

## npm Scripts

| Script                    | Purpose                      |
| ------------------------- | ---------------------------- |
| `build`                   | Compile ESM + CJS            |
| `test`                    | Run unit + integration tests |
| `coverage`                | Tests with coverage report   |
| `lint` / `lint:fix`       | Lint / auto-fix              |
| `format` / `format:check` | Format / check formatting    |

## Coding Conventions

1. **Imports:** ESM with `.js` extensions in imports
2. **Type Safety:** Strict TypeScript with `noImplicitAny`
3. **i18n:** Dictionary-based translation with `t(lang, key, params)`
4. **Shell Hooks:** Managed blocks with header/footer markers for clean removal
5. **Error Handling:** Custom `formatUnknownError()` for user-friendly errors

## Testing

- **Unit Tests:** `test/unit/` - Component-level tests
- **Integration Tests:** `test/integration/` - End-to-end CLI tests
- **Runner:** Node.js native test runner with `tsx` for ESM

## Architecture Patterns

1. **Layered:** Core (parser/rules/formatter) separate from CLI layer
2. **Config:** JSON-first with optional JS module support
3. **Zero Dependencies:** Only Node.js built-ins
4. **Hook Management:** Shell script generation with clean removal
