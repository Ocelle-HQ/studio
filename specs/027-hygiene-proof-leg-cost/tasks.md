---
description: "Tasks for cutting the cost of the hygiene proof leg without weakening the proof"
---

# Tasks: Cut the cost of the hygiene proof leg without weakening the proof

**Input**: `specs/027-hygiene-proof-leg-cost/`:
- plan.md (D1 to D11, Phases)
- spec.md (US1 to US3, FR-001 to FR-013, SC-001 to SC-004)
- research.md (R1 to R8)
- data-model.md
- contracts/leg-cli.md
- quickstart.md
- research/measure-dee076e.md

**Tests**: required (constitution VIII, plan D9). Each phase starts with one tests-only red commit, recorded with
`red.sh N phase`. Every behaviour a green task adds has a red test in the same phase's red commit. The tests are
JavaScript (`node --test`), so no phase is `rust-inline`.

**Two phases** (plan Phases). Phase 1 gives the evidence and the guards and still runs one plant after another. Phase
2 adds the pool. Story labels show which user story each task serves.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an open task)
- **[Story]**: US1 to US3 from spec.md
- **Needs**: the prerequisite task IDs (or `none`).
- **Paths**: the repository paths the task adds (A), modifies (M), deletes (D) or renames (R).

---

## Before phase 1 (orchestrator, not a phase task)

- The orchestrator records the FR-011 Before figure (plan D11): the push-to-main CI run at the base, with its run id,
  job id and `hygiene proven` ms. Fallback: the 336 385 ms in `docs/ci.md` (run 52222116959). Phase 2's T020 writes
  it into `docs/ci.md`.

---

## Phase 1: per-run evidence, identity matching, traced runner for hygiene, coverage rule (US1, US3)

**Goal**: every leg records one run record per run (data-model.md Run record) in its fragment and its log. Hygiene's
clean and planted runs use the traced bash runner (plan D3), so each planted run names its refusing stage. Runs are
matched to plants by identity in the leg and in `assemble` (plan D7). Coverage refuses a default shell override (plan
D10). The leg still runs one plant after another.

**Independent test**: `node --test scripts/gate-proof` passes at the phase head. So do `pnpm test:scripts` and
`node scripts/check-hygiene.mjs`. `node scripts/gate-proof.mjs leg --gate hygiene --out proof-output/frag1` (quickstart
step 2 without `--jobs`, which phase 2 adds) prints 28 run lines and the summary line. Its refusing stages match
`research/measure-dee076e.jsonl`.

### Red: tests first (one tests-only commit, then `red.sh 1 phase`)

The red commit holds tests only. A fixture gate that must use the traced runner is a fixture repository whose gate id
is `hygiene` (the id `STAGE_TRACED_GATES` will hold), so no test seam is needed. If a test still needs a seam from
`lib.mjs`, it reads it through the module namespace (`import * as lib`) and asserts that it exists, so the red run
fails by assertion and not by a missing import; T007 adds the seam.

- [X] T001 [P] [US1] In `scripts/gate-proof/gate-proof.test.mjs`, add the per-run breakdown tests (plan D9 phase 1,
  first bullet). A fixture gate with a clean command and three plants (refused at different stages) produces:
  - a fragment `runs` with exactly one `"clean"` entry and one entry per plant index, each carrying exactly the
    fields of its shape (clean or planted) in data-model.md Run record: the clean entry `Run record.id`, `.exit`,
    `.ms`, `.startMs`, `.worker`, `.refusingStage`; a planted entry those plus `.expectFailPattern` and `.matched`;
  - `runs` in data-model.md order: the `"clean"` entry first, then the plant entries in ascending `id` (ARCH-004);
  - `jobs: 1`;
  - one stdout line per run and the summary line, in the formats of contracts/leg-cli.md.

  A second fixture leg with one plant whose pattern does not match (the leg fails) prints the lines of the runs that
  completed before the problem lines on stderr (spec US1 AS3, contracts/leg-cli.md "On a failing leg").
  Needs: none. Paths: M `scripts/gate-proof/gate-proof.test.mjs`.
