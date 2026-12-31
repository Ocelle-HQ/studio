# Implementation Plan: A cheaper hygiene proof leg (faster scanner, shorter test:scripts critical path)

**Branch**: `claude/op-028-hygiene-cpu` | **Date**: 2026-12-29 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/028-hygiene-leg-cpu/spec.md` (triage 028, #179 and #180)

## Summary

Two phases on PR #178's pooled hygiene leg, started only after #178 is on `main` (D1).

**Phase 1 (#179)** makes one hygiene scan cheaper without changing a byte of its output. The scan's CPU is almost all
per line × per rule in `scripts/hygiene/rules.mjs` (research R1: 93 % in `scanText`, half of it in
`publicRepoLineFindings`). The change hoists work that depends only on the file or on nothing out of the per-line
loop, and guards each line rule with a literal necessary condition for the text the rule's regex actually runs on
(and each file, for regexes that run on the raw line), so lines that cannot match skip the regex (D2, D3). Rules, their order, the loop and the file
listing stay as they are. Equivalence is proven three ways: guard unit tests (the red tests), fixture equivalence
against expected output recorded from the baseline scanner in `test:scripts`, and a committed tool that compares the
baseline and new scanners on the clean tree, every plant and every fixture, with a control that must fail (D4, D7).
Phase 1 also adds the test inventory tool and its tests (D10, operator decision PLAN-CORRECTNESS-1-003 (c)), so they
are part of the phase 1 head that phase 2 compares against.

**Phase 2 (#180)** first measures every `test:scripts` file alone at the phase 1 head, the operator sets the per-file
target (SC-002), then the slowest files share their repeated setup or are split, every test keeping its name and suite
path, proven by a test inventory comparison with a deletion control (D9, D10).

The CI leg is then measured twice against the baseline (SC-003, FR-016).

## Technical Context

**Language/Version**: Node.js 22 ESM (`package.json` engines and `.nvmrc` pin 22.22.2); `node --test`.

**Primary Dependencies**: none new. The scanner keeps its one package dependency (`yaml`, already in the lockfile), loaded by
`scripts/check-hygiene.mjs` through dynamic `import('yaml')`; every other D1 module imports only `node:` built-ins
and other D1 modules. git
(`archive`, `ls-files`, `rev-parse`) for the equivalence tool; `scripts/gate-proof/lib.mjs` (`applyPlant`,
`loadPlants`) to apply plants.

**Storage**: committed evidence files under `specs/028-hygiene-leg-cpu/evidence/` (data-model); the expected fixture
output `scripts/hygiene/fixtures/equivalence-expected.json`.

**Testing**: `node --test` through `pnpm test:scripts`. New phase 1 hygiene test files live in `scripts/hygiene/`
and are imported by `scripts/hygiene/index.js` (FR-013, `entry-points.test.mjs`). The inventory tool's test is
`scripts/test-inventory.test.mjs`, a phase 1 file named in the `test:scripts` list (D10). `pnpm test:contract` also
exercises `scanText` (D4). Red/green by `red.sh` and `tdd-check.sh`; phase 2 records `tdd-exempt.md` kind
`no-behaviour` (D7).

**Target Platform**: Linux CI (`ubuntu-latest`, 4 vCPU) and developer machines.

**Project Type**: repository tooling (a merge gate and its tests), not product code.

**Performance Goals**: SC-001 (≥ 40 % less user+sys CPU per clean-tree scan), SC-002 (operator-set per-file target),
SC-003 (CI leg ≤ 300 s, else recorded improvement and floor), SC-007 (phase 2 no worse than phase 1 within 5 %), and
phase 1's new test files together cost ≤ 5 CPU-s (D6).

**Constraints**: byte-identical scanner output and equal exit status for every tree, mode and scan environment
(FR-005); no rule, finding text, allow list entry, rule exception, plant, `ci.yml` job, matrix entry, timeout,
deadline or `ciCommand` change (FR-001); no dependency, exception entry, skipped or weakened test (FR-002); no worker
threads or child processes in the scanner (D5); file listing code unchanged (D8); node test concurrency unchanged
(FR-013).

**Scale/Scope**: phase 1: `scripts/hygiene/rules.mjs` (and `scripts/check-hygiene.mjs` only where a file-level guard
is passed down), 3 new hygiene test files, the equivalence tool and its fixture builder, 1 expected-output file,
`scripts/hygiene/index.js`, the inventory tool `scripts/test-inventory.mjs` and its test (named in the `package.json`
`test:scripts` list), and one new test in `tooling/speckit/test/story-test-lists.test.mjs` (D9). `rules.mjs` has two
consumers that must keep their output: the hygiene gate (`scripts/check-hygiene.mjs`) and the contract gate
(`scripts/contract/check.mjs` imports `scanText` and calls it with default options; `pnpm test:contract` asserts it).
Phase 2: the slowest few files of `tooling/speckit/test/` and `scripts/hygiene/` (named after the measurement),
`package.json` `test:scripts` list, possibly `scripts/hygiene/index.js`.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I to VI (screens, boundaries, contracts, a11y, design system, naming) | Repository tooling only. No screen, host, core or `contracts/` change; no FR-018 impact (triage 028). | Pass, not applicable |
| VII Public-repository hygiene | Fixture content that would trip a rule is built by test code at run time (FR-004); the expected-output file holds the scanner's stdout run at the fixture root with relative arguments, whose messages withhold values, and a test asserts it holds no absolute home, user or temporary path, drive letter or the OS username (D4, D6); evidence goes through `redact-sandbox-paths.sh`, carries no machine paths and never records the OS username (D12). No allow list entry or exception. | Pass |
| VIII Test-first, evidence-based acceptance | Phase 1 red: guard unit tests, equivalence tool tests, inventory tool tests and the top-level test list assertion, red by assertion (D7). Phase 2 moves tests and shares setup only, so it records `tdd-exempt.md` kind `no-behaviour` (the reviewer judges); the inventory comparison proves it. The scanner speed-up changes no behaviour; the fixture equivalence and the full compare prove it. Every figure is recorded with its machine and every run (D11). | Pass |
| IX Independent review; the operator decides | Changes a merge gate's code: class governance-security, squad with security and ci-perf lenses, phase reviews with both lenses, Andy at every stage. Targets set by the operator (SC-001, SC-003, SC-007 at the spec gate; SC-002 at a gate after phase 2's measurement). No standard relaxed. | Pass |
| X Signed-off, conventional commits | DCO and conventional commits; `main` merged in by merge, never rebase. | Pass |
| Quality gates | Hygiene gate output unchanged by construction and by proof; the contract gate, the other consumer of `rules.mjs`, keeps its output (default-options `scanText` in the fixture equivalence, `pnpm test:contract` and the contract proof leg at the phase 1 head, D4); `sync-check.mjs` and `story-test-lists.test.mjs` keep the test lists complete (D9); gate-proof coverage and the pooled leg pass after each phase. | Pass |

Re-check after Phase 1 design: Pass, no principle changes status. Re-check after squad round 1 fixes: Pass; rows VII,
VIII and Quality gates updated (username never recorded, phase 2 `no-behaviour` exemption, contract gate as consumer).

## Design decisions

**D1 Baseline and start.** Implementation starts only after PR #178 is on `main`. The implementer merges `main` into
the branch (merge, never rebase) before `base.sh 1`. The baseline revision is that `main` commit; `evidence/baseline.json`
records its sha and the blob ids of `scripts/check-hygiene.mjs` and every module it imports under `scripts/`, so every
comparison and measurement names the same scanner (research R10). This set of modules is also the set D6's rule list
is read from.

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
them per line keep working (they compute the file context themselves when none is passed). `scanText(file, text)`
with default options, as `scripts/contract/check.mjs` calls it, keeps its exact result. The allow-list entries in
`rules.mjs` stay intact, comment lines and `linePattern` lines included, byte for byte: hoisting selects the entries
that apply to a file, it never edits or moves their lines. Among them are the two lines
`scripts/hygiene/crate-names.mjs` (`EXCLUDED` item 4, scope `anchored-lines`) anchors its old-crate-name exemption on
(the comment line holding "the listbox example names three folders (" and its `linePattern` line); D3 leaves them
intact too.

**D3 Literal guards per line and per file.** Each guarded regex gets a guard `need(text)` with the property
`regex matches the text it runs on ⇒ need(text)` (research R2). The text a regex runs on is the line after every
rewrite its helper applies first. Any rewrite can create a match, including one that only removes text: deleting a
middle segment joins its neighbours. In `pathFindings` (`rules.mjs` around line 384) the line goes through
`stripAllowed`, the `\/` → `/` unescape and, without `strictCi`, the removal of each CI root (`CI_ROOTS`, around
line 10); a raw line holding `/hom`, then the `/__w/` root, then `e/` and a name contains no `home`, yet after the
root is stripped it is a home path and `scanText` returns `user-path`. The kitty record path is unescaped in
`absolutePath` (around line 100). So a guard is never read off the raw line for a regex whose text a helper rewrites:
for those regexes (the `CI_ROOTS` matches under `strictCi`, the two unix and the Windows `user-path` regexes, the
kitty record path test) the guard is evaluated on the rewritten text, at the point the regex would run, after every
rewrite before it; they get no raw-line and no whole-file guard. Where no literal of the rewritten text is clear, the
rule stays unguarded and only gets D2's hoisting. Only regexes that run on the raw line get a raw-line and whole-file
guard. A guard is a literal: a substring or one of a set of
characters. For an `i`-flagged regex without the `u` flag the guard compares `toUpperCase()` of the literal and of the
text (the regex's own case folding maps through upper case, so `µ` and `μ` match each other while a `toLowerCase()`
check would miss them); guard literals are ASCII; an `iu` regex, and the matchers built from the scan environment
(`nameMatchers` for `os-username`, `repoMatchers` for `private-repo-ref`), stay unguarded. Before the per-line loop
the guard of each regex that runs on the raw line is also evaluated on the whole file text; such a regex whose guard
fails on the file is skipped for every line.
A guard is never computed by running the rule's regex on the whole file. Guards are keyed by guarded regex, not by
rule id (`credential-shape` has 10 regexes, `plant-hygiene-token` 3, `sandbox-path` 4, `private-host` 3 (`URL_HOST`,
`HOST_PORT`, `SCP_REMOTE`), `user-path` 3): one exported table in `rules.mjs` (`LINE_GUARDS`, entries
`{rule, regex: <name>, need}`) kept beside the regexes, so a reviewer reads each pair together and the guard unit
tests iterate the table. The order of rules within a line and the order of findings stay exactly as today.

**D4 Equivalence: fixtures in `test:scripts`, full check as evidence** (research R3, triage Q2, SPEC-1-06).
- `scripts/hygiene/equivalence-fixtures.test.mjs` builds the fixtures (D6) in a temporary directory at run time, runs
  the line rules in process through `scanText` (each option set the fixtures use, including the default options
  `scripts/contract/check.mjs` uses) and each CLI mode once through the real scanner, and compares both with
  `scripts/hygiene/fixtures/equivalence-expected.json`. Every scanner spawn uses the fixture root as `cwd` and
  `--root`, relative `--scan-dir`, `--record` and `--stories-index` arguments, and the explicit environment of D8, so
  output is stored and compared unmodified. It also asserts that the expected file's `baseline.revision` and scanner
  blob ids equal `evidence/baseline.json`, and that the expected file holds no absolute home, user or temporary path,
  no drive letter and not the OS username of the run.
- `scripts/hygiene/equivalence.mjs` (a tool, not a test file; contract in `contracts/equivalence-cli.md`):
  - `record --baseline <rev>` extracts the baseline scanner with `git archive` (as `compare` does) and writes the
    expected file from it, whatever the working tree's scanner is: an in-process section (fixture file, option set,
    findings), a CLI section with complete stdout (every finding line and the count line) and exit status, and the
    baseline revision and scanner blob ids. It refuses to overwrite an existing expected file without `--force`.
  - `compare --baseline <rev>` compares both scanners on the clean tree, every plant applied with `applyPlant` to a git
    checkout of HEAD, and every fixture in every mode; it writes `evidence/equivalence.json`. Each plant and clean-tree
    case must exit 0 or 1 with a count line; exit 2 there is a tool error; each case carries an expected exit.
  - `--control <rule>` disables that rule in the source of the module that emits it (found by D6's rule extraction,
    any module of the D1 set) in a temporary copy of the new scanner and must exit 1. Each side's evidence records
    the blob ids of the whole D1 module set; the control copy differs from HEAD in exactly the emitting module.
  - Small form for the tool's own tests: `--tree <dir>` (repeatable), `--baseline-scanner <dir>`, `--new-scanner
    <dir>` and `--fixtures <module>` select only those inputs; the default (none of them) is the full evidence run.
    `equivalence.test.mjs` uses only the small form.
- The expected file is recorded once, in phase 1's green step (2), with `record --baseline <baseline sha>`; it then
  comes from the D1 baseline blobs regardless of commit order. Nothing later in the phase may rewrite it. The phase
  review checks that `git log --oneline <baseline>..<phase head> -- scripts/hygiene/fixtures/equivalence-expected.json`
  lists exactly one commit and independently re-runs `compare --baseline <baseline sha>`, recording both results.
- The full `compare` (and its control) runs at the phase 1 head and again after any later scanner change in the phase
  (a fix round included). It never runs in the hygiene `ciCommand` (FR-008).
- The contract gate is the other consumer of `rules.mjs`. Phase 1 acceptance runs `pnpm test:contract` and
  `node scripts/gate-proof.mjs leg --gate contract` (default `--jobs 1`, as CI runs it) at the phase 1 head, besides
  the hygiene leg. The contract gate is not stage-traced, so gate-proof refuses `--jobs` above 1 for it.
- Default mode and `--root <repository root>` differ only in `parseArgs` (the root defaults to the scanner's parent
  directory), which D8 freezes; so the clean-tree comparison and the SC-001 timing use `--root <repository root>`,
  which also lets the extracted baseline scanner scan the repository.

**D5 No parallelism in the scanner** (triage Q3). No worker threads, child processes or async fan-out are added to
the scanner. SC-001 is judged on user+sys CPU only (FR-009).

**D6 Fixtures and their cost** (FR-004, SPEC-2-03).
- One fixture builder (`scripts/hygiene/equivalence-fixtures.mjs`, imported by the fixture test and by the tool, not
  by `line-guards.test.mjs`) creates the fixture trees from code: every rule fires at least once; at least one line
  per guarded regex of `LINE_GUARDS` (D3); binary and latin1 bytes, CRLF and CR and missing final newline, an empty
  file, a 100 000-character line, files without an extension, upper-case and multi-dot names, findings on the first
  and last line, several findings on one line, allow-listed and exempted lines, the operator-id exception at a record
  path, JSON-escaped paths (a home path and a macOS users path with every slash escaped, a Windows double-backslash
  path, each CI root under `strictCi`, an escaped kitty record path), a line without `strictCi` whose stripped CI root
  joins its neighbours into a home path (D3), each producing its finding, symlinks whose
  targets are fixed relative
  literals with no machine path, a `.gitignore`d and a not ignored untracked file, the Storybook static output with
  `project.json`, a PNG snapshot and a stories index, and each CLI mode including the fail-closed ones (unknown
  argument, missing `--scan-dir`, missing `--record`). Values that would trip a rule are assembled from fragments at
  run time, as `rules.mjs` already does, so the repository's own scan stays clean with no allow list entry. No
  fixture text contains a word `forbiddenNames(userInfo().username)` would flag; the fixture test fails with a clear
  message if one does.
- The clock is part of the scan environment (`check-hygiene.mjs` passes `Date.now()` to the exceptions validation).
  `security-age-exception` fires in fixtures only through date-independent defects or through dates at least 50
  years from any run date (for example 1970 and 2200), and the fixture test asserts every date in a fixture exception
  entry is at least 50 years from `Date.now()`, so the expected file never depends on the calendar.
- A coverage check in the test asserts that every rule id the scanner can emit appears in the expected file at least
  once. The rule list is extracted from every module of the D1 set (`scripts/check-hygiene.mjs` and every module it
  imports under `scripts/`, including `cargo-pins.mjs`, `licence.mjs`, `rust-toolchain.mjs`, `crate-names.mjs` and
  `vendor/integrity.mjs`), recognising `rule: '…'`, `const RULE = '…'`, `finding('…'` and a rule held in a variable
  assigned from one of those literals (as `security-age-exception` is at `check-hygiene.mjs` around line 265); the
  extractor fails on an emitting form it does not recognise, so the list is never hand-maintained. `crate-names.mjs`
  emits `old-crate-name` through `const RULE = 'old-crate-name'`, so a fixture makes `old-crate-name` fire, its value
  built from fragments at run time as `crate-names.mjs` builds it.
- Cost bound: phase 1's new test files (`line-guards.test.mjs`, `equivalence.test.mjs`,
  `equivalence-fixtures.test.mjs` and `scripts/test-inventory.test.mjs`) together cost at most 5 s user+sys, measured
  as `node --test` over those four files alone, median of at least 5 runs on the phase's machine, every run recorded
  in `evidence/cpu.json` (research R6). Line rules run in process; each CLI mode spawns the scanner once on a shared
  tree; the tools' tests use only tiny trees and fixture commands.

**D7 Test-first** (research R5, SPEC-2-02). Phase 1's red commit holds test files only:
- `scripts/hygiene/line-guards.test.mjs`: its own lines, built from fragments in the file (it does not import the
  fixture builder), at least one matching line per `LINE_GUARDS` entry; for every entry, every own line the regex
  matches passes the guard, checked against the text the helper's regex runs on, including crafted JSON-escaped
  inputs for `pathFindings` and the kitty record path and a line without `strictCi` in which stripping a CI root
  joins its neighbours into a home path (the guard passes on the rewritten text, the `user-path` finding is returned
  by `pathFindings`, and no entry of a rewritten regex is evaluated on the raw line); lines without the literal fail
  it; every table entry has a matching line; an `i` guard passes on a non-ASCII case pair (`µ`/`μ`).
- `scripts/hygiene/equivalence.test.mjs` (small form only): equal outputs pass, a one-line difference fails and is
  named with tree, mode and both lines, `record` then `compare` round-trips, `record` refuses to overwrite without
  `--force`, `--control` fails and records blobs for the whole module set that differ from HEAD's only in the
  emitting module (for a rule emitted in `rules.mjs` and for one emitted in another module of the set), a pair of scanners that both fail closed (exit 2) on a tree is a tool error and never a
  pass, non-empty parent `HYGIENE_*` values do not change the output, and the OS username (when 4 or more characters)
  is absent from what `record` and `compare --evidence` write.
- `scripts/test-inventory.test.mjs` (D10): runs the tool only on tiny fixture commands after `--`, never the default
  `test:scripts` list (that would recurse).
- A new test in `tooling/speckit/test/story-test-lists.test.mjs` (D9): every tracked top-level `scripts/*.test.mjs`
  is named in exactly one of `test:scripts` and `test:scripts:dormant`. It fails at the red commit by assertion,
  because `scripts/test-inventory.test.mjs` is not listed yet.

Red by assertion, never by a module resolution error (`story-test.sh` treats those as exit 2): the guards are an
export of the existing `rules.mjs`, and the tools' tests spawn them and assert on exit status without copying a
child's resolution error into the assertion message. Until the green commit adds the hygiene files to
`scripts/hygiene/index.js`, `entry-points.test.mjs` also fails by assertion (the story runner runs every `*.test.mjs`
directly, so the new files are covered either way). Green order: (1) the `LINE_GUARDS` table, the equivalence tool,
the fixture builder and the inventory tool, and the new files registered (`index.js`, `test:scripts`); (2) the
fixture equivalence test, `evidence/baseline.json` and the expected file recorded with `record --baseline <baseline
sha>`; (3) the D2 and D3 changes in the scanner. Phase 2 adds no behaviour (it moves tests and shares setup), so it
has no red commit and records `reviews/phase-2/tdd-exempt.md` kind `no-behaviour`; the reviewer judges it, and the
inventory comparison (D10) is its proof.

**D8 File listing and scan environment fixed** (research R4, SPEC-2-04). `listFiles`, `git()`, `walkDir`, `readText`,
`symlinkFindings`, `parseArgs` and `print` in `check-hygiene.mjs` keep their exact code. Every scanner spawn in the
equivalence tool (`record` and `compare`) and in `equivalence-fixtures.test.mjs` uses an explicit environment, never
bare `...process.env`: `PATH`, the same `HOME`, `GIT_CONFIG_NOSYSTEM=1`, `GIT_CONFIG_GLOBAL` set to an empty file, and
each `HYGIENE_*` variable set to the case's fake value or empty (so CI's secrets in the `test:scripts` step never reach
a fixture spawn). The OS username cannot be overridden; the fixtures therefore hold no text it would flag (D6). The
fixtures include one forbidden name and one private repository value that the text contains, and an ignored and a not
ignored untracked file. The clock is handled by D6.

**D9 Phase 2 order: measure, decide, change** (research R8).
1. At the phase 1 head, record each `test:scripts` file's wall time alone (each directory suite's files counted one
   by one), the run's wall time and CPU, the test inventory with the phase 1 tool (D10) and the pooled leg (D11) in
   `evidence/phase-2-before.json` and `evidence/test-inventory-phase-1.txt`.
2. **Operator gate "SC-002"**: the orchestrator brings the measurement and a proposed per-file target to the operator;
   the decision is recorded in `approvals.md` before phase 2's implementation starts (spec SC-002). This happens after
   `tasks` approval, between phase 1's acceptance and phase 2's `base.sh 2`.
3. Change, in order of preference: share setup that tests of one file repeat; split a file whose wall time alone is
   above the target into files of similar length. A directory suite (`scripts/hygiene` and the others with an
   `index.js`) is one process, so splitting a file inside it does not shorten the critical path; such a suite is
   shortened by shared setup, or by moving tests out of it to a file under `tooling/speckit/test/` or to a top-level
   `scripts/*.test.mjs`, named in the `test:scripts` list (never a new file inside a directory suite named in
   `package.json`, FR-013). `entry-points.test.mjs` and `story-test-lists.test.mjs` keep both destinations listed
   exactly once. Keep the anchor of `plant-hygiene-node-test` in `scripts/hygiene/hygiene.test.mjs`, and there too
   the two lines `crate-names.mjs` anchors its old-crate-name exemption on (the line holding "only the three folders
   of the upstream example" and the `for (const folder of [` line directly after it), unchanged and adjacent (FR-014).
   Tests of `scripts/hygiene/crate-names.test.mjs` stay in that file (exempt only through `crate-names.mjs`
   `EXCLUDED` item 7, `whole-file`), and so does any test whose text relies on a path-scoped exemption
   (`EXCLUDED`, `ALLOW_LIST`, `RULE_EXCEPTIONS`); no exemption is widened to follow a moved test (FR-001, FR-014).
4. Measure again (FR-015, D11) and compare the inventory (D10).

**D10 Test inventory** (FR-012, research R9; operator decision PLAN-CORRECTNESS-1-003 (c)). `scripts/test-inventory.mjs`
and `scripts/test-inventory.test.mjs` are phase 1 deliverables, so both are in the phase 1 head and the phase 1 and
phase 2 lists cover the same test files. The tool runs a test command with `--test-reporter=tap`, classifies entries by
the TAP YAML `type: 'test'` field (a suite, empty or not, is never an entry), turns them into one line per test
(`<suite path> > <name>`, ancestors joined by ` > `), sorted, duplicates kept, plus the count, and checks the count
against the run's `# tests` line. `record` writes it; `compare` diffs against a recorded list and exits 1 with the
first missing and first extra line. Phase 2 records the list at the phase 1 head
(`evidence/test-inventory-phase-1.txt`), compares at the phase 2 head, and runs the control (one test deleted in a
temporary copy) which must fail. `test-inventory.test.mjs` runs only tiny fixture commands after `--`.

**D11 Measurement protocol** (research R7, SPEC-2-01). All figures are recorded with machine (CPU count, model),
revision and every run, not only the median, in `evidence/cpu.json` and `evidence/leg.json`:
- SC-001: one clean-tree scan per run, both scanners called as `node <scanner> --root <repository root>` with
  identical argv (the baseline scanner extracted as in the equivalence contract), alternating, 7 runs each, median
  user+sys (`/usr/bin/time -f '%U %S'` where installed, else bash `time`; the tool used is recorded). Each run records
  its exit status and count line; a run that does not exit 0 with a zero count is invalid, never a figure.
- SC-007: `pnpm test:scripts` wall time, 5 runs per head; pooled leg time and total CPU, at least 7 runs per head; the
  two heads alternate within one session on one machine with no other load. Each figure is judged by the ratio of the
  medians. A ratio above 1.05 whose two heads' run ranges overlap is recorded as inconclusive and goes to the
  operator; it never passes on its own.
- Local leg after each phase (FR-010, FR-015): `node scripts/gate-proof.mjs leg --gate hygiene --jobs 4` passes, with
  time and total CPU.
- CI (FR-016): two runs of the `Gate: proof (hygiene)` job at the final head with no new commit: the job in the
  workflow run the final push triggers, then a re-run of that job in the same workflow run (FR-001 allows no new
  trigger, and a second push would change the head or cancel the first run). The orchestrator relays run id, run
  attempt, job id, head sha, conclusion, leg time, clean-run time and run-duration sum; both runs must be completed
  with conclusion `success`, like the baseline runs; the implementer records them in `evidence/leg.json`. If either run is above 300 s, the record gives the
  improvement against the baseline, the two CI runs at `main` 31f51699 (run 52614443800, job `Gate: proof
  (hygiene)`: attempt 1, job 162812759095, leg 397 149 ms, run sum 1 564 161 ms; attempt 2, job 162818079389, leg
  311 234 ms, run sum 1 220 909 ms; `evidence/baseline.json` `main_ci`; operator decision (a), 2026-12-29, relayed
  by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck), with the PR #178 figures (341.6 s and 327.5 s, `pr178_ci`) as a
  reference, and the floor, per the spec's definition: max(the longest CI run of the leg, total leg CPU / 4), the
  CPU term measured locally at the final head with `--jobs 4` and labelled a same-code local figure, both inputs and
  their sources recorded.

**D12 Evidence files and redaction.** Evidence lives in `specs/028-hygiene-leg-cpu/evidence/` (data-model). Every
evidence file passes `tooling/speckit/bin/redact-sandbox-paths.sh` before commit, holds no absolute path and never
the OS username (at most a boolean that it was a forbidden name), and stores outputs by digest (sha256) with exit
status, never raw finding text of the clean tree or plants beyond what the gate already prints. The expected fixture
file is not evidence and is not redacted (redaction would break the byte comparison); D4 keeps machine paths out of
it by construction and asserts it. Evidence never feeds a gate decision automatically: reviewers read it.

**D13 Two phases, one each per issue.** Phase 1 = #179 (D2-D8) plus the inventory tool (D10) that #180's proof needs
at the phase 1 head; phase 2 = #180 (D9). Both end with the local leg and coverage (FR-010, FR-015); phase 1 also with
the contract gate (D4). The CI measurement (FR-016) is a task of phase 2, at the mission's final head.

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
│   └── fixtures/equivalence-expected.json  # new, recorded with record --baseline (D4)
├── contract/check.mjs                      # unchanged; calls scanText with default options (D4)
├── test-inventory.mjs                      # new tool, phase 1 (D10)
└── test-inventory.test.mjs                 # new, phase 1 red; listed in test:scripts
tooling/speckit/test/story-test-lists.test.mjs  # phase 1 red: top-level scripts/*.test.mjs listed once (D9)
tooling/speckit/test/*.test.mjs             # phase 2: the slowest files, named after measurement (D9)
package.json                                # test:scripts list: phase 1 adds scripts/test-inventory.test.mjs;
                                            # phase 2 new files only (FR-013)
```

**Structure Decision**: everything stays in the existing `scripts/` and `tooling/speckit/test/` trees; no new package,
workspace or directory suite.

## Complexity Tracking

No constitution violation to justify.
