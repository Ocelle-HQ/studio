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
`red.sh N phase`.

**Two phases** (plan Phases). Phase 1 gives the evidence and the guards and still runs one plant after another. Phase
2 adds the pool. Story labels show which user story each task serves.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an open task)
- **[Story]**: US1 to US3 from spec.md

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
step 2) prints 28 run lines and the summary line. Its refusing stages match `research/measure-dee076e.jsonl`.

### Red: tests first (one tests-only commit, then `red.sh 1 phase`)

- [ ] T001 [P] [US1] In `scripts/gate-proof/gate-proof.test.mjs`, add the per-run breakdown tests (plan D9 phase 1,
  first bullet). A fixture gate with a clean command and three plants (refused at different stages) produces:
  - a fragment `runs` with exactly one `"clean"` entry and one entry per plant index, each carrying the fields of
    data-model.md Run record (`Run record.id`, `.exit`, `.ms`, `.startMs`, `.worker`, `.refusingStage`, `.matched`,
    `.expectFailPattern`);
  - `jobs: 1`;
  - one stdout line per run and the summary line, in the formats of contracts/leg-cli.md.
- [ ] T002 [P] [US1] In the same file, add the refusing-stage and trace-robustness tests (plan D9 phase 1, second and
  third bullets). They run on a fixture gate that the test registers as traced (export a test seam only if `lib.mjs`
  needs one, and say so in the test):
  - the last-started stage is recorded;
  - a failing `prepare` gives `"prepare"`;
  - a planted run whose trace shows no stage fails the leg, naming the plant;
  - a clean run that exits 0 with a stage missing from its trace fails with "clean run trace shows <k> of <n> stages";
  - a hostile `PS4`, `BASH_XTRACEFD` and `BASH_ENV` in the parent environment change nothing;
  - a stage running `bash -c 'set -x; echo child'` leaves the child's trace on its own stderr and adds no marker line;
  - the test passes whether it runs as root or not (no uid skip).
- [ ] T003 [P] [US1] In the same file, add the untraced-gate tests (plan D9 phase 1, fourth bullet). An untraced
  fixture gate runs through `sh -c` and records `refusingStage: null`, and `prepare` and generators keep `sh` without
  xtrace. Add the `--jobs 1` path test (seventh bullet): same plants, `plant.json` order, in place in the checkout,
  same exits and matches as the pre-change leg. Add the command-bytes test (sixth bullet): the command the runner
  receives equals `ciCommand` byte for byte, for traced and untraced gates.
- [ ] T004 [P] [US3] In the same file, add the identity tests for the leg and for `assemble` (plan D9 phase 1, fifth
  bullet; plan D7; data-model.md Proof fragment):
  - a run missing, a run duplicated, a run with an unknown id and a run with the wrong `expectFailPattern` each fail,
    naming the plant or run, in `runLeg`'s validation and in `assemble`;
  - `assemble` refuses a fragment without `runs` or without `jobs`, refuses an unknown run key, and refuses a traced
    gate's planted run with `refusingStage: null`;
  - `assemble` accepts a valid fragment.
- [ ] T005 [P] [US3] In the same file, add the coverage tests (plan D10). `coverageProblems` on a parsed copy of the
  real `ci.yml`:
  - refuses `defaults.run.shell` and `defaults.run.working-directory` at workflow level;
  - refuses the same on a gate job;
  - refuses `container:` on a gate job;
  - accepts the unmodified `ci.yml`.
- [ ] T006 Commit T001 to T005 alone (tests only, `test(gate-proof): …` subject, signed off) and run
  `.specify/extensions/story/scripts/red.sh 1 phase`. Expected: `red: true`, with assertion failures only, on the
  new tests. Every existing test still passes.

### Green: implementation

- [ ] T007 [US1] In `scripts/gate-proof/lib.mjs`, add the traced runner per plan D3:
  - `STAGE_TRACED_GATES = new Set(['hygiene'])`;
  - the per-leg `BASH_ENV` file (mode 0600, under `mkdtempSync(join(tmpdir(), 'gp-trace-'))`, contents as in D3),
    with inherited `PS4`, `BASH_XTRACEFD` and `BASH_ENV` stripped;
  - `bash -c` spawned `detached`, with fd 3 a pipe read apart from stdout and stderr;
  - the in-order stage matcher over marker lines.

  Keep `run()` (`sh -c`) unchanged for untraced gates, `prepare`, generators and the offline install. Register the
  trace file and the process groups for the SIGINT/SIGTERM path (`cleanupWorktrees`/`killChildren`), and remove the
  trace file on every exit path.