- [X] T002 [P] [US1] In the same file, add the refusing-stage, trace-robustness and trace-cleanup tests (plan D9
  phase 1, second, third and fourth bullets). They run on a traced fixture gate:
  - the last-started stage is recorded;
  - a failing `prepare` gives `"prepare"`;
  - a planted run whose trace shows no stage fails the leg, naming the plant;
  - a clean run that exits 0 with a stage missing from its trace fails with "clean run trace shows <k> of <n> stages";
  - a hostile `PS4`, `BASH_XTRACEFD` and `BASH_ENV` in the parent environment change nothing;
  - a stage running `bash -c 'set -x; echo child'` leaves the child's trace on its own stderr and adds no marker line;
  - the test passes whether it runs as root or not (no uid skip);
  - cleanup (FR-008, plan D3 and D5): the test runs the leg with `TMPDIR` set to a directory it owns. After a leg that
    ends proven and after a leg that fails, that directory holds no `gp-trace-` entry. With the leg spawned as a child
    process (`node scripts/gate-proof.mjs leg --gate hygiene`, fixture repository as cwd) and a planted command that
    writes a marker file and then runs `sleep 600`, sending SIGINT (and, in a second case, SIGTERM) once the marker
    exists leaves no process of the run's process group and no `gp-trace-` entry. No wall-clock assertion: the
    signal is ordered by the marker file.

  Needs: none. Paths: M `scripts/gate-proof/gate-proof.test.mjs`.
- [X] T003 [P] [US1] In the same file, add the untraced-gate tests (plan D9 phase 1, fifth bullet). An untraced
  fixture gate runs through `sh -c` and records `refusingStage: null`, and `prepare` and generators keep `sh` without
  xtrace. Add the in-place path test (eighth bullet): with no `--jobs` option (phase 1 has none; the default is 1),
  same plants, `plant.json` order, in place in the checkout, same exits and matches as the pre-change leg. Add the
  command-bytes test (seventh bullet): the command the runner receives equals `ciCommand` byte for byte, for traced
  and untraced gates.
  Needs: none. Paths: M `scripts/gate-proof/gate-proof.test.mjs`.
- [X] T004 [P] [US3] In the same file, add the identity and `PROOF.md` tests for the leg and for `assemble` (plan D9
  phase 1, sixth bullet; plan D7; data-model.md Proof fragment):
  - a run missing, a run duplicated, a run with an unknown id, a run with the wrong `expectFailPattern`, a planted run
    with `exit` 0 and a planted run with `matched: false` each fail in `runLeg`'s validation and in `assemble`, with
    the exact problem text of contracts/leg-cli.md "Exit status" (run checks);
  - `assemble` refuses a fragment without `runs` or without `jobs`, refuses an unknown run key, and refuses a traced
    gate's planted run with `refusingStage: null`;
  - `assemble` accepts a valid fragment;
  - `renderProofMd` shows, for each gate, its slowest run (id and `ms`); for a gate with `jobs` > 1 that figure is
    labelled as contended wall time, and for `jobs: 1` it is not (plan D7);
  - migration of the existing assemble and `invariantOk` tests (ARCH-001): change the shared helpers
    `fragmentFor` and `writeFragments` so that every fragment they build carries `jobs: 1` and a valid `runs` per
    data-model.md: one `"clean"` run (`exit` 0, `refusingStage: null`) and one planted run per plant of
    `loadPlants(ROOT, g)`, in ascending `id`, with that plant's `expectFailPattern`, `exit` 1, `matched: true`, and
    `refusingStage` an integer stage for `hygiene` and `null` for every other gate. The existing tests keep their
    assertions; only the fragments they build change. Their mutations (`mutate`, `extra`) still apply on top.

  Needs: none. Paths: M `scripts/gate-proof/gate-proof.test.mjs`.
- [X] T005 [P] [US3] In the same file, add the coverage tests (plan D10). `coverageProblems` on a parsed copy of the
  real `ci.yml`:
  - refuses `defaults.run.shell` and `defaults.run.working-directory` at workflow level;
  - refuses the same on a gate job;
  - refuses `container:` on a gate job;
  - accepts the unmodified `ci.yml`.

  Needs: none. Paths: M `scripts/gate-proof/gate-proof.test.mjs`.
