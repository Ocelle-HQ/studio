# Feature Specification: A cheaper hygiene proof leg (faster scanner, shorter test:scripts critical path)

**Feature Branch**: `claude/op-028-hygiene-cpu`

**Created**: 2026-12-28

**Status**: Draft

**Input**: User description: "Mission per triage 028 for #179 and #180, on PR #178's pooled hygiene leg as baseline
(start after #178 lands on main): phase 1 (#179) cuts the user+sys CPU of scripts/check-hygiene.mjs and its rule
helpers with findings (set, text, printed order) and exit status identical for every tree and every CLI mode, proven
by an equivalence check over the clean tree and every hygiene plant against the baseline scanner plus a control with
one rule disabled that makes it fail; phase 2 (#180) re-measures test:scripts per file at the phase 1 head and
shortens its critical path by regrouping the slowest test files or sharing their expensive setup, with the same test
names and assertions (name diff plus a control that deletes one test); no hygiene rule, plant, test assertion, ci.yml
job, matrix entry or timeout changes, no new dependency, no skipped or removed test and no new hygiene or
supply-chain exception; test-first, CPU and CI leg time before and after recorded. Baseline (operator, #178 landing
head b9883493): CI hygiene proof leg 341 571 ms (run 1) and 327 506 ms (run 2); clean run 282 s and 263 s; run sums
1322 s and 1259 s."

## Background

CI's `Gate: proof (hygiene)` job proves that the hygiene gate still refuses what it must. It runs the gate's exact
command (the hygiene `ciCommand`: the sync check, the hygiene scanner `scripts/check-hygiene.mjs`, `pnpm test:scripts`
and `pnpm test:terminology`) once on the clean tree and once for every plant (30 at the baseline) listed in
`gates/plants/hygiene/plant.json`. Mission 027 (#164, PR #178) runs the planted runs in a pool of 4 workers. That cut
the CI leg from about 592 s to about 340 s, but left the gate's own code alone (027 plan D8, operator decision
PLAN-CI-PERF-1-001 (a)) and amended 027's target from 300 s to 480 s. This mission carries the original 300 s goal.

The leg is now bound by CPU, not by waiting:

- **Baseline** (re-taken per the Assumptions at `main` 31f51699861dfdfaaf269ee103414b3b691c3a03, the commit holding
  PR #178, which also holds mission 005's 30th plant `[old-crate-name] plant-hygiene-crate-name.txt`; operator
  decision (a), 2026-12-29, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck): CI run 52614443800, job
  `Gate: proof (hygiene)`, both `success`, over 4 vCPU. Run A had a slower runner: the sums differ by about 28 %, the
  same runner spread PR #178 saw.
  - run A, attempt 1, job 162812759095: leg 397 149 ms; sum of all runs' durations 1 564 161 ms; clean run
    294 712 ms; plant `plant-hygiene-node-test` 295 614 ms;
  - run B, attempt 2 (a re-run of that job), job 162818079389: leg 311 234 ms; sum 1 220 909 ms; clean run
    260 250 ms; plant `plant-hygiene-node-test` 259 755 ms.
- **PR #178 reference** (operator, PR #178's landing head b9883493, 29 plants, two CI runs; kept as a reference, not
  the baseline): leg 341 571 ms and 327 506 ms; clean run 282 s and 263 s; sum of all runs' durations 1 322 s and
  1 259 s, over 4 vCPU.
- **The scanner** runs in 30 of the 31 runs (the sync check refuses one plant first; 28 plants are refused by the
  scanner, so their runs stop after it; `test:scripts` refuses `plant-hygiene-node-test`). It is
  CPU-bound text matching over about 3 000 files (027 research R1); under the pool's contention one scan takes
  17-40 s in CI against about 7 s alone.
- **`test:scripts`** runs fully twice: in the clean run and in the plant `plant-hygiene-node-test`, which
  `test:scripts` itself refuses. Each takes about 120-130 s alone since #150 (027 research R2, 1 399 tests) and about
  280 s under contention. The longer of the two sets the leg's critical path. The per-file times quoted in #180
  (architecture-gates 37.1 s and so on) were measured before #150 and are stale.
- **The floor**: the leg can never be shorter than the longer of (its longest single run) and (its total CPU divided
  by 4). Both terms must drop for the leg to reach 300 s.

Triage 028 (`triage/028-hygiene-leg-cpu.md`, approved by the operator) makes this one governance-security mission
with two phases in order: phase 1 for #179 (the scanner), phase 2 for #180 (`test:scripts`), re-measured at the
phase 1 head. Work on the code starts only after PR #178 is on `main`; the baseline revision is the `main` commit that
holds PR #178.

Terms used below:

- **Scanner**: `scripts/check-hygiene.mjs` together with the helper modules it loads under `scripts/hygiene/` (and
  the other modules it imports for its checks).
- **Baseline scanner**: the scanner at the baseline revision.
- **Output of a scanner run**: everything the run writes to standard output (every finding line, in order, and the
  closing count line) and its exit status (0 no finding, 1 findings, 2 failed closed).
- **CLI mode**: each way the scanner can be called: the default scan; `--root <dir>`; `--list-allowed`;
  `--storybook-static [dir]`; `--scan-dir <dir>`; one or more `--record <path>` (alone or with `--scan-dir`);
  `--stories-index <file>`; and an unknown argument (fails closed).
- **Scan environment**: the inputs besides the tree that change the scanner's output: the OS username of the account
  running it, `HYGIENE_FORBIDDEN_NAMES`, `HYGIENE_PRIVATE_REPOS`, and the clock (the scanner judges exception
  entries' dates against the current time).
- **Equivalence check**: a committed, repeatable procedure that runs the baseline scanner and the new scanner on the
  same tree, mode and scan environment and compares their outputs byte for byte.
- **Pooled leg**: `node scripts/gate-proof.mjs leg --gate hygiene --jobs 4`, the command the CI job runs.
- **CPU time**: user plus system CPU seconds of a process and its children, as `/usr/bin/time` reports them.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The hygiene scanner costs less CPU and finds exactly the same things (Priority: P1)

A maintainer waiting on CI wants the hygiene proof leg to finish sooner. The scanner runs about 30 times per leg, so
every CPU second saved in one scan is saved about 30 times, and also frees CPU for the two `test:scripts` runs that
compete for the same 4 vCPU. A security reviewer needs certainty that the faster scanner refuses exactly what the old
one refused: the same findings, the same text, the same order and the same exit status, on every tree.

**Why this priority**: it is the larger share of the leg's CPU, it has a strict yes/no proof (identical output), and
phase 2 is measured on top of it.

**Independent Test**: run the equivalence check on the clean tree, on every hygiene plant applied to a temporary
checkout, and on the targeted fixtures, then measure one clean-tree scan's CPU time before and after on the same
machine. Equivalence holds everywhere and the CPU time meets the target.

**Acceptance Scenarios**:

1. **Given** the clean tree at the phase 1 head, **When** the baseline scanner and the new scanner each run in the
   default mode with the same scan environment, **Then** their standard output is byte-identical and both exit 0.
2. **Given** a temporary checkout with one hygiene plant applied, for each plant in `gates/plants/hygiene/plant.json`,
   **When** both scanners run in the mode the gate's command uses, **Then** their outputs are byte-identical and
   their exit statuses are equal (1 for the plants the scanner refuses, 0 for the others).
3. **Given** the targeted fixtures (FR-004) in every CLI mode they apply to, **When** both scanners run on them,
   **Then** their outputs and exit statuses are identical.
4. **Given** a control copy of the new scanner with one rule disabled, **When** the equivalence check runs against
   it, **Then** the check fails and names at least one tree or fixture whose output differs.
5. **Given** the clean tree on one machine, **When** one default-mode scan's CPU time is measured for the baseline
   and for the new scanner (the median of at least 5 runs each, same machine, same load), **Then** the new scanner's
   CPU time is at least 40 % below the baseline's (SC-001).
6. **Given** the phase 1 head, **When** the pooled leg runs locally, **Then** the clean run exits 0 and every plant is
   refused with its expected failure pattern, and `node scripts/gate-proof.mjs coverage` passes.

---

### User Story 2 - The slowest test:scripts work no longer sets the leg's critical path (Priority: P2)

The same maintainer wants the longest run of the leg (the clean run and `plant-hygiene-node-test`, both bounded by
`pnpm test:scripts`) to finish sooner. A reviewer needs certainty that exactly the same tests still run with exactly
the same assertions: only how they are grouped into files changes, or expensive setup they repeat is shared.

**Why this priority**: it shortens the leg's other bound (the longest single run). It only makes sense measured on
top of phase 1, because phase 1 changes the contention and adds its own tests to `test:scripts`.

**Independent Test**: measure every `test:scripts` file's wall time alone at the phase 1 head, regroup or share setup
for the slowest, then compare the full list of test names before and after and measure again.

**Acceptance Scenarios**:

1. **Given** the phase 1 head, **When** each file `test:scripts` runs is timed alone, **Then** the per-file wall
   times are recorded and the slowest files are named before any test moves.
2. **Given** the phase 1 head and the phase 2 head, **When** `pnpm test:scripts` runs with a machine-readable reporter (TAP) at each,
   **Then** the sorted lists of test names (each with its suite path, duplicates kept) are identical and the test
   count is equal.
3. **Given** a control that deletes one test from the phase 2 head, **When** the name comparison runs, **Then** it
   fails and names the missing test.
4. **Given** the phase 2 head, **When** the per-file wall times are measured alone again, **Then** the slowest file
   meets the per-file target the operator sets after the re-measurement (SC-002).
5. **Given** the phase 1 head and the phase 2 head on the same machine, **When** `pnpm test:scripts` wall time and the
   local pooled leg's time and total CPU are measured at each, **Then** each phase 2 figure is no worse than its
   phase 1 figure, within 5 % (SC-007).
6. **Given** the phase 2 head, **When** the sync check, the hygiene plants and gate-proof coverage run, **Then** the
   sync check reports the tree in sync, every test file is run by `pnpm test:scripts` exactly once (FR-013),
   `plant-hygiene-node-test` is still refused by `test:scripts`, every plant still applies and is refused, and
   coverage passes.

---

### User Story 3 - The CI leg is measured against the agreed goal (Priority: P3)

The operator wants to know, from CI and not from a laptop, whether the leg now meets the 300 s goal #164 set.

**Why this priority**: it is the mission's outcome, but it depends on both phases and can only be measured at the
end.

**Independent Test**: two CI runs of the `Gate: proof (hygiene)` job at the mission's final head, with their job IDs,
leg times, clean-run times and run-duration sums recorded next to the baseline's.

**Acceptance Scenarios**:

1. **Given** the mission's final head, **When** the `Gate: proof (hygiene)` job runs twice in CI, **Then** both leg
   times, clean-run times, run-duration sums and job IDs are recorded beside the baseline's two runs.
2. **Given** both recorded runs, **When** they are compared with the goal, **Then** the record states whether both
   are at most 300 s (SC-003), and if not, the measured improvement and the floor explaining it, for the operator to
   decide.

---

### Edge Cases

- **Files the scanner reads as binary, in latin1, or with mixed line endings**: a pre-filter or a changed decoding
  must not change which of their lines are matched or how they are numbered. Covered by fixtures (FR-004).
- **Files with no extension, an upper-case extension, several dots, or a name that only looks like an extension**
  (for example `.npmrc`, `Dockerfile`, `x.MD`, `a.test.mjs.snap`): a path or extension pre-filter must decide exactly
  as the baseline does.
- **A finding on the first or the last line of a file, a file without a trailing newline, an empty file, a very long
  line**: line numbers and order stay identical.
- **Several findings on one line, or one line matching several rules**: the same findings in the same order.
- **The allow list and rule exceptions** (`--list-allowed`, the allow list entries, the operator-id exception that
  applies only to the default scan): the same lines are allowed or exempted, and `--list-allowed` prints the same
  text.
- **Scan environment**: a username or a `HYGIENE_FORBIDDEN_NAMES` / `HYGIENE_PRIVATE_REPOS` value that matches text
  in the tree produces the same findings in both scanners. Fixtures whose expected output is committed must not
  depend on who runs them or on the date: their findings do not change with the account's username, the CI secrets
  or the calendar.
- **Failing closed**: an unknown argument, a missing `--scan-dir` directory, a missing `--record` file, or an error
  while scanning still gives the same output and exit status (a missing record or directory is a finding; an error
  exits 2).
- **Symlinks, the built Storybook output and its `project.json`, PNG snapshots and the stories index**: the checks on
  them keep their exact output.
- **The anchor of `plant-hygiene-node-test`** lives in `scripts/hygiene/hygiene.test.mjs`: phase 2 must leave it
  there so the plant still applies unchanged.
- **Tests exempt by path**: a test whose text is exempt from a rule only because of the file it is in (for example
  every test of `scripts/hygiene/crate-names.test.mjs`, under `crate-names.mjs` `EXCLUDED` item 7) would be refused
  once moved; phase 2 leaves such tests in their file (FR-014).
- **More test files cost more CPU**: each new file is another process with its own module loading and setup, so a
  split can shorten one file and lengthen the leg. Phase 2 measures the pooled leg's CPU as well as per-file times,
  and SC-007 bounds `test:scripts` wall time and the pooled leg's time and CPU against the phase 1 head.
- **CI noise**: two runs per side may not separate a small gain from runner variance; the record names the runner
  and the job IDs so the operator can judge.

## Requirements *(mandatory)*

### Functional Requirements

#### Both phases: constraints

- **FR-001**: The mission MUST NOT add, remove or change any hygiene rule, finding text, allow list entry, rule
  exception, hygiene plant, `ci.yml` job, matrix entry, timeout or deadline, or the hygiene `ciCommand` in `ci.yml`
  and `plant.json`. Every test that exists at the baseline revision MUST keep its name, its suite path and its
  assertions (phase 2 may move it to another file, FR-012). New tests with their own assertions MAY be added, as
  FR-003, FR-004, FR-006, FR-007, FR-008, FR-012 and FR-013 require.
- **FR-002**: The mission MUST NOT add a dependency (runtime or development, direct or through a lockfile change),
  a hygiene exception or a supply-chain exception entry, and MUST NOT skip, remove, weaken or make conditional any
  test or gate check.
- **FR-003**: Each behaviour change MUST be test-first: a failing test committed and proven red before the change
  that makes it pass.

#### Phase 1 (#179): the scanner

- **FR-004**: The repository MUST hold targeted fixtures that exercise every boundary a performance change in the
  scanner could move: binary and latin1 content, mixed and missing line endings, empty files and long lines, files
  without an extension or with unusual extensions, findings on the first and last line, several findings on one
  line, allow-listed and exempted lines, the scan environment inputs, symlinks, and every CLI mode including the
  fail-closed ones. Every rule the scanner applies MUST produce at least one finding in at least one fixture. The
  fixtures MUST NOT make the repository's own hygiene scan report a finding, and MUST NOT need an allow list entry or
  rule exception for that (FR-001, FR-002; constitution VII): fixture content that would trip a rule is held as test
  code that builds it at run time, not as committed text.
- **FR-005**: For every tree, CLI mode and scan environment, the new scanner MUST write the same standard output
  byte for byte and exit with the same status as the baseline scanner.
- **FR-006**: The equivalence check MUST compare the baseline scanner and the new scanner on (a) the clean tree,
  (b) every hygiene plant applied to a temporary checkout, and (c) every fixture of FR-004 in each CLI mode it
  applies to, and MUST fail with the first differing tree or fixture, mode and output when any output or exit status
  differs.
- **FR-007**: The equivalence check MUST be shown to detect a difference: a control with one rule disabled in the new
  scanner MUST make it fail, and that control result MUST be recorded as phase 1 evidence.
- **FR-008**: The fixture-level part of the equivalence (FR-004, FR-005 on the fixtures) MUST run in the normal test
  suite on every change. The full check over the clean tree and every plant MUST be run at the phase 1 head and its
  result recorded, and MUST NOT run inside the hygiene `ciCommand`, so the leg this mission shortens does not grow.
- **FR-009**: The CPU time of one default-mode clean-tree scan MUST be measured for the baseline scanner and for the
  new scanner on the same machine (median of at least 5 runs each) and recorded with the machine's CPU count and
  model. Wall time alone, or a gain that only comes from running work in parallel, MUST NOT count toward SC-001.
- **FR-010**: At the phase 1 head the pooled leg MUST pass locally (clean run exits 0, every plant refused with its
  expected failure pattern) and `node scripts/gate-proof.mjs coverage` MUST pass; the local leg time and its total
  CPU MUST be recorded.

#### Phase 2 (#180): the test:scripts critical path

- **FR-011**: Before any test moves, phase 2 MUST record the wall time alone of every file `test:scripts` runs at the
  phase 1 head, and the test count.
- **FR-012**: Phase 2 MAY only regroup tests into files or share setup that tests repeat; every test MUST keep its
  name, its suite path and its assertions. The sorted list of test names with suite paths reported by
  `pnpm test:scripts` at the phase 1 head and at the phase 2 head, with duplicates kept, MUST be identical and the
  test counts equal, and a control that deletes one test MUST make that comparison fail. The tool that produces the
  list, and its own tests, MUST be part of the phase 1 head (operator decision PLAN-CORRECTNESS-1-003 (c)), so both
  lists cover the same test files. That assertions are unchanged is confirmed by reviewing the diff (SC-006), not by
  the name comparison.
- **FR-013**: Every new test file (in either phase) MUST be run by `pnpm test:scripts` exactly once. A new file under
  `tooling/speckit/test/` is named in the `package.json` `test:scripts` list, which the sync check keeps complete. A
  new file in a directory that `test:scripts` runs as a whole (`scripts/hygiene`, `scripts/gate-proof`,
  `scripts/supply-chain`, `scripts/vendor`) is imported by that directory's `index.js` entry point (for
  `scripts/hygiene`, `entry-points.test.mjs` checks this) and is NOT named in `package.json`. `test:story-flow` and
  the hygiene `ciCommand` MUST NOT change. Node's test concurrency flags MUST NOT change.
- **FR-014**: The test that `plant-hygiene-node-test` anchors on MUST stay in `scripts/hygiene/hygiene.test.mjs`, and
  so MUST the two lines on which `scripts/hygiene/crate-names.mjs` (`EXCLUDED` item 4, scope `anchored-lines`)
  anchors its old-crate-name exemption in that file: the line holding "only the three folders of the upstream
  example" and the `for (const folder of [` line directly after it, unchanged and still adjacent. Every plant's
  anchor MUST still be found where the plant expects it. Every test in `scripts/hygiene/crate-names.test.mjs` MUST
  stay in that file (its text is exempt from `old-crate-name` only through `EXCLUDED` item 7, scope `whole-file`).
  More generally, a test whose text relies on a path-scoped exemption (a `crate-names.mjs` `EXCLUDED` entry, an
  `ALLOW_LIST` entry or a `RULE_EXCEPTIONS` entry of `scripts/hygiene/rules.mjs`) MUST stay in the file that
  exemption names, since FR-001 forbids widening an exemption to follow it.
- **FR-015**: At the phase 2 head the per-file wall times alone MUST be measured again, the slowest file MUST meet the
  target of SC-002, the pooled leg MUST pass locally with its time and total CPU recorded, and coverage MUST pass.
  In addition, `pnpm test:scripts` wall time and the local pooled leg's time and total CPU MUST be measured at the
  phase 1 head and at the phase 2 head on the same machine as the phase 1 measurement (FR-010), recorded with that
  machine's CPU count and model, and each phase 2 figure MUST be no worse than its phase 1 figure, within 5 %
  (SC-007).

#### Mission outcome

- **FR-016**: At the mission's final head the CI `Gate: proof (hygiene)` job MUST be run twice and its leg time,
  clean-run time, run-duration sum and job ID recorded beside the baseline's two runs.

### Key Entities

- **Equivalence record**: for each tree or fixture and mode compared, the baseline and new outputs' digests and exit
  statuses, the baseline revision, and the control's failing result.
- **CPU measurement**: the machine (CPU count and model), the revision, the command, the per-run CPU times and their
  median, for the baseline and the new scanner.
- **Test inventory**: the sorted test names with suite paths and the test count, before and after phase 2, and the
  control's failing comparison.
- **Per-file timing**: each `test:scripts` file's wall time alone, at the phase 1 head and at the phase 2 head.
- **Phase comparison**: `pnpm test:scripts` wall time and the local pooled leg's time and total CPU at the phase 1
  head and at the phase 2 head, on one machine (CPU count and model), and the ratio of each.
- **Leg measurement**: leg time, clean-run time, run-duration sum and total CPU (locally) or job ID (in CI), at the
  baseline, after each phase locally, and at the final head in CI.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: One default-mode scan of the clean tree uses at least 40 % less CPU time (user plus system) than the
  baseline scanner on the same machine (median of at least 5 runs each), recorded with that machine's CPU count and
  model. Confirmed by the operator at the spec gate (2026-12-29).
- **SC-002**: After phase 2, the slowest `test:scripts` file alone runs within a target the operator sets from the
  phase 2 re-measurement (FR-011), recorded with the operator's decision before phase 2's implementation starts.
- **SC-003**: Both CI runs of the `Gate: proof (hygiene)` leg at the final head take at most 300 s. If either does
  not, the record gives the measured improvement against the baseline, the two CI runs at `main` 31f51699 (run
  52614443800 attempts 1 and 2: 397.1 s and 311.2 s, Background), and the leg's floor, and the operator judges
  whether the mission's goal is met. The PR #178 figures (341.6 s and 327.5 s at b9883493) stay recorded as a
  reference. Confirmed by the operator at the spec gate (2026-12-29); baseline re-taken by operator decision (a),
  2026-12-29, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck.
- **SC-004**: The equivalence check reports zero differences over the clean tree, every plant (30 at the baseline)
  and every fixture, and fails on its control (100 % of compared outputs identical, control detected).
- **SC-005**: The test count and the sorted test names with suite paths (duplicates kept) of `test:scripts` are
  identical at the phase 1 head and at the phase 2 head, and the deletion control is detected.
- **SC-006**: A reviewer can confirm from the mission's diff that none of these items is added, removed or changed:
  hygiene rules, finding texts, allow list entries, rule exceptions, hygiene plants, the names, suite paths and
  assertions of tests that exist at the baseline revision, `ci.yml` jobs, matrix entries, timeouts and deadlines,
  the hygiene `ciCommand` (in `ci.yml` and `plant.json`), dependencies and the lockfile, and hygiene or supply-chain
  exception entries; and that no test or gate check is skipped, removed, weakened or made conditional.
- **SC-007**: At the phase 2 head, on the same machine as the phase 1 measurement, `pnpm test:scripts` wall time,
  the local pooled leg's time and its total CPU time are each no worse than at the phase 1 head, within 5 % (at most
  105 % of the phase 1 figure).

