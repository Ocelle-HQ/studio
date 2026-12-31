# Feature Specification: Cut the cost of the hygiene proof leg without weakening the proof

**Feature Branch**: `claude/op-027-proof-leg-time`

**Created**: 2026-12-28

**Status**: Draft

**Input**: User description: "Mission per triage 027 for #164: cut the per-plant cost of the Gate: proof (hygiene)
leg (scripts/gate-proof.mjs leg --gate hygiene, gates/plants/hygiene/plant.json, 27 plants run one after another,
each with the full ciCommand) without weakening the proof; first measure in CI where the time goes per plant (clean
run, each planted run, and which plants reach pnpm test:scripts past the && chain), then choose a design that keeps
every plant refused by the hygiene gate with its expectFailPattern, keeps the clean run passing the exact ci.yml
command, keeps coverage binding plant ciCommand to ci.yml, drops no plant and does not raise the 10-minute job
timeout; test-first, with before and after CI timings recorded."

## Background

CI's `Gate: proof (hygiene)` job proves that the hygiene gate refuses what it must refuse. The job is one entry of the
`proof-leg` matrix, the required job `all` needs it, and its timeout is 10 minutes. The leg is
`node scripts/gate-proof.mjs leg --gate hygiene`. It runs the hygiene gate's `ciCommand` once on the clean tree, which
must exit 0 with no plant token in its output. Then, one plant after another, it applies each of the 27 plants in
`gates/plants/hygiene/plant.json`, runs the same `ciCommand`, and requires a non-zero exit with the plant's
`expectFailPattern` in the output. Afterwards it restores the plant. The harness refuses a plant that overrides the
command: "the proof runs ciCommand, exactly as CI does". `gate-proof.mjs coverage` binds each plant's `ciCommand` to
the hygiene job's gating step in `ci.yml`.

The command is
`node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs && pnpm test:scripts && pnpm test:terminology`.

The leg has grown from about 205 s on main before #162 to about 336 s after it (dee076e). On PR #150 (mission 014,
which grows `test:scripts` to 1381 tests) it took 365-589 s. One run (job 161806339634 at 4c6e631) logged
"hygiene proven (... 589387 ms)", and the job then ran into the 10-minute limit. The issue's own reading is that
"each planted run repeats test:scripts".

The orchestrator's measurement at dee076e (`research/measure-dee076e.md`, raw data alongside) shows something else:

| Part of the leg | Runs | Cost (local, 4 vCPU) | Share |
|---|---:|---:|---:|
| `check-hygiene.mjs` scan (clean run + 25 plants it refuses) | 26 | about 7-10 s each, about 188 s | about 63% |
| `test:scripts` (clean run + `plant-hygiene-node-test`) | 2 | about 46-52 s each, about 98 s | about 35% |
| everything else (sync-check, terminology, the sync-check plant) | - | about 1 s | under 1% |

So 26 of 27 plants never reach `test:scripts`, because the `&&` chain stops at the refusing stage. The cost per plant
is mostly one full hygiene scan. The part that grows with #150 is `test:scripts`, which runs twice. Both parts must
shrink for the leg to fit comfortably once #150 has landed and more plants are added.

Triage 027 (`triage/027-hygiene-proof-leg-cost.md`, approved) makes this a governance-security mission. The proof
leg is part of what decides whether a change may merge, so a cheaper leg must prove exactly what the current leg
proves.

Terms used below:

- **Plant**: one entry of `gates/plants/hygiene/plant.json`: overlays applied to the tree, the `ciCommand`, an
  optional `prepare`, and the `expectFailPattern` the refusal must print.
- **Clean run**: the `ciCommand` on the unmodified tree. It must exit 0, and no plant's `expectFailPattern` may appear
  in its output.
- **Planted run**: the `ciCommand` on a tree with exactly one plant applied. It must exit non-zero, with that plant's
  `expectFailPattern` in its output.
- **Refusing stage**: the stage of the `&&` chain whose non-zero exit ends a planted run.
- **Leg duration**: the `durationMs` the leg writes into its proof fragment and prints in its "proven" line.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The leg reports where its time goes (Priority: P1)

A maintainer reading a proof leg's CI log can see how long the clean run took and how long each planted run took,
along with each run's exit status and, for each planted run, its refusing stage. The leg's proof fragment carries
the same breakdown, so before and after figures can be compared from CI and not only from a local measurement.

**Why this priority**: The issue's diagnosis turned out to be wrong for 26 of 27 plants, and today CI logs only the
total. Every later step, including choosing a design and showing that it worked, needs this breakdown measured in CI.