- [X] T006 Commit T001 to T005 alone (tests only, `test(gate-proof): …` subject, signed off) and run
  `.specify/extensions/story/scripts/red.sh 1 phase`. Expected: `red: true`, with assertion failures only, on the
  new tests and on the existing tests that expect `assemble` to accept the migrated fragments (T004 migration
  bullet): at this head the record schema's gate item has `additionalProperties: false` and refuses `runs` and
  `jobs`, so `assemble` returns `ok: false` and those tests fail by assertion, for example "assemble merges
  fragments into a schema-valid, hygiene-clean record", the accepted half of "a quoted token value in a fragment
  excerpt never reaches the record" and the `real` case of "a registered gate id without a real proof entry still
  fails". T010 turns them green. Every other existing test still passes.
  Needs: T001, T002, T003, T004, T005. Paths: none (commit and red record only).

### Green: implementation

- [X] T007 [US1] In `scripts/gate-proof/lib.mjs`, add the traced runner per plan D3:
  - `STAGE_TRACED_GATES = new Set(['hygiene'])`;
  - the per-leg `BASH_ENV` file (mode 0600, under `mkdtempSync(join(tmpdir(), 'gp-trace-'))`, contents as in D3),
    with inherited `PS4`, `BASH_XTRACEFD` and `BASH_ENV` stripped;
  - `bash -c` spawned `detached`, with fd 3 a pipe read apart from stdout and stderr;
  - the in-order stage matcher over marker lines.

  Keep `run()` (`sh -c`) unchanged for untraced gates, `prepare`, generators and the offline install. Register the
  trace file and the process groups for the SIGINT/SIGTERM path (`cleanupWorktrees`/`killChildren`), and remove the
  trace file on every exit path (red tests: T002 cleanup bullet).
  Needs: T006. Paths: M `scripts/gate-proof/lib.mjs`.
- [X] T008 [US1] [US3] In `scripts/gate-proof/lib.mjs` `runLeg`, build `runs` and `jobs` per data-model.md Proof
  fragment (`Proof fragment.runs`, `Proof fragment.jobs`), each run with the fields of its shape: data-model.md
  `Run record.id`, `.exit`, `.ms`, `.startMs`, `.worker`, `.refusingStage` on both shapes, and `Run record.expectFailPattern`
  and `Run record.matched` on planted runs only. Sort `runs` before the fragment is written: the `"clean"` entry
  first, then the plant entries in ascending `id` (data-model.md `Proof fragment.runs`). Validate identity per
  data-model.md Proof fragment (plan D7), with the problem texts of contracts/leg-cli.md. Fail the leg on the D3
  trace rules. Keep every existing fragment field and its meaning.
  Needs: T007. Paths: M `scripts/gate-proof/lib.mjs`.
- [X] T009 [US1] In `scripts/gate-proof.mjs`, print one line per run when it ends and the summary line, per
  contracts/leg-cli.md; on a failing leg, print the completed runs' lines before the problems. Do not add `--jobs` or
  `--deadline-ms` yet (phase 2, T019): the fragment's `jobs` is always 1 in phase 1. Update the header comment
  (FR-012).
  Needs: T008. Paths: M `scripts/gate-proof.mjs`.
- [X] T010 [US3] In `kitty-specs/storybook-scaffold-01M3SYDA/contracts/gate-proof-record.schema.json`, make `runs`
  and `jobs` required on every gate item, with the two run shapes of plan D7 (`oneOf`, each
  `additionalProperties: false`): the clean shape with data-model.md `Run record.id`, `.exit`, `.ms`, `.startMs`,
  `.worker`, `.refusingStage`; the planted shape with those and `Run record.expectFailPattern` and
  `Run record.matched`, each field typed and bounded as data-model.md Run record states. In
  `scripts/gate-proof/lib.mjs`, extend `invariantOk` (or a sibling called by `assemble`) with the D7 run checks against
  `loadPlants`, with the problem texts of contracts/leg-cli.md. Show the slowest run per gate in `renderProofMd`,
  labelled as contended wall time when `jobs` > 1 (plan D7; red tests: T004, including the migrated assemble tests
  that T006 left red).
  Needs: T009. Paths: M `kitty-specs/storybook-scaffold-01M3SYDA/contracts/gate-proof-record.schema.json`,
  M `scripts/gate-proof/lib.mjs`.
