---
description: "Tasks for a cheaper hygiene proof leg (faster scanner, shorter test:scripts critical path)"
---

# Tasks: A cheaper hygiene proof leg (faster scanner, shorter test:scripts critical path)

**Input**: `specs/028-hygiene-leg-cpu/`: plan.md (D1 to D13), spec.md (US1 to US3, FR-001 to FR-016, SC-001 to
SC-007), research.md (R1 to R10), data-model.md, contracts/equivalence-cli.md, contracts/test-inventory-cli.md,
quickstart.md.

**Tests**: required (constitution VIII, plan D7). Phase 1 starts with one tests-only red commit (T001 to T005),
recorded with `red.sh 1 phase`. Phase 2 moves tests and shares setup only and records
`reviews/phase-2/tdd-exempt.md` kind `no-behaviour` (plan D7); the inventory comparison (T026) is its proof.

**Start condition** (plan D1): no task starts before PR #178 is on `main`. The orchestrator then merges `main` into
the branch (merge, never rebase) and runs `base.sh 1`. The baseline revision is that `main` commit.

**Two phases**, one per issue (plan D13): phase 1 = #179 plus the inventory tool (operator decision
PLAN-CORRECTNESS-1-003 (c)), phase 2 = #180. Between them the operator sets SC-002 from the measurement T022 records
(plan D9 step 2), before `base.sh 2`.

**Every commit** passes `node scripts/check-hygiene.mjs` on its own (run it first, commit only on 0 findings), is
signed off and uses a conventional subject. Values that would trip a hygiene rule are assembled from fragments at run
time, never written literally (plan D6, constitution VII). Every measurement embeds data-model.md Machine
(`Machine.cpus`, `Machine.model`, `Machine.node`, `Machine.timer`, `Machine.where`). T018, T021 and T028 run on one
machine (FR-015).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an open task)
- **[Story]**: US1 to US3 from spec.md

---

## Phase 1: Faster scanner with byte-identical output, and the test inventory tool (User Story 1)

**Goal**: one default-mode clean-tree scan uses at least 40 % less user+sys CPU (SC-001) with stdout and exit status
identical to the baseline scanner for every tree, mode and scan environment (FR-005), proven by guard tests, fixture
equivalence in `test:scripts` and the full compare with its control (SC-004). The test inventory tool is in the phase
1 head (plan D10).

**Independent test**: quickstart.md "Phase 1" steps 1 to 8 pass at the phase head; `evidence/equivalence.json` has
`differences: 0` and a detected control; `evidence/cpu.json` shows `reduction ≥ 0.40`.

### Red: tests first (one tests-only commit, then `red.sh 1 phase`)

- [ ] T001 [P] [US1] Create `scripts/hygiene/line-guards.test.mjs` per plan D7 (first bullet) and D3: its own lines
  built from fragments in the file (no import of the fixture builder); for every `LINE_GUARDS` entry
  (`{rule, regex, need}`, keyed by guarded regex) every own line the regex matches passes `need`, checked on the text
  the helper's regex runs on; the JSON-escaped `pathFindings` and kitty record path inputs; the line without
  `strictCi` whose stripped CI root joins its neighbours into a home path (guard passes on the rewritten text,
  `pathFindings` returns `user-path`, no rewritten-regex entry is evaluated on the raw line); lines without the
  literal fail `need`; every table entry has a matching line; an `i` guard passes on `µ`/`μ`. Import `rules.mjs` as a
  namespace so a missing export fails by assertion, never by a resolution error.
- [ ] T002 [P] [US1] Create `scripts/hygiene/equivalence.test.mjs` per plan D7 (second bullet) and
  contracts/equivalence-cli.md, small form only (`--tree`, `--baseline-scanner`, `--new-scanner`, `--fixtures`):
  equal outputs pass; a one-line difference fails naming tree, mode and both lines; `record` then `compare`
  round-trips; `record` refuses to overwrite without `--force`; `--control` fails and records blobs for the whole D1
  module set that differ from HEAD's only in the emitting module (one rule emitted in `rules.mjs`, one in another
  module of the set; data-model.md `equivalence.json` `control.emitter` and `scanners.*.blobs`); two scanners that
  both exit 2 on a tree are a tool error, never a pass; non-empty parent `HYGIENE_*` values do not change the output;
  the OS username (4 or more characters) is absent from what `record` and `compare --evidence` write. Spawn the tool
  and assert on exit status without copying a child's resolution error into the assertion message.