**Independent Test**: Run the leg for the hygiene gate on a fixture or on the repository. The log has one line per
run, with its duration and exit status, and the fragment holds the same figures.

**Acceptance Scenarios**:

1. **Given** the hygiene leg runs, **When** it finishes, **Then** the log names the clean run and each plant, by its
   `expectFailPattern`, with its duration in ms, its exit status and, for each planted run, its refusing stage.
2. **Given** the same run, **When** the fragment is written, **Then** it holds the per-run durations and refusing
   stages, and `gate-proof.mjs assemble` still validates the fragment and the proof record.
3. **Given** a leg that fails, whether a plant is not refused or the clean run fails, **When** it reports, **Then**
   the breakdown is printed for the runs that completed, and the problems are reported as today.

---

### User Story 2 - The hygiene leg fits comfortably in its job, with the same proof (Priority: P1)

The hygiene proof leg finishes well within its 10-minute job timeout on main's head, and a local measurement on top
of #150's larger `test:scripts` suite shows the headroom left for it (FR-011). It still proves the same things: the
clean run passes the exact `ci.yml` command, every one of the 27 plants is refused by that same command with its
`expectFailPattern`, and coverage still binds the plant command to `ci.yml`.

**Why this priority**: This is #164. A leg that times out turns the required `all` check red for reasons that have
nothing to do with the change under review. A leg that proves less weakens a merge gate.

**Independent Test**: Run the leg before and after the change on the same commit, in the same environment. The leg
duration drops, and the set of plants, their verdicts and each planted run's refusing stage and matched pattern are
the same.

**Acceptance Scenarios**:

1. **Given** the change is in place, **When** the hygiene leg runs in CI, **Then** its leg duration meets SC-001.
2. **Given** the change is in place, **When** any one plant is applied, **Then** its planted run runs the hygiene
   gate's `ciCommand` as `ci.yml` declares it, with no stage skipped, reordered, narrowed or replaced. It exits non-zero
   with that plant's `expectFailPattern` in its output, and its refusing stage is the one it was before the change,
   compared as FR-013 states.
3. **Given** the change is in place, **When** the clean run executes, **Then** it runs the exact `ci.yml` command on
   the unmodified tree, exits 0, and no plant's `expectFailPattern` appears in its output.
4. **Given** a plant that the hygiene gate no longer refuses (a regression in the gate), **When** the leg runs,
   **Then** the leg fails and names that plant, as it does today.
5. **Given** two plants whose overlays would interfere if they shared one tree, **When** the leg runs, **Then** each
   planted run sees only its own plant, and the tree the clean run used, and the job's checkout after the leg, carry
   no plant.
6. **Given** a `check-hygiene.mjs` change made by this feature, **When** it runs on the clean tree and on each
   plant, **Then** its findings (rule, file, message and exit status) are identical to those of the version before
   the change.

---

### User Story 3 - The proof cannot be quietly narrowed (Priority: P2)

The constraints that keep the proof honest are enforced by the harness and its tests, not by convention. A plant
cannot override the command. The leg cannot pass unless every plant `plant.json` declares has exactly one planted
run. The command a planted run executes is the one coverage binds to `ci.yml`.

**Why this priority**: A cheaper leg is the kind of change that can drift into proving less. The existing guard
(`loadPlants` refuses a `command` override) must hold, and it must keep holding for the new execution path.

**Independent Test**: Fixture plants that try each narrowing: a command override, a plant the leg skips, a plant the
leg runs twice, or a planted run whose command differs from `ciCommand`. Each one makes the leg or `loadPlants` fail
with a named reason.

**Acceptance Scenarios**:

1. **Given** a plant that declares `command`, **When** plants are loaded, **Then** loading fails as it does today.
2. **Given** a leg whose planted runs cover fewer plants than `plant.json` declares, **When** the fragment is built,
   **Then** the leg fails and names the missing plant.
3. **Given** any planted run, **When** the harness starts it, **Then** the command it runs is the plant's
   `ciCommand`, byte for byte, which coverage checks against `ci.yml`.
4. **Given** a fixture leg whose planted runs number as many as the declared plants, but which runs one plant twice
   and skips another, **When** the fragment is built, **Then** the leg fails and names both the duplicated and the
   missing plant.
5. **Given** a planted run that matches no declared plant, **When** the fragment is built, **Then** the leg fails and
   names the unknown run.

### Edge Cases