- [X] T011 [US3] In `scripts/gate-proof/lib.mjs` `coverageProblems`, add the D10 rule: refuse workflow-level
  `defaults.run.shell` or `defaults.run.working-directory`, the same on a gate job, and `container:` on a gate job.
  Keep the messages in the style of the existing coverage problems.
  Needs: T010. Paths: M `scripts/gate-proof/lib.mjs`.
- [X] T012 Run `node --test scripts/gate-proof`, `pnpm test:scripts` (with `pnpm_config_verify_deps_before_run=false`
  and only the locked fetch), `node scripts/check-hygiene.mjs`, `node tooling/speckit/bin/sync-check.mjs` and
  `node scripts/gate-proof.mjs leg --gate hygiene --out proof-output/frag1` (quickstart step 2 without `--jobs`).
  Confirm plan D8 still holds, so FR-005 stays vacuous: with `BASE=$(git merge-base origin/main HEAD)`,
  `git diff --quiet "$BASE" HEAD -- scripts/check-hygiene.mjs` succeeds, and the `test:scripts` entry of
  `package.json` is the same at `$BASE` and at `HEAD`. If either differs, stop and report (FR-005's equivalence tests
  would then apply). Record the per-run figures of the leg run in research.md § R2 as "serial breakdown on the new
  harness (local)" (plan D11), with the commit.
  Needs: T007, T008, T009, T010, T011. Paths: M `specs/027-hygiene-proof-leg-cost/research.md`.

**Checkpoint**: phase 1 gives the per-run breakdown and the identity guards. The pushed phase head runs the hygiene
leg in CI one plant after another (D11 "Phase 1 head").

---

## Phase 2: worktree pool, deadline, CI wiring and docs (US2, US3)

**Goal**: with `--jobs N`, hygiene's planted runs run in a pool of N pristine worktrees, with the clean run in the
checkout on worker 0 (plan D1, D2, D4). A hygiene-only deadline kills every live process group (plan D5). `ci.yml`
passes `jobs` and `deadline_ms` (plan D6). The docs describe it, and the local FR-011 figures are recorded (plan
D11); the CI figures follow at landing (L1, L2).

**Independent test**: `node --test scripts/gate-proof` passes at the phase head. So do `pnpm test:scripts` and
`node scripts/check-hygiene.mjs`. Quickstart steps 3 to 5 pass: same 28 runs, exits, matches and refusing stages as
step 2, lower `durationMs`, a clean `git status` and only the checkout in `git worktree list` afterwards. The deadline
fails as described and leaves no process.

### Measurement first

- [X] T013 [US2] Measure the full pool mix locally before writing phase 2 code (plan Phases, phase 2; research.md
  R2). At the phase 1 head, with only the locked fetch, run the clean run, the node-test plant and the 25 scans
  together with N = 3, 4 and 5. Use a throwaway script under `proof-output/` or the scratchpad; do not commit it. If
  phase 1's harness cannot yet run a pool, drive the commands directly. Record the leg wall time, CPU time and load
  for each N in research.md § R2, then fix N for hygiene. N = 4 (plan D6) stays unless the measurement shows
  another N with a lower leg wall time; record the reason either way. If the fixed N is not 4, update in the same
  commit plan.md (Summary phase 2 bullet and D6), contracts/leg-cli.md § CI and quickstart.md step 3 to that N, so
  that T019's wiring and the contract agree (ARCH-003). This task changes no code.
  Needs: T012. Paths: M `specs/027-hygiene-proof-leg-cost/research.md`; if N is not 4, also
  M `specs/027-hygiene-proof-leg-cost/plan.md`, M `specs/027-hygiene-proof-leg-cost/contracts/leg-cli.md`,
  M `specs/027-hygiene-proof-leg-cost/quickstart.md`.

