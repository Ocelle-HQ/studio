---
phase: 1
round: 5
review: ops/001-dependabot-ignores/reviews/phase-1/round-5.md
candidate: d48dae7
---

# Phase 1, fixes for review round 5

R5-01 is a static-analysis justification with no behaviour change, so this round has no red commit. The finding is
not a behaviour defect of the gate or of a test. It asks to clear SonarCloud's S4036 classification on a call that
already existed. Only a comment is added, and the same tests pass before and after the change (163 tests in
`node --test scripts/hygiene`, 311 in `test:scripts`).

The operator made the decision in the orchestrating session. Asked how to handle S4036 on `fixture-repo.mjs:12`,
the operator chose: "NOSONAR like precedent (Recommended)".

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R5-01 | fixed: the `execFileSync('git', ...)` call in `scripts/hygiene/fixture-repo.mjs` now carries an inline `// NOSONAR S4036: PATH trusted as for node; test-only`, in the form `scripts/check-hygiene.mjs:41` uses. A comment line above it gives the full reason: git is resolved from `PATH`, the same trust boundary as the node binary that runs the tests, and the code is test-only. To keep the line within 120 columns, the arrow function now wraps after `=>` (the NOSONAR must sit on the line with `'git'`). The arguments and options are unchanged. | skipped: no behaviour change (comment and line wrap only) | `scripts/hygiene/fixture-repo.mjs:12-14` (commit `d48dae7`) |
| R5-02 | note, no change: not code of this phase; covered by the round-3 operator acceptance (R3-01) | n/a | n/a |
| R5-03 | note, no change: `index.js` not importing `operator-id.test.mjs` comes from `main` (#93); left for a follow-up the operator may open | n/a | n/a |

The SonarCloud quality gate (security rating A, duplication at or below 3%) can only be confirmed after the candidate
is pushed and analysed. The next review round has to check it.

## Checks at the candidate `d48dae7`

| Command | Result |
|---|---|
| `pnpm test:scripts` (its `node --test` command run directly) | pass, 311/311 |
| `node --test scripts/hygiene` | pass, 163/163 |
| `node scripts/check-hygiene.mjs` | pass, 0 findings |
| `npx eslint scripts/` | pass, no findings |
| Line length of `scripts/hygiene/fixture-repo.mjs` | longest line 112 columns (limit 120) |