- A plant with a `prepare` command: the prepare runs before the planted run, in the same tree, and a failing prepare
  is that run's result, as today.
- A plant whose overlay creates new directories, or new untracked files at the repository root: they exist only for
  that plant's run and are removed afterwards.
- A planted run of the hygiene leg that hangs: the leg must still end within the job timeout and report which plant
  did not finish. A silent cancellation is not acceptable there. The other gates' legs keep today's behaviour: a
  hanging run ends in the job's cancellation, which fails `all` closed (FR-007).
- The runner is interrupted (SIGINT or SIGTERM): every child process and every temporary tree the leg created is
  cleaned up, as the current cleanup path does for worktrees.
- `gate-proof.mjs local` (every gate in a throwaway worktree of a revision) keeps working for every gate, the hygiene
  gate included.
- Other gates' legs (rust, contract, mission-shell, eslint, stylelint, no-io, data-driven, manifest, vendor,
  supply-chain) behave as today, unless the plan shows that the same change applies to them unchanged. They are not
  required to get faster. They keep today's shell and runner, record each run's duration and exit status (FR-001),
  and record no refusing stage (FR-013).
- A plant's output is very large: excerpts and sanitising keep their current limits.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The leg MUST record, for the clean run and for each planted run, its duration and exit status, and,
  in the hygiene leg, for each planted run its refusing stage (FR-013). It MUST print them in the job log and write them into the gate's
  proof fragment, in a form `gate-proof.mjs assemble` validates. The record and `PROOF.md` MAY show them.
- **FR-002**: Every planted run MUST execute the gate's `ciCommand`, exactly as `ci.yml` declares it and coverage
  checks it, on a tree that holds that plant and nothing else from other plants. No stage may be skipped, reordered,
  narrowed or replaced, and no plant may be dropped, merged with another plant or exempted.
- **FR-003**: The clean run MUST execute the same command on the unmodified tree, exit 0, and show none of the plants'
  `expectFailPattern`s.
- **FR-004**: The leg MUST fail when any planted run exits 0, when its `expectFailPattern` is missing from its
  output, when the clean run fails, or when the planted runs do not match the declared plants one to one. Every
  declared plant MUST have exactly one planted run, matched by plant identity (its position in `plant.json` and its
  `expectFailPattern`), and the leg MUST fail, naming the plant or run, on a missing, a duplicated or an unknown
  planted run. A matching count alone is not enough.
- **FR-005**: Any speed-up of a command the gate itself runs, such as `check-hygiene.mjs` or the `test:scripts`
  runner, MUST leave that command's results unchanged on every input the proof and its tests exercise. For
  `check-hygiene.mjs` that means the same findings and exit status. For `test:scripts` it means the same set of test
  files and the same pass or fail result. It MUST be covered by tests that compare the result before and after the
  change.
- **FR-006**: The hygiene leg MUST meet SC-001 without raising any job's `timeout-minutes`, without adding a CI job
  or matrix entry, and without adding a workspace install or a dependency to the hygiene proof job.
- **FR-007**: The hygiene leg MUST stay within the job timeout under failure, too. A planted run that does not finish
  MUST end the leg with a failure naming the plant, before the job timeout. The other gates' legs keep today's
  behaviour, where a run that does not finish ends in the job's cancellation (operator decision on
  PLAN-ARCHITECTURE-1-002, option (b), 2026-12-28).
- **FR-008**: The leg MUST leave the job's checkout as it found it, and on SIGINT or SIGTERM it MUST stop its child
  processes and remove the temporary trees it created.
- **FR-009**: The existing guards MUST keep holding: `loadPlants` refuses a `command` override, coverage binds
  `ciCommand` to the gating step of `ci.yml`, and `gate-proof.mjs assemble` fails closed.
- **FR-010**: The change MUST be made test-first. A red test showing the missing per-run breakdown (FR-001), and red
  tests for the refusing stage (FR-013) and for each guard the new execution path needs (FR-002, FR-004, FR-007,
  FR-008), come before the code that makes them pass.
- **FR-011**: The before and after figures MUST be recorded in the feature's records:
  - **Before**: the leg duration from at least one CI run of the hygiene proof leg at the base (the leg before the
    change logs no per-run breakdown; see FR-013 for the refusing stages).
  - **After (acceptance)**: the leg duration and the per-run breakdown from at least two CI runs of the hygiene proof
    leg at the feature's final head, which is on main's head.
  - **Headroom on top of #150**: one local measurement of the hygiene leg on a local merge of this feature's branch
    with #150's head (branch `claude/tooling-story-test-suites`, its head taken at measurement time), recording that
    head's SHA, the leg duration and the per-run breakdown. This is evidence, not an extra CI run: no CI run is added
    for it.
  - **After #150 lands on main**: the branch merges main and the hygiene leg is re-measured in CI; that run's leg
    duration and per-run breakdown are recorded too.