### Red: tests first (one tests-only commit, then `red.sh 2 phase`)

- [X] T014 [P] [US2] In `scripts/gate-proof/gate-proof.test.mjs`, add the pool tests (plan D9 phase 2, first to
  fourth bullets):
  - all plants run exactly once, each in isolation, with results keyed by identity;
  - the fragment's `runs` is in data-model.md order (`"clean"` first, then ascending `id`) even though the pooled
    runs finish out of order (ARCH-004);
  - the queue follows `plant.json` order;
  - at most N commands run at once, the clean run counted (use marker files, not timing);
  - worker 0 runs the clean run first;
  - the D2 precondition refuses a dirty checkout with the contracts/leg-cli.md message;
  - D4 restore-and-prove-clean fails, naming the plant, when a worktree is left dirty;
  - pool bases come from `mkdtempSync` under `proof-output/worktrees/` and are removed on success, failure and
    signals;
  - the filesystem-walk fixture (a clean command that walks from the root while a pool worktree holds its plant,
    ordered by a marker file) fails with the token-in-clean-output problem;
  - fixed costs once per leg (SC-004): with `--jobs N` on a fixture of k plants, `git worktree add` runs exactly N
    times (count it with a logging `git` wrapper first on the leg's `PATH`), and exactly one `gp-trace-` entry is
    created under the test-owned `TMPDIR` (each fixture command appends a listing of `$TMPDIR` to a marker file
    outside the tree; the distinct `gp-trace-` names across all runs number 1);
  - one plant, one run (SC-004): the same fixture with k + 1 plants gives exactly one more `runs` entry and one more
    run line, and the same N worktree additions and one trace entry;
  - sanitised paths (plan Constitution Check VII): a pooled leg's fragment `excerpt`, its log lines and its stderr
    problems (use a failing plant) contain neither the pool base path nor the test-owned `TMPDIR` path, only
    `<repo>`-relative paths.

  Needs: T013. Paths: M `scripts/gate-proof/gate-proof.test.mjs`.
- [X] T015 [P] [US2] In the same file, add the deadline, option and signal tests (plan D9 phase 2, fifth to seventh
  bullets, and the D9 rules):
  - a plant running `sleep 600` under `--deadline-ms` fails the leg with "deadline reached; unfinished: …" naming it,
    and leaves no process of its group;
  - with `--jobs` > 1 and a clean command that also runs `sleep 600`, the deadline message names the unfinished clean
    run as `clean` (contracts/leg-cli.md);
  - a leg without `--deadline-ms` arms none;
  - `--deadline-ms` and `--jobs` > 1 are refused for an untraced gate;
  - `--jobs 0`, `--jobs 33`, `--jobs 2.5`, `--jobs x`, `--deadline-ms 0`, `--deadline-ms -1` and `--deadline-ms x`
    are each refused with exit 1 and the contracts/leg-cli.md message, and `--jobs 1`, `--jobs 32` and
    `--deadline-ms 1` are accepted (data-model.md `Leg options.--jobs`, `Leg options.--deadline-ms`);
  - SIGINT and SIGTERM stop every group of a pooled leg and remove the worktrees and the trace file.

  No wall-clock assertions.
  Needs: T013. Paths: M `scripts/gate-proof/gate-proof.test.mjs`.
- [X] T016 [P] [US2] In the same file, add the `ci.yml` wiring test (plan D9 phase 2, last bullet):
  - every `proof-leg` `include` entry has `jobs`;
  - hygiene's `deadline_ms` is at most `timeout` × 60 000 − 120 000;
  - every other entry's `deadline_ms` is empty;
  - the leg step passes `--jobs` and passes `--deadline-ms` only when set.

  The existing layout test in `scripts/hygiene/supply-chain-gate.test.mjs` (the supply-chain `include` entry's
  `gate`, `timeout`, `pnpm`, `fetch`, `install` on consecutive lines) stays as it is; T019 keeps it passing.
  Needs: T013. Paths: M `scripts/gate-proof/gate-proof.test.mjs`.
- [X] T017 Commit T014 to T016 alone (tests only, signed off) and run `.specify/extensions/story/scripts/red.sh 2
  phase`. Expected: `red: true`, with assertion failures only, on the new tests.
  Needs: T014, T015, T016. Paths: none (commit and red record only).

### Green: implementation

- [X] T018 [US2] In `scripts/gate-proof/lib.mjs`, implement the pool (plan D1, D2, D4) and the deadline (plan D5) per
  data-model.md Leg options (`Leg options.--jobs`, `Leg options.--deadline-ms`) and Pool worktree:
  - N worktrees created once;
  - worker 0 runs the clean run in the checkout, then plants in `w0`;
  - one queue in `plant.json` order;
  - apply, run, `restorePlant`, then prove the worktree clean;
  - data-model.md `Run record.startMs` and `Run record.worker` on each run;
  - `runs` sorted (`"clean"` first, then ascending `id`) before the fragment is written, as in T008;
  - group kill on the deadline and on signals; the deadline message names an unfinished clean run `clean`;
  - cleanup on every exit path.

  `--jobs 1` keeps the phase 1 in-place path. Move the pool to `scripts/gate-proof/pool.mjs` (Node built-ins only)
  if `lib.mjs` would otherwise grow past comfortable review size.
  Needs: T017. Paths: M `scripts/gate-proof/lib.mjs`; A `scripts/gate-proof/pool.mjs` only if the pool moves there.
- [X] T019 [US2] In `scripts/gate-proof.mjs`, accept `--jobs N` (integer from 1 to 32) and `--deadline-ms M`
  (integer > 0), refusing other values with the contracts/leg-cli.md messages, and refuse both (`--jobs` > 1) for
  untraced gates. The summary line stays exactly as contracts/leg-cli.md gives it (`jobs <N>` shows contention). In
  `.github/workflows/ci.yml`, add `jobs` (hygiene: the N fixed in T013, every other gate 1) and `deadline_ms`
  (hygiene `480000`, every other gate `''`) to each `proof-leg` `include` entry, as the two lines after `install`, so
  that the consecutive-line match of `gate`, `timeout`, `pnpm`, `fetch`, `install` in
  `scripts/hygiene/supply-chain-gate.test.mjs` still holds (ARCH-005). Change the leg step per plan D6, with
  no timeout, job or matrix entry change. Update the `gate-proof.mjs` and `ci.yml` header comments (FR-012).
  Needs: T018. Paths: M `scripts/gate-proof.mjs`, M `.github/workflows/ci.yml`.
- [X] T020 [US2] In `docs/ci.md`, describe the proof leg's new behaviour (pool, traced runner, per-run lines,
  deadline, the D10 coverage rule) and add the FR-011 Before figure from the orchestrator (plan D11). Leave
  placeholders, marked "to be filled at landing (tasks.md L1, L2)", for the #150 outcome (L1) and the final-head
  after figures (L2). Update the local commands block, including `--jobs` and "commit first", and state that
  `local --ref <rev>` checks runs and coverage against the checkout's `plant.json` and `ci.yml`, so `<rev>` must
  have the same `gates/plants/*/plant.json` as the checkout (ARCH-006).
  Needs: T019. Paths: M `docs/ci.md`.