- [ ] T003 [P] [US1] Create `scripts/test-inventory.test.mjs` per contracts/test-inventory-cli.md and plan D10, using
  only tiny fixture commands after `--` (never the default `test:scripts` list): leaf tests by TAP `type: 'test'`
  (an empty suite is never an entry); suite paths joined by ` > `; byte-order sort with duplicates kept and the
  `count:` line; the count checked against `# tests`; a skipped or todo test keeps its ` # SKIP` / ` # TODO` suffix;
  `compare` exits 0 on identical lists and 1 with the first missing and first extra line on a deleted test; exit 2
  on a parse error.
- [ ] T004 [P] [US1] In `tooling/speckit/test/story-test-lists.test.mjs`, add the plan D7 (fourth bullet) test: every
  tracked top-level `scripts/*.test.mjs` (`git ls-files`) is named in exactly one of `package.json`'s `test:scripts`
  and `test:scripts:dormant`.
- [ ] T005 [US1] Commit T001 to T004 alone (tests only, `test(hygiene): …` subject, no change to `package.json` or
  `scripts/hygiene/index.js`) and run `.specify/extensions/story/scripts/red.sh 1 phase`. Expected `red: true` with
  assertion failures only: T001 to T003 (no `LINE_GUARDS`, no tools yet), T004 (`scripts/test-inventory.test.mjs` not
  listed), and `entry-points.test.mjs` (new hygiene test files not imported by `index.js`). Every other test passes.

### Green (1): guards table, tools, fixture builder, registration

- [X] T006 [US1] In `scripts/hygiene/rules.mjs`, add the exported `LINE_GUARDS` table per plan D3 beside the regexes
  it guards: one entry per guarded regex that runs on the raw line, and for the rewritten regexes (`CI_ROOTS` under
  `strictCi`, the two unix and the Windows `user-path` regexes, the kitty record path) an entry whose `need` is
  evaluated on the rewritten text; ASCII literals, `toUpperCase()` comparison for `i` regexes without `u`; `iu`
  regexes and the scan-environment matchers stay unguarded. The scanning loop does not use the table yet. T001 passes.
- [X] T007 [P] [US1] Create `scripts/hygiene/equivalence-fixtures.mjs` per plan D6 and D8: every case of D6's first
  bullet (each guarded regex of `LINE_GUARDS` matched at least once, the escaped-path and CI-root join cases, symlinks
  with fixed relative targets, ignored and not ignored untracked files, the Storybook output, PNG snapshot and stories
  index, every CLI mode including the fail-closed ones); dates at least 50 years from any run date (D6 second bullet);
  one forbidden name and one private repository value present in the text (D8); nothing the OS username would flag.
  The module also exports the D6 rule extraction (rule ids and their emitting module over the D1 module set,
  recognising the emitting forms of D6 third bullet and failing on an unknown one), used by T008 and T013.