- **FR-012**: The comments that describe the proof (the header of `ci.yml`, the header of `gate-proof.mjs`, and the
  docs that describe the proof leg) MUST describe the new behaviour.
- **FR-013**: The refusing stage of each planted run of the hygiene leg MUST be named in the leg's log and its proof
  fragment (the other gates' legs record none: operator decision on PLAN-ARCHITECTURE-1-004, option (b),
  2026-12-28), determined without changing the command the planted run executes (FR-002). For SC-002 the refusing stages before the change
  are those of the stage-by-stage measurement on the base commit (`research/measure-dee076e.jsonl`, or the same
  method re-run on the base used for FR-011 if it differs from dee076e), because the leg before the change does not
  record them; the refusing stages after the change are those the leg records in CI under FR-011.

### Key Entities

- **Plant**: see Terms. Unchanged by this feature: no field is added, removed or reinterpreted, unless the plan
  shows that a field is needed for FR-007, such as a per-plant time limit.
- **Proof fragment**: the per-gate JSON the leg writes. This feature adds the per-run breakdown (FR-001).
- **Proof record / PROOF.md**: assembled from the fragments. Its validation stays fail closed.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In CI, the hygiene leg is proven and its duration is at most 480 s (the leg's deadline: the 600 s job
  timeout minus 120 s) in each of the at least two CI runs of the hygiene proof leg at the feature's final head (on
  main's head) recorded under FR-011, and below the serial post-#150 baseline in CI (about 592 s when it was
  cancelled, job 161872978759). The base run and the local headroom measurement on top of #150 are not judged by this
  criterion; the headroom measurement is recorded as evidence (FR-011).
  History: the original target was at most 300 s (half the job timeout). Plan D8's trigger fired on the post-#150 CI
  figures (341 571 ms and 327 506 ms), and the operator decided on 2026-12-28 (option A on the D8 trigger) to amend
  this criterion and move the 300 s goal to follow-up issues: a faster `check-hygiene.mjs` with identical findings
  (#179) and splitting the `test:scripts` critical path (#180).
- **SC-002**: The before and after runs prove the same thing. The same 27 plants are refused with the same patterns
  and the same refusing stages (compared as FR-013 states), the clean run passes, and coverage passes. Nothing that
  the proof established before is lost.
- **SC-003**: A maintainer can tell from one CI log which run of the hygiene leg took the most time, without running
  anything locally.
- **SC-004**: Fixed costs are not repeated per plant, shown structurally by tests rather than by wall time: in one
  leg the clean run executes exactly once and any per-leg setup happens once, and each declared plant causes exactly
  one planted run of the full `ciCommand` (FR-002), which ends at its refusing stage. Adding one plant to a fixture
  therefore adds exactly one planted run and nothing else.

## Assumptions

- The hygiene proof job keeps its current runner (`ubuntu-24.04`, which has 4 vCPUs) and its locked fetch of `yaml`
  and `ajv`. The plan may use the runner's cores.
- "Without weakening the proof" means FR-002 to FR-004 exactly as written. If the plan finds a design that would need
  any narrowing, for example a planted run that stops before its refusing stage or one that shares a stage's output
  between plants, that is a plan fork for the operator (constitution IX). It is not a default.
- The other gates' legs are out of scope, except where the plan applies the same harness change to them without
  changing their proof.
- #150 (mission 014) is out of scope (triage 027). Acceptance is on main's head in CI (SC-001). Until #150
  lands, the case that motivated #164 is evidenced only by the local headroom measurement on a local merge with
  #150's head (FR-011), with no extra CI run. After #150 lands on main, the branch merges main and the hygiene leg is
  re-measured in CI (FR-011). With #150 on main the leg is CPU-bound in CI, so bringing it to 300 s needs a CPU
  reduction in the gate's own commands; that work is #179 and #180, not this feature (SC-001, operator decision on
  the D8 trigger).
- The local measurement in `research/` is evidence for the plan, not the before leg duration of FR-011. That figure
  comes from CI. The one exception is the before refusing stages, which only a stage-by-stage measurement can show
  (FR-013).
- No product code, `contracts/` or unit boundary is touched (no FR-018 impact).