- [ ] T008 [US1] [US3] In `scripts/gate-proof/lib.mjs` `runLeg`, build `runs` and `jobs` per data-model.md Run record
  and Proof fragment, and validate identity per data-model.md Proof fragment (plan D7). Fail the leg on the D3 trace
  rules. Keep every existing fragment field and its meaning.
- [ ] T009 [US1] In `scripts/gate-proof.mjs`, print one line per run when it ends and the summary line, per
  contracts/leg-cli.md. Do not add `--jobs` or `--deadline-ms` yet (phase 2, T019): the fragment's `jobs` is always 1
  in phase 1. Update the header comment (FR-012).
- [ ] T010 [US3] In `kitty-specs/storybook-scaffold-01M3SYDA/contracts/gate-proof-record.schema.json`, make `runs`
  and `jobs` required on every gate item, with the two run shapes of plan D7 (`oneOf`, each
  `additionalProperties: false`). In `scripts/gate-proof/lib.mjs`, extend `invariantOk` (or a sibling called by
  `assemble`) with the D7 run checks against `loadPlants`. Show the slowest run per gate in `renderProofMd`.
- [ ] T011 [US3] In `scripts/gate-proof/lib.mjs` `coverageProblems`, add the D10 rule: refuse workflow-level
  `defaults.run.shell` or `defaults.run.working-directory`, the same on a gate job, and `container:` on a gate job.
  Keep the messages in the style of the existing coverage problems.
- [ ] T012 Run `node --test scripts/gate-proof`, `pnpm test:scripts` (with `pnpm_config_verify_deps_before_run=false`
  and only the locked fetch), `node scripts/check-hygiene.mjs`, `node tooling/speckit/bin/sync-check.mjs` and
  quickstart step 2. Record the per-run figures of step 2 in research.md § R2 as "serial breakdown on the new harness
  (local)" (plan D11), with the commit.

**Checkpoint**: phase 1 gives the per-run breakdown and the identity guards. The pushed phase head runs the hygiene
leg in CI one plant after another (D11 "Phase 1 head").

---

## Phase 2: worktree pool, deadline, CI wiring and docs (US2, US3)

**Goal**: with `--jobs N`, hygiene's planted runs run in a pool of N pristine worktrees, with the clean run in the
checkout on worker 0 (plan D1, D2, D4). A hygiene-only deadline kills every live process group (plan D5). `ci.yml`
passes `jobs` and `deadline_ms` (plan D6). The docs describe it, and the FR-011 figures are recorded (plan D11).

**Independent test**: `node --test scripts/gate-proof` passes at the phase head. So do `pnpm test:scripts` and
`node scripts/check-hygiene.mjs`. Quickstart steps 3 to 5 pass: same 28 runs, exits, matches and refusing stages as
step 2, lower `durationMs`, a clean `git status` and only the checkout in `git worktree list` afterwards. The deadline
fails as described and leaves no process.

### Measurement first

- [ ] T013 [US2] Measure the full pool mix locally before writing phase 2 code (plan Phases, phase 2; research.md
  R2). At the phase 1 head, with only the locked fetch, run the clean run, the node-test plant and the 25 scans
  together with N = 3, 4 and 5. Use a throwaway script under `proof-output/` or the scratchpad; do not commit it. If
  phase 1's harness cannot yet run a pool, drive the commands directly. Record the leg wall time, CPU time and load
  for each N in research.md § R2, then fix N for hygiene. This task changes no code.

### Red: tests first (one tests-only commit, then `red.sh 2 phase`)

- [ ] T014 [P] [US2] In `scripts/gate-proof/gate-proof.test.mjs`, add the pool tests (plan D9 phase 2, first to third
  bullets):
  - all plants run exactly once, each in isolation, with results keyed by identity;
  - the queue follows `plant.json` order;
  - at most N commands run at once, the clean run counted (use marker files, not timing);
  - worker 0 runs the clean run first;
  - the D2 precondition refuses a dirty checkout with the contracts/leg-cli.md message;
  - D4 restore-and-prove-clean fails, naming the plant, when a worktree is left dirty;
  - pool bases come from `mkdtempSync` under `proof-output/worktrees/` and are removed on success, failure and
    signals;
  - the filesystem-walk fixture (a clean command that walks from the root while a pool worktree holds its plant,
    ordered by a marker file) fails with the token-in-clean-output problem.
