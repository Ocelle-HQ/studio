---
phase: 1
round: 4
review: ops/001-dependabot-ignores/reviews/phase-1/round-4.md
candidate: 8fc5785
---

# Phase 1, fixes for review round 4

R4-01 is a refactor of test support code with no behaviour change, so this round has no red commit. The finding is
not a behaviour defect of the gate or of a test: it asks to remove a duplicated helper. The tests stay as they are, and
the proof is that the same tests pass before and after the change (163 tests in `node --test scripts/hygiene` on
both `25bcaf9` and `8fc5785`).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R4-01 | fixed: the `repo(files)` helper is moved into `scripts/hygiene/fixture-repo.mjs` as `repo(prefix, files)`; `hygiene.test.mjs` and `dependabot-ignores.test.mjs` import it and keep a one-line local `repo` with their old `mkdtemp` prefixes (`hyg-`, `hyg-dep-`), so no call site changes. Imports that became unused are removed. The module is not a test file: Node 22 loads `scripts/hygiene/index.js` for `node --test scripts/hygiene`, and that file imports the test files only. ESLint covers it through the `**/*.{mjs,cjs}` block (`npx eslint scripts/` clean). `operator-id.test.mjs` (from `main`, #93) keeps its own helper: it differs (it strips `GIT_*` variables), and it is not code of this phase. | skipped: refactor, no behaviour change | `scripts/hygiene/fixture-repo.mjs`, `scripts/hygiene/hygiene.test.mjs`, `scripts/hygiene/dependabot-ignores.test.mjs` (commit `8fc5785`) |

## Duplication check of the phase's code

Every added line of the phase's code against `main` (`3b9c4e0`: `scripts/check-hygiene.mjs`, `scripts/hygiene/rules.mjs`,
`scripts/hygiene/index.js`, `scripts/hygiene/dependabot-ignores.test.mjs`, `scripts/hygiene/fixture-repo.mjs`,
`scripts/hygiene/hygiene.test.mjs`) was compared with all tracked `.js`, `.mjs`, `.cjs`, `.ts` and `.svelte` files
outside `vendor/`. The check used windows of 8 non-blank, non-comment lines, which is stricter than SonarCloud's 10
lines. No block repeats code elsewhere. The SonarCloud figure must be re-checked on the next CI run of the candidate.

## Checks at the candidate `8fc5785`

| Command | Result |
|---|---|
| `pnpm test:scripts` (its `node --test` command run directly) | pass, 311/311 |
| `node --test scripts/hygiene` | pass, 163/163 (163 before the change) |
| `node scripts/check-hygiene.mjs` | pass, 0 findings |
| `pnpm test:terminology` | pass, 0 findings, 13/13 |
| `pnpm test:no-io` (includes the markdown-lint self-test) | pass, 220/220 |
| `npx eslint scripts/` | pass, no findings |