- [X] T021 Run `node --test scripts/gate-proof`, `pnpm test:scripts`, `node scripts/check-hygiene.mjs`,
  `node tooling/speckit/bin/sync-check.mjs`, `node scripts/gate-proof.mjs coverage` and quickstart steps 3 to 5.
  Repeat T012's D8 check (`scripts/check-hygiene.mjs` and the `test:scripts` entry of `package.json` unchanged from
  the merge-base). Record the pooled local figures in research.md § R2.
  Needs: T018, T019, T020. Paths: M `specs/027-hygiene-proof-leg-cost/research.md`.
- [X] T022 [US2] Headroom measurement (plan D11, D8 trigger). Make a throwaway local merge of the phase head with
  `origin/claude/tooling-story-test-suites`, record that branch's head SHA, run quickstart step 3 there and record
  the leg duration and breakdown in research.md § R2 (the feature summary quotes it at landing, L1). Do not commit
  the merge or push it. If the leg takes more than 250 s, write the D8 trigger fork into research.md and report it.
  Needs: T021. Paths: M `specs/027-hygiene-proof-leg-cost/research.md`.

**Checkpoint**: phase 2 gives the pool, the deadline, the CI wiring, the docs and the local FR-011 figures. The CI
figures are the landing steps below.

---

## At landing (orchestrator, not a phase task)