- [X] T008 [US1] Create `scripts/hygiene/equivalence.mjs` per contracts/equivalence-cli.md and plan D4 and D8:
  `record --baseline <rev>` (in-process section, CLI section with complete stdout and exit, baseline revision and
  blob ids; refuses to overwrite without `--force`), `compare --baseline <rev>` (clean tree with
  `--root <repository root>`, every plant applied with `applyPlant` to a git checkout of HEAD with its expected exit,
  every fixture in every mode; exit 2 on a both-fail-closed case or tool error), `--control <rule>` (rule disabled in
  the source of its emitting module found by D6's rule extraction), the small form, the explicit spawn environment of
  D8, and evidence per data-model.md `equivalence.json` (`equivalence.json.scanners`, `equivalence.json.env`,
  `equivalence.json.cases[]` with `expected_exit`, `equivalence.json.scanner_refused`, `equivalence.json.differences`,
  `equivalence.json.control`; outputs by digest, no OS username). T002 passes.
- [X] T009 [P] [US1] Create `scripts/test-inventory.mjs` per contracts/test-inventory-cli.md and plan D10 (default
  command read from `package.json`'s `test:scripts`, never a copy). T003 passes.
- [X] T010 [US1] Register the new test files: import `line-guards.test.mjs` and `equivalence.test.mjs` in
  `scripts/hygiene/index.js`; add `scripts/test-inventory.test.mjs` to the `test:scripts` list in `package.json`
  (FR-013; no other change to `package.json`, `test:story-flow` or concurrency flags). T004 and
  `entry-points.test.mjs` pass.

### Green (2): baseline and expected output from the unchanged scanner

- [X] T011 [US1] Write `specs/028-hygiene-leg-cpu/evidence/baseline.json` per data-model.md `baseline.json`
  (`revision` = the D1 baseline commit, `scanner` = blob ids of the D1 module set, `main_ci` = the two baseline CI
  runs at `main` 31f51699, run 52614443800 attempts 1 and 2 with their job ids and figures as data-model.md lists
  them, `pr178_ci` = the PR #178 reference runs).
- [X] T012 [US1] Run `node scripts/hygiene/equivalence.mjs record --baseline <baseline sha>` to write
  `scripts/hygiene/fixtures/equivalence-expected.json` from the baseline scanner (data-model.md expected file:
  `baseline`, `in_process[]`, `cli[]`). This is the only commit that ever
  writes the file (plan D4); commit it together with T011 and T013 and nothing else.
- [X] T013 [US1] Create `scripts/hygiene/equivalence-fixtures.test.mjs` per plan D4 (first bullet) and D6: builds the
  fixtures in a temporary directory, runs every in-process option set (including the default options
  `scripts/contract/check.mjs` uses) and each CLI mode once (fixture root as `cwd` and `--root`, relative arguments,
  D8 environment), compares with the expected file's `in_process[]` and `cli[]` (data-model.md); asserts the expected file's `baseline.revision` and blob ids equal
  `evidence/baseline.json`, that it holds no absolute home, user or temporary path, drive letter or OS username, that
  every rule id given by T007's rule extraction appears in it (D6 third bullet), and the fixture dates rule (D6). Import it in `scripts/hygiene/index.js`. It passes on the
  unchanged scanner.

### Green (3): the speed-up

- [X] T014 [US1] In `scripts/hygiene/rules.mjs`, apply plan D2: hoist the file-only tests and the allow-list
  selection out of the per-line loop, build `pathFindings`' regexes and the Windows path regex once per module; keep
  exported signatures and the default-options result of `scanText(file, text)`; no `g` flag on a regex used with
  `.test()`. The allow-list entries stay intact, comment and `linePattern` lines included, among them the two lines
  `scripts/hygiene/crate-names.mjs` anchors its old-crate-name exemption on (plan D2). T013 and every existing
  hygiene and contract test pass.
- [X] T015 [US1] In `scripts/hygiene/rules.mjs` (and `scripts/check-hygiene.mjs` only to pass file context down),
  apply plan D3 with `LINE_GUARDS`: raw-line guards and whole-file guards only for regexes that run on the raw line;
  rewritten regexes guarded only on the rewritten text at the point the regex runs; rule order and finding order
  unchanged; no parallelism (D5); `listFiles`, `git()`, `walkDir`, `readText`, `symlinkFindings`, `parseArgs` and
  `print` unchanged (D8); the `rules.mjs` allow-list lines, including the two `crate-names.mjs` anchors on, stay
  intact (plan D2). T001, T013 and every existing hygiene and contract test pass.

### Evidence and gates

- [ ] T016 [US1] Run the full `node scripts/hygiene/equivalence.mjs compare --baseline <baseline sha> --evidence
  specs/028-hygiene-leg-cpu/evidence/equivalence.json` (exit 0, `differences: 0`, every plant once, data-model.md
  `equivalence.json` validation) and the control `--control private-host` (exit 1, recorded as `control`). Redact with
  `tooling/speckit/bin/redact-sandbox-paths.sh --in-place` before committing (D12). Re-run after any later scanner
  change in the phase.
- [ ] T017 [US1] Measure SC-001 per plan D11 (both scanners as `node <scanner> --root <repository root>`, alternating,
  7 runs each, each run exit 0 with a zero count) and D6's cost bound (`node --test` over the four new test files,
  median of at least 5 runs, ≤ 5 CPU-s); write `specs/028-hygiene-leg-cpu/evidence/cpu.json` per data-model.md
  `cpu.json` (machine, every run, medians, `reduction ≥ 0.40`).
- [ ] T018 [US1] Run the gates at the phase head and record the local leg in
  `specs/028-hygiene-leg-cpu/evidence/leg.json` (data-model.md `leg.json` `local[]`, label `phase-1-head`):
  `pnpm hygiene && pnpm test:scripts && pnpm test:terminology`, `pnpm test:contract`,
  `node tooling/speckit/bin/sync-check.mjs`, `node scripts/gate-proof.mjs coverage`,
  `node scripts/gate-proof.mjs leg --gate hygiene --jobs 4` (clean run exit 0, every plant refused with its pattern)
  and `node scripts/gate-proof.mjs leg --gate contract` (default `--jobs 1`, as CI runs it; the contract gate is not
  stage-traced, so gate-proof refuses `--jobs` above 1 for it) (FR-010, plan D4).
- [ ] T019 [US1] Check the diff from the baseline (quickstart.md "Phase 1" step 8): no change to the D8 functions,
  `gates/`, `.github/`, `pnpm-lock.yaml`, the allow list, rule exceptions, finding texts or existing tests (FR-001,
  FR-002, SC-006); `git log --oneline <baseline>..HEAD -- scripts/hygiene/fixtures/equivalence-expected.json` lists
  exactly one commit (plan D4). Record the result in `specs/028-hygiene-leg-cpu/evidence/equivalence.json` as
  `diff_check` (data-model.md "Diff check" and `equivalence.json.diff_check`).

### Phase 2 baseline at the phase 1 head (plan D9 step 1)

- [ ] T020 [US2] With the code of the phase 1 head unchanged, record
  `node scripts/test-inventory.mjs record --out specs/028-hygiene-leg-cpu/evidence/test-inventory-phase-1.txt`
  (data-model.md `test-inventory-phase-1.txt`).
- [ ] T021 [US2] Measure `pnpm test:scripts` wall time and CPU (5 runs) and the pooled hygiene leg's time and total
  CPU (at least 7 runs) at the phase 1 head on the machine of T018, and add them to `evidence/leg.json`
  (data-model.md `leg.json.test_scripts[]` and `leg.json.local[]`, label `phase-1-head`, every run).
- [ ] T022 [US2] Measure each `test:scripts` file's wall time alone (directory suites as a whole and file by file) and
  write `specs/028-hygiene-leg-cpu/evidence/phase-2-before.json` per data-model.md (`files[]`, `slowest`, no
  `target_s`). The orchestrator brings it to the operator for SC-002 before `base.sh 2`.

**Checkpoint**: `units.sh --require-phase 1` passes; the operator has set SC-002 (recorded in `approvals.md`).

---

## Phase 2: Shorter test:scripts critical path, same tests, and the CI measurement (User Stories 2 and 3)

**Goal**: the slowest `test:scripts` file alone meets SC-002, every test keeps its name and suite path (SC-005), and
`test:scripts` and the pooled leg are no worse than at the phase 1 head within 5 % (SC-007); the CI leg is measured
twice at the final head (SC-003, FR-016).

**Independent test**: quickstart.md "Phase 2" steps 3 to 5 and "Mission (CI)" pass; `evidence/leg.json` `sc007` and
`sc003` filled.

- [ ] T023 [US2] Write `specs/028-hygiene-leg-cpu/reviews/phase-2/tdd-exempt.md` with frontmatter `kind: no-behaviour`
  and a reason (tests move between files and share setup; no behaviour changes; T026 proves the inventory is
  unchanged), per plan D7. No red commit in this phase.
- [ ] T024 [US2] Shorten the critical path per plan D9 step 3 and the SC-002 target, working on the slowest entries
  of `evidence/phase-2-before.json` in `tooling/speckit/test/` and `scripts/hygiene/`: first share setup that tests of
  one file repeat, then split a file above the target into files of similar length; a directory suite is shortened by
  shared setup or by moving tests to a file under `tooling/speckit/test/` or a top-level `scripts/*.test.mjs`. Every
  test keeps its name, suite path and assertions; the `plant-hygiene-node-test` anchor stays in
  `scripts/hygiene/hygiene.test.mjs`, and so do the two lines `scripts/hygiene/crate-names.mjs` anchors its
  old-crate-name exemption on (the line holding "only the three folders of the upstream example" and the
  `for (const folder of [` line directly after it), unchanged and adjacent; every test of
  `scripts/hygiene/crate-names.test.mjs`, and any test whose text relies on a path-scoped exemption (`EXCLUDED`,
  `ALLOW_LIST`, `RULE_EXCEPTIONS`), stays in its file (FR-014, plan D9).
- [ ] T025 [US2] Register every new test file exactly once (FR-013): `tooling/speckit/test/` and top-level `scripts/`
  files in `package.json`'s `test:scripts` list, any file inside a directory suite in its `index.js`; no change to
  `test:story-flow`, the hygiene `ciCommand` or concurrency flags. `sync-check.mjs`, `entry-points.test.mjs` and
  `story-test-lists.test.mjs` pass.
- [ ] T026 [US2] Run `node scripts/test-inventory.mjs compare --expected
  specs/028-hygiene-leg-cpu/evidence/test-inventory-phase-1.txt` (exit 0) and the control (one test deleted in a
  temporary copy, exit 1); record the control's output in
  `specs/028-hygiene-leg-cpu/evidence/test-inventory-control.txt` (data-model.md).
- [ ] T027 [US2] Measure each `test:scripts` file's wall time alone again and write
  `specs/028-hygiene-leg-cpu/evidence/phase-2-after.json` (data-model.md, with `target_s` = SC-002); the slowest entry
  is within the target.
- [ ] T028 [US2] Measure SC-007 per plan D11 on the machine of T018 and T021: `pnpm test:scripts` 5 runs and the pooled leg at
  least 7 runs per head, phase 1 head and phase 2 head alternating; add the runs to `evidence/leg.json`
  (`leg.json.test_scripts[]`, `leg.json.local[]`) and fill data-model.md `leg.json.sc007` including its `verdict`.
- [ ] T029 [US2] Run the gates at the phase head: `pnpm hygiene && pnpm test:scripts && pnpm test:terminology`,
  `node tooling/speckit/bin/sync-check.mjs`, `node scripts/gate-proof.mjs coverage` and
  `node scripts/gate-proof.mjs leg --gate hygiene --jobs 4` (every plant, `plant-hygiene-node-test` included, applies
  and is refused); record the leg in `evidence/leg.json` `leg.json.local[]`, label `phase-2-head` (FR-015). Check the
  phase 2 diff from the phase 1 head (FR-001, FR-002, SC-006): only test files, the `test:scripts` list, directory
  `index.js` files and the feature's own records under `specs/028-hygiene-leg-cpu/` (evidence, reviews,
  `approvals.md`, `tdd-exempt.md`) change; no test name, suite path or assertion changes; nothing under `gates/`,
  `.github/`, `scripts/hygiene/rules.mjs`, `scripts/check-hygiene.mjs` or `pnpm-lock.yaml` changes; record it in
  `evidence/leg.json` as `diff_check` (data-model.md "Diff check" and `leg.json.diff_check`).
- [ ] T030 [US3] Record the CI measurement per plan D11 (CI bullet) in `specs/028-hygiene-leg-cpu/evidence/leg.json`
  (data-model.md `leg.json.ci[]` and `leg.json.sc003`, including `sc003.floor_s` and `sc003.floor_inputs`). The final
  head is the last commit of phase 2 that changes anything but `evidence/leg.json`; two completed runs, each with
  conclusion `success`, of
  `Gate: proof (hygiene)` run on it (the run its push triggers and a re-run of that job), relayed by the orchestrator
  with run id, attempt, job id, head sha, conclusion, leg time, clean-run time and run-duration sum. Measure the local
  leg's total CPU at that head with `--jobs 4` (`leg.json.local[]`, label `final-head`) for the floor. If either CI run
  is above 300 s, record the improvement against the baseline CI runs at `main` 31f51699 (397.1 s and 311.2 s,
  `baseline.json` `main_ci`; the PR #178 figures 341.6 s and 327.5 s stay a reference) and the floor (FR-016,
  SC-003). The recording
  commit changes only `evidence/leg.json`, so the measured code is the final code.

**Checkpoint**: `units.sh --require-all` passes.

---

## Dependencies & execution order

- Start condition before everything: PR #178 on `main`, `main` merged into the branch, `base.sh 1`.
- Phase 1: T001 to T004 in parallel, then T005 (red commit). Green (1): T006, T007 and T009 in parallel; T008 after
  T006 and T007 (it uses the rule extraction and the fixture builder); T010 after T008 and T009. Green (2): T011, then
  T012 and T013 together. Green (3): T014, then T015. Evidence: T016 to T019 after T015, T016 again after any later
  scanner change. T020 to T022 last, on the code of the phase head.
- Between phases: phase 1 review approved or accepted, operator sets SC-002, `base.sh 2`.
- Phase 2: T023 first; T024 then T025; T026 to T029 after T025; T030 last (needs the orchestrator's CI relay).

## Parallel example

```text
Red:      T001 line-guards.test.mjs || T002 equivalence.test.mjs || T003 test-inventory.test.mjs || T004 story-test-lists.test.mjs
Green 1:  T006 LINE_GUARDS (rules.mjs) || T007 equivalence-fixtures.mjs || T009 test-inventory.mjs
Evidence: T016 compare || T017 CPU (separate machine time) || T018 gates
```

## Implementation strategy

Phase 1 is the larger CPU share and has the strict oracle; it ships the proof tools first (red, then green 1 and 2),
records the expected output from the unchanged scanner, and only then changes the scanner (green 3), so every scanner
change is judged against the baseline. Phase 2 is measured on top of phase 1, after the operator sets its target, and
changes only test grouping and shared setup. The mission ends with the CI measurement against the 300 s goal.
