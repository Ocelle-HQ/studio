# Spec: Directory test entry points must import every test file

**Op**: [op.md](op.md) (triage 015, closes #97) | **Class**: bounded-op | **Semver**: none

## Intent

Every `*.test.mjs` file in a directory that `pnpm test:scripts` passes to `node --test` must run in that command, and
so in the hygiene CI job. Today two hygiene test files never run there, and nothing would notice a third. A guard test
makes such a gap fail loudly, and the two files are wired in.

## User Story 1: A test file in a directory entry point cannot be left out silently (Priority: P1)

As the operator, I want `pnpm test:scripts` to fail when a test file in one of its directory entry points is not
loaded by that directory's `index.js`, so a green hygiene job means every one of those tests ran.

**Independent test**: `node --test scripts/hygiene/entry-points.test.mjs`, and the test counts of
`pnpm test:scripts` against the directories' test files run directly (plan.md, "Test approach").

### Acceptance scenarios

1. **Given** the base tree with the guard added but not wired in, **When** the guard runs, **Then** it fails and names
   `scripts/hygiene/operator-id.test.mjs`, `scripts/hygiene/gitattributes.test.mjs` and
   `scripts/hygiene/entry-points.test.mjs` as not imported by `scripts/hygiene/index.js`, and names nothing in
   `scripts/gate-proof` or `scripts/vendor`.
2. **Given** `scripts/hygiene/index.js` imports all its test files, **When** `pnpm test:scripts` runs, **Then** it
   passes, the guard passes, and the tests of the three wired files appear in its output.
3. **Given** an `index.js` that imports `./gone.test.mjs`, which does not exist, **When** the guard checks it,
   **Then** it reports `gone.test.mjs` as a dead import.
4. **Given** an `index.js` whose only reference to a test file is a commented-out import (`//` or `/* */`), **When**
   the guard checks it, **Then** that file is reported as not imported.
5. **Given** an `index.js` line that contains `import(` in any form other than the accepted ones, **When** the guard
   checks it, **Then** the line is reported as an unrecognised import form.
6. **Given** a `test:scripts` command from which the guard derives no directory, or no directory equal to the guard's
   own, **When** the guard runs, **Then** it fails instead of passing with nothing checked.

### Edge cases

- `scripts/gate-proof/index.js` uses bare `import('./x')`; `scripts/hygiene/index.js` and `scripts/vendor/index.js`
  use `void import('./x')`. Both are accepted, with or without a trailing `;`, with single or double quotes.
- Only the directory itself is listed (no recursion): `node --test <dir>` loads `<dir>/index.js` and nothing below it.
- Files in the directory that are not `*.test.mjs` (`rules.mjs`, `lib.mjs`, `index.js`) are not required imports.
- A failure lists every gap at once, not only the first, with repository-relative paths.

## Requirements

- **FR-001**: A guard test, `scripts/hygiene/entry-points.test.mjs`, derives the directory entry points from the
  `test:scripts` script in `package.json`: every argument after `node --test` that is an existing directory.
- **FR-002**: For each such directory it fails when the directory has no `index.js`, has no `*.test.mjs` file, has a
  `*.test.mjs` file that `index.js` does not import (missing), imports a `./` file that does not exist in the
  directory (dead), or has a line outside comments that contains `import(` in an unaccepted form (unrecognised).
- **FR-003**: Accepted import forms, one per line: optional `void `, then `import(` with a `./<name>` string literal in
  single or double quotes, then `)`, then an optional `;`. Lines in `//` comments and text in `/* */` comments are
  ignored before matching.
- **FR-004**: The guard fails when the derived list is empty or does not contain the guard's own directory.
- **FR-005**: `scripts/hygiene/index.js` imports `operator-id.test.mjs`, `gitattributes.test.mjs` and
  `entry-points.test.mjs` in the existing `void import('./x')` form.
- **FR-006**: No change to `package.json`, `.github/`, `scripts/gate-proof/index.js`, `scripts/vendor/index.js` or any
  hygiene rule (`scripts/hygiene/rules.mjs`, `scripts/check-hygiene.mjs`).

## Out of scope

Automatic discovery in `index.js` (triage question 1(b)); replacing directory arguments (1(c)); checking that
top-level or tooling test files are named in `test:scripts` (question 3); `test:contract` and `test:scripts:dormant`;
issues #94, #63 and #90; timeouts or parallelism of the spawn-based hygiene tests.