- [ ] T015 [P] [US2] In the same file, add the deadline and signal tests (plan D9 phase 2, fourth and fifth bullets,
  and the D9 rules):
  - a plant running `sleep 600` under `--deadline-ms` fails the leg with "deadline reached; unfinished: …" naming it,
    and leaves no process of its group;
  - a leg without `--deadline-ms` arms none;
  - `--deadline-ms` and `--jobs` > 1 are refused for an untraced gate;
  - SIGINT and SIGTERM stop every group and remove the worktrees and the trace file.

  No wall-clock assertions.
- [ ] T016 [P] [US2] In the same file, add the `ci.yml` wiring test (plan D9 phase 2, last bullet):
  - every `proof-leg` `include` entry has `jobs`;
  - hygiene's `deadline_ms` is at most `timeout` × 60 000 − 120 000;
  - every other entry's `deadline_ms` is empty;
  - the leg step passes `--jobs` and passes `--deadline-ms` only when set.
- [ ] T017 Commit T014 to T016 alone (tests only, signed off) and run `.specify/extensions/story/scripts/red.sh 2
  phase`. Expected: `red: true`, with assertion failures only, on the new tests.

### Green: implementation

- [ ] T018 [US2] In `scripts/gate-proof/lib.mjs`, implement the pool (plan D1, D2, D4) and the deadline (plan D5) per
  data-model.md Leg options (`--jobs`, `--deadline-ms`) and Pool worktree:
  - N worktrees created once;
  - worker 0 runs the clean run in the checkout, then plants in `w0`;
  - one queue in `plant.json` order;
  - apply, run, `restorePlant`, then prove the worktree clean;
  - `startMs` and `worker` on each run;
  - group kill on the deadline and on signals;
  - cleanup on every exit path.

  `--jobs 1` keeps the phase 1 in-place path. Move the pool to `scripts/gate-proof/pool.mjs` (Node built-ins only)
  if `lib.mjs` would otherwise grow past comfortable review size.
- [ ] T019 [US2] In `scripts/gate-proof.mjs`, accept `--jobs N` (1 to 32) and `--deadline-ms M`, refuse both
  (`--jobs` > 1) for untraced gates, and print the contended-time note in the summary line when `jobs` > 1
  (contracts/leg-cli.md). In `.github/workflows/ci.yml`, add `jobs` (hygiene: the N fixed in T013, every other gate
  1) and `deadline_ms` (hygiene `480000`, every other gate `''`) to each `proof-leg` `include` entry. Change the leg
  step per plan D6, with no timeout, job or matrix entry change. Update the `ci.yml` header comment (FR-012).
- [ ] T020 [US2] In `docs/ci.md`, describe the proof leg's new behaviour (pool, traced runner, per-run lines,
  deadline, the D10 coverage rule) and add the FR-011 Before figure from the orchestrator (plan D11). Leave
  placeholders, marked "to be filled at landing", for the after figures. Update the local commands block, including
  `--jobs` and "commit first".
- [ ] T021 Run `node --test scripts/gate-proof`, `pnpm test:scripts`, `node scripts/check-hygiene.mjs`,
  `node tooling/speckit/bin/sync-check.mjs`, `node scripts/gate-proof.mjs coverage` and quickstart steps 3 to 5.
  Record the pooled local figures in research.md § R2.
- [ ] T022 [US2] Headroom measurement (plan D11, D8 trigger). Make a throwaway local merge of the phase head with
  `origin/claude/tooling-story-test-suites`, record that branch's head SHA, run quickstart step 3 there and record
  the leg duration and breakdown in research.md § R2. Do not commit the merge or push it. If the leg takes more than
  250 s, write the D8 trigger fork into research.md and report it.

**Checkpoint**: the after figures from CI (two runs at the final head, SC-001) and the post-#150 CI run, if #150
lands first, are recorded at landing (`/ocelle-land`). The orchestrator relays them.

---

## Dependencies

- Phase 1 before phase 2 (`base.sh` refuses otherwise). Phase 2's pool builds on phase 1's runs and identity checks.
- Within a phase: the red tasks [P] are independent edits of one test file in separate `describe` blocks. Then the
  red commit, then the green tasks in order: T007 → T008 → T009 → T010 → T011 → T012, and T013 → (red) → T018 →
  T019 → T020 → T021 → T022.

## Implementation strategy

Phase 1 is the MVP for evidence (US1 and part of US3): CI gets the per-run breakdown and the identity guards before
any change to the schedule. Phase 2 delivers US2 (the time cut) on top of it.