## Assumptions

- PR #178 lands on `main` without changing the scanner or `test:scripts`; if it lands changed, the baseline revision
  is still the `main` commit that holds it, and the baseline figures are taken again there if the scanner or the leg
  changed.
- The targets in SC-001 and SC-003 are triage 028's recommendation (Q1), carried from #179 and #164, and the operator
  confirmed both at the spec gate (2026-12-29, SPEC-1-03 option (a)). The phase 2 no-regression bound SC-007 is the
  operator's answer to SPEC-1-04 (option (a), 5 % tolerance). SC-002 stays deferred: the operator sets it after the
  phase 2 re-measurement because #180's figures predate #150.
- The equivalence check compares standard output and exit status, which is everything the gate's command acts on.
  Standard error is only written when the scanner fails closed; there both scanners must still exit 2.
- The baseline scanner for the equivalence check is taken from the baseline revision. How the check obtains it (the
  CI checkout has no history), and whether worker threads have any place in the scanner, are plan decisions
  (triage Q2 and Q3); FR-008 and FR-009 bound them.
- Measurements on a developer machine or a cloud container are comparable only within one machine; every figure is
  recorded with its machine, and SC-001 compares only same-machine figures.
- Splitting test files changes neither what CI runs nor the gate's command: `pnpm test:scripts` still runs every test
  file listed or imported by a directory entry point, each exactly once (FR-013).