These steps close plan Phases item 2's FR-011 measurements (plan D11) that need CI runs. They run under
`/ocelle-land`, after the phase 2 head is pushed, and the feature does not merge until L2 passes. L1 settles the
final head first, so that L2's acceptance runs are taken at the head that merges (ARCH-002).

- [ ] L1 #150 and the final head (FR-011 After #150, plan D8 trigger). Check whether #150 is on main.
  - If it is: merge main into the branch (signed-off merge commit) and push. That merge is the final head, and
    L2's two runs are taken there; they are also FR-011's after-#150 CI figure. Write in `docs/ci.md` (replacing
    T020's L1 placeholder) that the final-head figures of L2 include #150.
  - If it is not: file the non-blocking follow-up named in approvals.md (SPEC-2-01) and note it in `docs/ci.md` in
    place of T020's L1 placeholder. The pushed phase 2 head (merged with main's head if main moved) is the final head.

  If main moves again before the merge, repeat L1 and then L2 at the new head.
  Needs: T022. Paths: M `docs/ci.md`.
- [ ] L2 Final-head CI figures (SC-001, SC-002, FR-011 After). Take two CI runs of the hygiene proof leg at the final
  head that L1 settled, on main's head. For each, record the run id, job id, the leg's `durationMs` and the per-run
  breakdown (the run lines of the log) in `docs/ci.md`, replacing T020's L2 placeholders, and in research.md § R2.
  - SC-001: each leg is proven and at most 480 000 ms, and below the serial post-#150 baseline (about 592 s,
    cancelled). If either is not, stop and report; do not merge. Over 300 000 ms with #150 in the final head raises
    the D8 fork; it fired, and the operator amended SC-001 (plan D8; the 300 s goal is #179/#180).
  - SC-002 covers every plant in `plant.json` at the final head (operator ARCH-001 overrule,
    `reviews/phase-2/architecture-1-decision.md`). For each run, compare the CI log's run lines in two parts:
    - The 27 plants of `research/measure-dee076e.jsonl` (matched by `expectFailPattern`): each is refused with its
      pattern matched, at the refusing stage recorded there (index 1 for 25 plants, 2 for `plant-hygiene-node-test`,
      0 for the sync plant). Any difference fails SC-002.
    - Each plant added to `plant.json` since dee076e (at 29 plants: ids 27 `[licence-field]` and 28
      `[email-address]`, from #74): it is refused with its own `expectFailPattern` matched. Record its id, pattern
      and refusing stage in `docs/ci.md` and research.md § R2. A plant that is not refused, or whose pattern does not
      match, fails SC-002.
    - If SC-002 fails in either run, stop and report; do not merge.
  - The feature summary quotes these figures, T022's headroom figure (and its D8 fork, if raised) and L1's outcome.

  Needs: L1. Paths: M `docs/ci.md`, M `specs/027-hygiene-proof-leg-cost/research.md`.

---

## Dependencies

- Phase 1 before phase 2 (`base.sh` refuses otherwise). Phase 2's pool builds on phase 1's runs and identity checks.
- Within a phase: the red tasks [P] are independent edits of one test file in separate `describe` blocks. Then the
  red commit, then the green tasks in order: T007 → T008 → T009 → T010 → T011 → T012, and T013 → (red) → T018 →
  T019 → T020 → T021 → T022.
- Landing: L1 (settle the final head: merge main if #150 is on it, otherwise file the follow-up) after T022 and the
  pushed phase 2 head; L2 (the two acceptance runs) after L1, at the head L1 settled.

## Implementation strategy

Phase 1 is the MVP for evidence (US1 and part of US3): CI gets the per-run breakdown and the identity guards before
any change to the schedule. Phase 2 delivers US2 (the time cut) on top of it.
