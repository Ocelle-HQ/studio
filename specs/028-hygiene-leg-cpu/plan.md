# Implementation Plan: A cheaper hygiene proof leg (faster scanner, shorter test:scripts critical path)

**Branch**: `claude/op-028-hygiene-cpu` | **Date**: 2026-12-29 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/028-hygiene-leg-cpu/spec.md` (triage 028, #179 and #180)

## Summary

Two phases on PR #178's pooled hygiene leg, started only after #178 is on `main` (D1).

**Phase 1 (#179)** makes one hygiene scan cheaper without changing a byte of its output. The scan's CPU is almost all
per line × per rule in `scripts/hygiene/rules.mjs` (research R1: 93 % in `scanText`, half of it in
`publicRepoLineFindings`). The change hoists work that depends only on the file or on nothing out of the per-line
loop, and guards each line rule, and each file, with a literal necessary condition read off the rule's regex, so
lines that cannot match skip the regex (D2, D3). Rules, their order, the loop and the file listing stay as they are.
Equivalence is proven three ways: guard unit tests (the red tests), fixture equivalence against expected output
recorded from the baseline scanner in `test:scripts`, and a committed tool that compares the baseline and new
scanners on the clean tree, every plant and every fixture, with a control that must fail (D4, D7).

**Phase 2 (#180)** first measures every `test:scripts` file alone at the phase 1 head, the operator sets the per-file
target (SC-002), then the slowest files share their repeated setup or are split, every test keeping its name and suite
path, proven by a test inventory comparison with a deletion control (D9, D10).

The CI leg is then measured twice against the baseline (SC-003, FR-016).

## Technical Context

**Language/Version**: Node.js 22 ESM (`package.json` engines and `.nvmrc` pin 22.22.2); `node --test`.

**Primary Dependencies**: none new. The scanner keeps its one dependency (`yaml`, already in the lockfile). git
(`archive`, `ls-files`, `rev-parse`) for the equivalence tool; `scripts/gate-proof/lib.mjs` (`applyPlant`,
`loadPlants`) to apply plants.

**Storage**: committed evidence files under `specs/028-hygiene-leg-cpu/evidence/` (data-model); the expected fixture
output `scripts/hygiene/fixtures/equivalence-expected.json`.

**Testing**: `node --test` through `pnpm test:scripts`. New phase 1 test files live in `scripts/hygiene/` and are
imported by `scripts/hygiene/index.js` (FR-013, `entry-points.test.mjs`). The phase 2 inventory tool's test is
`scripts/test-inventory.test.mjs`, named in the `test:scripts` list. Red/green by `red.sh` and `tdd-check.sh`.

**Target Platform**: Linux CI (`ubuntu-latest`, 4 vCPU) and developer machines.

**Project Type**: repository tooling (a merge gate and its tests), not product code.

**Performance Goals**: SC-001 (≥ 40 % less user+sys CPU per clean-tree scan), SC-002 (operator-set per-file target),
SC-003 (CI leg ≤ 300 s, else recorded improvement and floor), SC-007 (phase 2 no worse than phase 1 within 5 %), and
phase 1's new tests add ≤ 5 CPU-s to one `test:scripts` run (D6).

**Constraints**: byte-identical scanner output and equal exit status for every tree, mode and scan environment
(FR-005); no rule, finding text, allow list entry, rule exception, plant, `ci.yml` job, matrix entry, timeout,
deadline or `ciCommand` change (FR-001); no dependency, exception entry, skipped or weakened test (FR-002); no worker
threads or child processes in the scanner (D5); file listing code unchanged (D8); node test concurrency unchanged
(FR-013).

**Scale/Scope**: phase 1: `scripts/hygiene/rules.mjs` (and `scripts/check-hygiene.mjs` only where a file-level guard
is passed down), 3 new test files, 1 tool, 1 expected-output file, `scripts/hygiene/index.js`. Phase 2: 1 tool and
its test, the slowest few files of `tooling/speckit/test/` and `scripts/hygiene/` (named after the measurement),
`package.json` `test:scripts` list, possibly `scripts/hygiene/index.js`.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I to VI (screens, boundaries, contracts, a11y, design system, naming) | Repository tooling only. No screen, host, core or `contracts/` change; no FR-018 impact (triage 028). | Pass, not applicable |
| VII Public-repository hygiene | Fixture content that would trip a rule is built by test code at run time (FR-004); the expected-output file holds only finding lines, whose messages withhold values; evidence goes through `redact-sandbox-paths.sh` and carries no machine paths (D12). No allow list entry or exception. | Pass |
| VIII Test-first, evidence-based acceptance | Phase 1 red: guard unit tests and equivalence tool tests, red by assertion (D7). Phase 2 red: inventory tool tests. Moving tests and the scanner speed-up change no behaviour; the fixture equivalence and inventory comparisons prove it. Every figure is recorded with its machine (D11). | Pass |
| IX Independent review; the operator decides | Changes a merge gate's code: class governance-security, squad with security and ci-perf lenses, phase reviews with both lenses, Andy at every stage. Targets set by the operator (SC-001, SC-003, SC-007 at the spec gate; SC-002 at a gate after phase 2's measurement). No standard relaxed. | Pass |
| X Signed-off, conventional commits | DCO and conventional commits; `main` merged in by merge, never rebase. | Pass |
| Quality gates | Hygiene gate output unchanged by construction and by proof; `sync-check.mjs` keeps the test lists complete; gate-proof coverage and the pooled leg pass after each phase. | Pass |

Re-check after Phase 1 design: Pass, no principle changes status.

## Design decisions

**D1 Baseline and start.** Implementation starts only after PR #178 is on `main`. The implementer merges `main` into
the branch (merge, never rebase) before `base.sh 1`. The baseline revision is that `main` commit; `evidence/baseline.json`
records its sha and the blob ids of `scripts/check-hygiene.mjs` and every module it imports under `scripts/`, so every
comparison and measurement names the same scanner (research R10).

**D2 Hoist what does not depend on the line.** In `scanText` and the helpers it calls per line:
- file-only tests are computed once per file, before the line loop: `isNpmrc`, the `EMAIL_SCOPE` and
  `EMAIL_SCOPE_EXTRA` scope flags, `COMMUNITY_FILES`, `KITTIFY_FILE`, `RECORD_FILE`, `KITTY_RECORD`, `KITTY_FILE`,
  `isOperatorRecord(file)`, the allow-list entries whose `file` or `filePattern` matches (for `isAllowed` and
  `stripAllowed`), and the email decision of `publicRepoLineFindings`;
- objects that depend on nothing are built once per module: the two `RegExp` objects `pathFindings` builds per call,
  and the Windows path regex;
- `nameMatchers` and `repoMatchers` are already per call; they stay per call (the scan environment can differ per
  call).
Global (`g`) regexes keep being used only through `matchAll` and `replace`, which reset `lastIndex`; a regex used with
`.test()` is never given the `g` flag. The helpers keep their exported signatures, so callers and tests that call
them per line keep working (they compute the file context themselves when none is passed).

**D3 Literal guards per line and per file.** Each line rule gets a guard `need(text)` with the property
`rule matches line ⇒ need(line)` (research R2), read off the regex as a literal: a substring, one of a set of
characters, or a case-folded substring for `i`-flagged regexes. Before the per-line loop the guard is also evaluated
on the whole file text; a rule whose guard fails on the file is skipped for every line. A guard is never computed by
running the rule's regex on the whole file. Guards and the rule they guard are kept side by side in `rules.mjs` in one
exported table (`LINE_GUARDS`, rule id → guard), so a reviewer reads each pair together and the guard unit tests
iterate the table. A rule with no clear literal stays unguarded. The order of rules within a line and the order of
findings stay exactly as today.

**D4 Equivalence: fixtures in `test:scripts`, full check as evidence** (research R3, triage Q2, SPEC-1-06).
- `scripts/hygiene/equivalence-fixtures.test.mjs` builds the fixtures (D6) in a temporary directory at run time, runs
  the line rules in process through `scanText` and each CLI mode once through the real scanner, and compares with
  `scripts/hygiene/fixtures/equivalence-expected.json`.
- `scripts/hygiene/equivalence.mjs` (a tool, not a test file) has three modes (contract in
  `contracts/equivalence-cli.md`): `record` writes the expected file from the scanner in the working tree;
  `compare --baseline <sha>` extracts the baseline scanner with `git archive` and compares both scanners on the clean
  tree, every plant applied to a temporary copy of the tree with `applyPlant`, and every fixture in every mode;
  `--control <rule>` runs the comparison against a copy of the new scanner with that rule's findings removed and
  must exit 1. It writes `evidence/equivalence.json`.
- The expected file is recorded from the unchanged scanner in the first green commit of phase 1, before any scanner
  change. After that commit, nothing in the phase may rewrite it; a reviewer checks that it is unchanged from that
  commit to the phase head.
- The full `compare` (and its control) runs at the phase 1 head and again after any later scanner change in the phase
  (a fix round included). It never runs in the hygiene `ciCommand` (FR-008).

**D5 No parallelism in the scanner** (triage Q3). No worker threads, child processes or async fan-out are added to
the scanner. SC-001 is judged on user+sys CPU only (FR-009).

**D6 Fixtures and their cost** (FR-004, SPEC-2-03).
- One fixture builder (`scripts/hygiene/equivalence-fixtures.mjs`, imported by the test and by the tool) creates the
  fixture trees from code: every rule fires at least once; binary and latin1 bytes, CRLF and CR and missing final
  newline, an empty file, a 100 000-character line, files without an extension, upper-case and multi-dot names,
  findings on the first and last line, several findings on one line, allow-listed and exempted lines, the operator-id
  exception at a record path, symlinks, a `.gitignore`d and a not ignored untracked file, the Storybook static output
  with `project.json`, a PNG snapshot and a stories index, and each CLI mode including the fail-closed ones (unknown
  argument, missing `--scan-dir`, missing `--record`). Values that would trip a rule are assembled from fragments at
  run time, as `rules.mjs` already does, so the repository's own scan stays clean with no allow list entry.
- A coverage check in the test asserts that every rule id the scanner can emit appears in the expected file at least
  once (the rule list is read from `rules.mjs` and the scanner's own finding pushes, not hand-maintained).
- Cost bound: phase 1's new tests together add at most 5 s user+sys to one `pnpm test:scripts` run alone on the
  phase's machine (research R6), recorded in `evidence/cpu.json`. Line rules run in process; each CLI mode spawns the
  scanner once on a shared tree.

**D7 Test-first** (research R5, SPEC-2-02). Phase 1's red commit: `scripts/hygiene/line-guards.test.mjs` (every
`LINE_GUARDS` entry: every fixture line its rule matches passes the guard; lines without the literal fail it; the
table covers every guarded rule) and `scripts/hygiene/equivalence.test.mjs` (the tool on two tiny trees: equal
outputs pass, a one-line difference fails and is named with tree, mode and both lines, `record` then `compare`
round-trips, `--control` fails). Red by assertion, never by a module resolution error (`story-test.sh` treats those as
exit 2): the guards are an export of the existing `rules.mjs`, and the tool's tests assert on its exit status without
copying a child's resolution error into the assertion message. The red commit holds test files only; until the green
commit adds them to `scripts/hygiene/index.js`, `entry-points.test.mjs` also fails by assertion (the story runner runs
every `*.test.mjs` directly, so the new files are covered either way). Green order: (1) the guards table and the tool, (2) the
fixture builder, the fixture equivalence test and the expected file recorded from the unchanged scanner, (3) the D2
and D3 changes in the scanner. Phase 2's red commit: `scripts/test-inventory.test.mjs`.

**D8 File listing and scan environment fixed** (research R4, SPEC-2-04). `listFiles`, `git()`, `walkDir`, `readText`,
`symlinkFindings`, `parseArgs` and `print` in `check-hygiene.mjs` keep their exact code. The equivalence tool runs both
scanners with `GIT_CONFIG_NOSYSTEM=1`, `GIT_CONFIG_GLOBAL` set to an empty file, the same `HOME`, and each case's
`HYGIENE_FORBIDDEN_NAMES` and `HYGIENE_PRIVATE_REPOS`; the fixtures include one name and one private repository value
that the text contains, and an ignored and a not ignored untracked file.

**D9 Phase 2 order: measure, decide, change** (research R8).
1. At the phase 1 head, record each `test:scripts` file's wall time alone (each directory suite's files counted one
   by one), the run's wall time and CPU, the test inventory (D10) and the pooled leg (D11) in
   `evidence/phase-2-before.json`.
2. **Operator gate "SC-002"**: the orchestrator brings the measurement and a proposed per-file target to the operator;
   the decision is recorded in `approvals.md` before phase 2's implementation starts (spec SC-002). This happens after
   `tasks` approval, between phase 1's acceptance and phase 2's `base.sh 2`.
3. Change, in order of preference: share setup that tests of one file repeat; split a file whose wall time alone is
   above the target into files of similar length. A directory suite (`scripts/hygiene` and the others with an
   `index.js`) is one process, so splitting a file inside it does not shorten the critical path; such a suite is
   shortened by shared setup, or by moving tests to a file named in the `test:scripts` list, which keeps them in
   `test:scripts` exactly once (FR-013) and must not move the `plant-hygiene-node-test` anchor. Keep the anchor of `plant-hygiene-node-test` in
   `scripts/hygiene/hygiene.test.mjs` (FR-014). Register each new file exactly once (FR-013).
4. Measure again (FR-015, D11) and compare the inventory (D10).

**D10 Test inventory** (FR-012, research R9). `scripts/test-inventory.mjs` runs a test command with
`--test-reporter=tap`, turns its output into one line per test (`<suite path> > <name>`, ancestors joined by ` > `),
sorted, duplicates kept, plus the count; `record` writes it, `compare` diffs against a recorded list and exits 1 with
the first missing and first extra line. Phase 2 records the list at the phase 1 head
(`evidence/test-inventory-phase-1.txt`), compares at the phase 2 head, and runs the control (one test deleted in a
temporary copy) which must fail.

**D11 Measurement protocol** (research R7, SPEC-2-01). All figures are recorded with machine (CPU count, model),
revision and every run, not only the median, in `evidence/cpu.json` and `evidence/leg.json`:
- SC-001: one default-mode clean-tree scan, baseline and new scanner alternating, 7 runs each, median user+sys
  (`/usr/bin/time -f '%U %S'` where installed, else bash `time`; the tool used is recorded).
- SC-007: `pnpm test:scripts` wall time, 5 runs per head; pooled leg time and total CPU, 3 runs per head; the two heads
  alternate within one session on one machine with no other load.
- Local leg after each phase (FR-010, FR-015): `node scripts/gate-proof.mjs leg --gate hygiene --jobs 4` passes, with
  time and total CPU.
- CI (FR-016): the orchestrator triggers two runs of the `Gate: proof (hygiene)` job at the final head and relays job
  ids, leg time, clean-run time and run-duration sums; the implementer records them in `evidence/leg.json`. If either
  run is above 300 s, the record gives the improvement against 341.6 s and 327.5 s and the floor (max of the longest
  run and total run time / 4).

**D12 Evidence files and redaction.** Evidence lives in `specs/028-hygiene-leg-cpu/evidence/` (data-model). Every
evidence file passes `tooling/speckit/bin/redact-sandbox-paths.sh` before commit, holds no absolute path, and stores
outputs by digest (sha256) with exit status, never raw finding text of the clean tree or plants beyond what the
gate already prints. Evidence never feeds a gate decision automatically: reviewers read it.

**D13 Two phases, one each per issue.** Phase 1 = #179 (D2-D8), phase 2 = #180 (D9, D10). Both end with the local leg
and coverage (FR-010, FR-015). The CI measurement (FR-016) is a task of phase 2, at the mission's final head.

## Project Structure

### Documentation (this feature)

```text
specs/028-hygiene-leg-cpu/
├── spec.md, approvals.md, triage.ref, checklists/
├── plan.md                      # this file
├── research.md                  # R1-R10
├── data-model.md                # evidence records
├── quickstart.md                # how to run the proofs and measurements
├── contracts/
│   ├── equivalence-cli.md       # scripts/hygiene/equivalence.mjs
│   └── test-inventory-cli.md    # scripts/test-inventory.mjs
├── evidence/                    # written during implementation (D12)
└── tasks.md                     # /speckit-tasks
```

### Source Code (repository root)

```text
scripts/
├── check-hygiene.mjs                       # unchanged except passing file context down if needed (D2, D8)
├── hygiene/
│   ├── rules.mjs                           # D2 hoisting, D3 LINE_GUARDS and guarded loop
│   ├── index.js                            # imports the new test files (FR-013)
│   ├── equivalence.mjs                     # new tool (D4)
│   ├── equivalence-fixtures.mjs            # new fixture builder (D6)
│   ├── line-guards.test.mjs                # new, phase 1 red (D7)
│   ├── equivalence.test.mjs                # new, phase 1 red (D7)
│   ├── equivalence-fixtures.test.mjs       # new, phase 1 green (D4)
│   └── fixtures/equivalence-expected.json  # new, recorded from the baseline scanner (D4)
├── test-inventory.mjs                      # new tool (D10)
└── test-inventory.test.mjs                 # new, phase 2 red; listed in test:scripts
tooling/speckit/test/*.test.mjs             # phase 2: the slowest files, named after measurement (D9)
package.json                                # phase 2: test:scripts list (new files only, FR-013)
```

**Structure Decision**: everything stays in the existing `scripts/` and `tooling/speckit/test/` trees; no new package,
workspace or directory suite.

## Complexity Tracking

No constitution violation to justify.
