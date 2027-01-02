---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: approved
base: 88b47c57b86030a90bc164a3a67b5845af03d413
head: 13a9957ae1b20c977a02089004efc8009825e30c
tdd_check: pass
lenses: [security, frontend, a11y, docs-hygiene]
architecture_receipt: architecture-1.json
architecture_digest: sha256:599bb21844221fcd5769fed623161e4b915c35f4234839d5c4c772653656fc0d
---

# Phase 1 review, round 1

## Findings

No blocking finding.

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | note | test-quality | security | tooling/speckit/bin/story-missing-hook.mjs:61 | No test fails when `real(importer)` is replaced by `importer`. Node resolves links before the hook sees the importer, so the two link cases (`story-test-exit.test.mjs`, "the importer counts by its real path" and "behind a link named playwright-core") pass either way. The code is right: with `--preserve-symlinks` the hook still logs the miss of a linked source file. | None for this phase. A hook case that starts the child with `--preserve-symlinks` would hold the real-path rule. |
| R1-02 | note | contract-fidelity | security | specs/030-kiblet-rules-screens/contracts/story-suite.md:36 | One route leaves the row "`bufferutil` imported by a source file of the package, also if it is caught: 2" open. A source file loaded in Node with Vite's `ssrLoadModule` has Vite's bundle as its importer, so condition 3 holds: with the import caught and another assertion failing, the file gave 1, not 2. The code follows condition 3 as written, and the plan, research, tasks and contracts do not mention this way of loading. An import that is not caught still gave 2. | None now. Do not load the package's sources with `ssrLoadModule` in its tests, or say in the contract that this route is not covered. |
| R1-03 | note | docs-hygiene | docs-hygiene | tooling/speckit/test/story-test-fixtures.test.mjs:615 | The comment still says that `pnpm-lock.yaml` "selects all four suites". It selects five now, which is why the layout below it gained a `studio-rules` test. | Say "all five suites" when the file is next changed. |

## Contract fidelity

- **Files and run.** `story-test.sh` puts every tracked `packages/studio-rules/**/*.test.mjs` in the new suite and
  leaves it out of `node`; `packages/studio-rules-other/` stays in `node`. The files run through the same function and
  mapping as `node`.
- **Selected by.** `story-suites.mjs` selects the suite for the package, `vendor/ocelle/**` and exactly the four shared
  inputs of the contract. The root `package.json`, `.npmrc`, `contracts/`, `tooling/speckit/`, `.specify/` and the Cargo
  files do not select it. A `.test.ts` file in the package is uncovered, so it cannot pass unseen.
- **Exception.** The three conditions are all in the hook: suite, package, importer. The runner clears
  `STORY_HOOK_SUITE` and sets it for each file. Rule R1-02 of specs/014 is unchanged for the other suites. R1-02 above
  names the one route where the conditions and the table differ.
- **Missing relative module.** `moduleRed` judges the suite under its own key by the rule of `node`; no condition was
  relaxed.
- **Lenses (D18).** `lit` covers the package, `frontend` leaves it out, and the text of `lit` names both packages. The
  patterns of the other packages are unchanged.
- **Scope.** Nothing under `crates/`, `apps/`, `packages/`, `contracts/`, `vendor/`, `.github/`, the root `package.json`
  or the lockfile changed. Every changed file outside the feature directory is in the Paths of T001 to T009. All nine
  tasks are ticked and their work is present. The installed copies equal their sources.
- **Lenses frontend and a11y.** The phase adds no screen, so they have no other subject here.
- **Architect Andy.** Receipt 1 has no finding; `phase-status 1` says ready at this head.

## Test quality

- The red commit holds the four test files only. In its log the new cases fail by assertions; the file verdicts are
  exit 1, none is 2. `tdd-check.test.mjs` failed there too, because one of its cases runs the runner's own tests.
- After the red commit one line changed in a test file: the D3 fixture layout gained a passing `studio-rules` test,
  because the lockfile now selects that suite. No assertion changed, and the green commit gives the reason.
- The existing expectations that changed (shared inputs, vendor, order, lens patterns) are exact comparisons as before
  and follow the contract. There is no skipped, focused or assertion-free case among the new tests. The empty test
  bodies are fixtures for the runner, not tests of this phase.
- Every row of the table "Tests" in the contract has a case, with both importers.
- Eight mutations in a disposable clone, against the selected cases of `story-test-exit.test.mjs` and
  `story-suites.test.mjs`: six were caught (no suite condition, no `node_modules` anchor, any package, suite not passed
  to the hook, a prefix match of the package directory, root `package.json` selecting the suite). Two survived: the real
  path (R1-01), and not clearing `STORY_HOOK_SUITE`, which changes nothing because the runner sets it for each file.

## Checks run

All on candidate 13a9957ae1b20c977a02089004efc8009825e30c, with Node 22.24.0 (the repository pins 22.22.2).

| Command | Result |
|---|---|
| `pnpm test:scripts` | pass, 1634 of 1634, none skipped |
| `pnpm test:story-flow` | pass, 65 of 65, none skipped, the two real-Vite cases included |
| `npm run hygiene` (`sync-check.mjs` and `check-hygiene.mjs`) | pass, 0 findings |
| `architecture-check.sh phase-status 1` | ready, 0 blocking |
| `story-suites`, `review-plan-phase` and `story-test-exit` tests in a clone of the candidate | pass: 174, 21 and 151 |
| The same three files with `tooling/speckit/bin` and `governance` of the base | red as expected: 23, 4 and 30 failures |
| Probe with the real Vite, playwright-core 1.62.1 and a Chromium that loaded a page | `studio-rules`: failing test 1, passing test 0. `node`: the same failing test 2, naming `bufferutil` and `fsevents`, with `STORY_HOOK_SUITE=studio-rules` set by the caller |
| `tdd-check.sh 1` | not run again by this review. The committed result says pass for 33e4aca75ec796139aa92787ba86a9ef068b92e1; the commits after it add only files in `reviews/phase-1/` |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | not run by this review: no Rust or Cargo file changed. The recorded head run of `tdd-check` has the cargo suite passing |
| `mission-shell` and `contract` suites | not run by this review: no file of theirs changed. The recorded head run of `tdd-check` has both passing |
| CI | not run: the candidate was not judged on CI by this review |
| `verdict.sh 1` | not run: it judges committed files, and the orchestrator commits this one |

## Earlier findings

None: this is the first round.
