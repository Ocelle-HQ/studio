---
analyzed_at: 2026-12-21T17:48:09Z
input_digest: sha256:74dd36efc88e862a5cfdfce3c3b1b4924eb0e5bc0cc82f4c79a006440dd506eb
critical: 0
high: 4
medium: 8
low: 3
coverage: 100
---

## Specification Analysis Report

Feature `specs/005-rust-crate-rename` at `d3833cd` (branch `claude/w1-design-rust-005-rename`). Inputs: spec.md,
plan.md (plan gate approved at 47aead3), research.md R1–R8, data-model.md, contracts/names.md, quickstart.md,
tasks.md, the round-1 squad records (`reviews/plan/round-1/verify-1.md`) and the constitution. The task author's
notes were weighed against the story tooling as it is on this branch (`.specify/extensions/story/story-config.yml`,
`scripts/{common,red,scaffold,tdd-check}.sh`, `tooling/speckit/bin/story-test.sh`, `missing-deps.mjs`), against
`scripts/check-hygiene.mjs` and `scripts/gate-proof/lib.mjs`, and against mission 014's plan as committed at
`f157feb` (branch `origin/claude/tooling-story-test-suites`, squad round 1 running, not yet plan-gated), together
with the agent-state record 47f6dab that the operator folded the compile-red rule into 014 (006 Q1).

No `hooks.before_analyze` or `hooks.after_analyze` entries exist in `.specify/extensions.yml`.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| X1 | Inconsistency | HIGH | tasks.md:53-70 (TDD layout), tasks.md:79 (T002), tasks.md:82-83 (T005, T006); 014 plan.md D2, D4 and contracts/story-suites.md, contracts/exit-mapping.md at f157feb | The TDD layout, T005 and T006 reason from the story runner as it is today (a test file that needs `yaml` is SKIPPED), yet T002 makes mission 014 a hard prerequisite and T003 merges it before phase 1. 014's plan replaces that behaviour. (a) Each red/green worktree runs `pnpm install --frozen-lockfile --offline`, and `yaml` is a root devDependency (`package.json`: `"yaml": "2.9.1"`), so `hygiene.test.mjs` and `gate-proof.test.mjs` load and run. (b) A "probe SKIPPED" result becomes exit 2, never a skip. (c) Changed `test_pathspec` files that no suite runs, explicitly including `gates/plants/**`, are `uncovered`, and a non-empty `uncovered` gives exit 2 before any suite runs. tdd-check computes this once for `base..head`. Phases 1 (T014) and 4 (T055) change `gates/plants/*/plant.json`, so under 014 every tdd-check run in those phases (red re-check, base overlay, HEAD) is exit 2 and the status is `fail`, whatever T006 decides. Phase 4's `red.sh` range (`base..red`, `hygiene.test.mjs` only) becomes recordable. T005 runs `story-test.sh` by hand in a worktree with no setup, so after 014 it measures neither red.sh nor tdd-check. | Operator decision, before T006 is put to the operator: either ask 014 to classify `gates/plants/**` under the node suite (`gate-proof.test.mjs` and `hygiene.test.mjs` read them), or re-derive 005's TDD layout, T005 and T006 against 014 as it lands. Rewrite T005 to run `red.sh`/`tdd-check.sh` semantics (setup included) on `BASE`, not a bare `story-test.sh`. |
| X2 | Inconsistency | HIGH | tasks.md:65 (TDD layout phase 3), tasks.md:79 (T002), tasks.md:301 (T051) | Phase 3's check 2 is red only if 014's rule counts a Node `ERR_MODULE_NOT_FOUND` on base (no `crate-names.mjs`) as red when check 3 gives an assertion red. The rule the operator folded into 014 is recorded as the "Rust compile-red rule (base build fail = red when scaffold check gives assertion red)" (47f6dab). Its plan at f157feb does not yet contain it. Whether it covers a Node module-not-found is not established, but T002 only checks "a build failure (exit 2)", and T051 expects the Node case to be counted red. | Operator/014 question: does the folded rule apply to any exit 2 on base (cargo build error and Node `ERR_MODULE_NOT_FOUND`), or to cargo only? Make T002 check both cases explicitly. If it is cargo only, phase 3 needs another red source on base. For example, the test file could load `./crate-names.mjs` dynamically, so on base the tests fail on assertions. The reviewer must accept that this route avoids the runner's "unusable" class. |
| X3 | Constitution Alignment | HIGH | tasks.md:63 (TDD layout phase 1), tasks.md:83 (T006 a), tasks.md:121 (T018); constitution VIII, IX | Note 3 confirmed. Phase 1's final tests are the moved `crates/studio-*/tests/**` (listed under their new paths by `story_test_changes`) and both plant descriptors. Overlaid on base, the moved tests sit outside the workspace members, so cargo does not build them, and the base's own `workspace.rs` (old names) passes. The only red source is the gate-proof anchor test (`gate-proof.test.mjs:490`, which reads the overlaid plant targets that are absent on base). With today's runner that file is SKIPPED: `yaml` does not resolve from a `mktemp` worktree, and `NODE_PATH` does not reach ESM imports. Under 014 the file runs, but X1(c) makes the run exit 2. Either way phase 1's tdd-check reports `fail` on check 2, and mission 014's rule does not help (base exits 0, not 2). No scaffold can fix this: `scaffold.sh` refuses a commit that touches a test file, and moving a crate moves its `tests/`. Accepting a failing tdd-check relaxes a quality standard, so it needs the operator (IX). It is not a conflict as long as it is recorded with the operator's id and the check is reported as failed, never as passed (VIII). | Operator decision (T006 a), recorded in `approvals.md` with the operator's id before phase 1. T018 and the phase-1 review must quote tdd-check's `fail` and its problem text verbatim, and name check 1 plus the T018 evidence as what stands in. |
| X4 | Constitution Alignment | HIGH | tasks.md:66 (TDD layout phase 4), tasks.md:83 (T006 b), tasks.md:318-319 (T053, T054); plan.md:70 (VIII row) | Note 4 confirmed. Every file phase 4 changes is a `test_pathspec` file (`hygiene.test.mjs`, `gates/plants/hygiene/plant.json`) or evidence, so the base overlay equals HEAD and check 2 fails by construction. Today, the red in `hygiene.test.mjs` (static `import * as YAML from 'yaml'`) is SKIPPED by `story-test.sh`, so `red.sh` reports `red: false` and records nothing. Option (b)(i) says "with `yaml` made resolvable for `red.sh`" but names no mechanism. `locked-fetch.mjs` installs into the current directory's `node_modules`, which a `mktemp` worktree cannot see, and changing `setup_command` is outside this mission. Under 014 the red becomes recordable, but X1(c) still fails tdd-check. Option (b)(ii), `tdd-exempt.md` kind `no-behaviour`, is accepted mechanically for class governance-security (tdd-check.sh has no restriction for that class), but it contradicts plan.md's VIII row ("No `tdd-exempt.md` needed"). | Operator decision (T006 b). If (i): state how the red is obtained, either 014's offline install or a red recorded by hand on the red commit (`node --test scripts/hygiene/hygiene.test.mjs` after the locked fetch, redacted into evidence), and accept tdd-check `fail` as structural. If (ii): amend plan.md's VIII row. A third option the operator may weigh is a yaml-free red: a `crate-names: plant leg …` case that JSON-parses `plant.json` (a test of the FR-012 check under FR-007). It makes check 1 independent of `yaml`, but check 2 stays blind. |
| P1 | Inconsistency | MEDIUM | plan.md:120, plan.md:166-168; research.md:136-139; tasks.md:201 (T035); verify-1.md PLAN-CI-PERF-1-002 | Note 1 confirmed. `red.sh` records a red only when `story_non_test_changes` is empty. `scripts/hygiene/index.js` matches no `test_pathspec` entry, so an `index.js` edit in the red commit makes `tests_only: false`. `story-test.sh` runs every `*.test.mjs` directly, so the red does not need `index.js`. `pnpm test:scripts` does need it, and on the red commit `pnpm test:scripts` (quickstart §5) still shows the crate-names tests failing. Moving the import into the scaffold keeps quickstart §5 true. The cost is that `pnpm test:scripts` fails on the scaffold commit only, which is an intermediate commit under the squash merge. | Plan/research text change, no operator decision: plan.md:120 and :167 and research.md:136-137 say the `index.js` import lands in the phase-3 scaffold (T035). verify-1's resolution of PLAN-CI-PERF-1-002 still holds in substance. |
| P2 | Inconsistency | MEDIUM | data-model.md:46-48 (Consistency rule); plan.md:97, plan.md:160-161; tasks.md:138 (T020) | Note 2 confirmed, and the substance holds. At the scaffold commit the existing core tests use `env!("CARGO_BIN_EXE_kitty-fake-service")`, which is undefined once the `[[bin]]` is renamed, so they do not compile and the needle cannot pass vacuously. From the red commit on, binary and needle agree (`common/mod.rs:656`, `supervision.rs:356,382`). Between red and green the scenario file names differ, and the fake service then exits 2 at once with "no readable scenario file" (`kitty-fake-service.rs:83-86`), so it gives an assertion failure, not a hang. The scaffold is still required: the red tests cannot compile without the renamed targets, and `red.sh` does not record exit 2. The rename does carry FR-003 behaviour (the binary names) into a scaffold. Its only red is the base build failure, which counts only under the operator's compile-red rule (006 Q1, folded into 014). | Text change, no new operator decision (the compile-red rule is already the operator's): restate data-model.md's consistency rule as "no committed state where the tests compile has the binary name and the needle disagreeing", and plan.md:160-161 as scaffold (bin names), red (needle, scenario/count names in tests), green (scenario/count names in the source). Name the scaffold and its reliance on the compile-red rule in plan.md's VIII row. |
| P3 | Inconsistency | MEDIUM | research.md:131-133, research.md:138-139; contracts/names.md:39-40; tasks.md:244 (T040); verify-1.md PLAN-FRONTEND-1-001 | Note 5 confirmed, and the change also corrects research R5. In `check-hygiene.mjs` `main()`, any run without `--scan-dir` takes the default branch, which imports `yaml` and, after T044, runs `crateNameFindings` over `listFiles(root)`. `--record` is then applied as well. So "`--record` alone" is the default mode plus a record scan, and R5's test "`--record` over a file … expects no `[old-crate-name]` finding" would contradict R5's own placement if the temporary repository were the root. The form gate-proof uses is `--scan-dir <dir> --record <file>` (`scripts/gate-proof/lib.mjs:510`), which avoids `yaml` and is what T040 tests. | Research/contract text change, no operator decision: in R5 and contracts/names.md §2, say the check does not run in `--scan-dir` mode and does not apply to the record files, and that the runner test uses gate-proof's `--scan-dir … --record …` form. |
| P4 | Inconsistency | MEDIUM | plan.md:98-117 (Source Code), plan.md:147-161 (phase 2); tasks.md:17-19 (Organization); tasks.md:142-169 (T021, T022, T027) | Note 6 confirmed against the tree at d3833cd. Plan phase 2 and its source tree omit files that hold old names: `crates/kitty-stub/tests/upstream_flags.rs` (7 lines: `CARGO_BIN_EXE`, `.kitty-stub`, temp prefix, usage), `events.rs`, `guard.rs`, the stub's `routes.rs` header lines, `openapi.rs`'s `CARGO_BIN_EXE`, `select.rs:388` usage, `host_exit.rs:17`, `common/claims.rs:37` (plan phase 2 text only), and the stub `Cargo.toml:24` comment (T027). tasks.md says its phases carry "exactly … the files each phase names there", which these additions contradict. | Plan text change, no operator decision: complete plan.md's phase-2 file list and source tree, or reword tasks.md:17-19 to "at least the files plan.md names". |
| P5 | Inconsistency | MEDIUM | plan.md:49-59 (Preconditions), plan.md:70 (VIII row), plan.md:136 (Phases preamble); tasks.md:79 (T002), tasks.md:138, :201 (scaffolds) | Tasks add a hard precondition the plan does not have (mission 014 on `main`, T002) and scaffold commits in phases 2 and 3. Plan says "Each phase opens with a red commit" and "No `tdd-exempt.md` needed". | Plan text change: add precondition 4 (014 on `main`, with the rule's scope per X2), say phases 2 and 3 open with a scaffold, then the red, and make the VIII row follow the T006 outcome. |
| C1 | Coverage | MEDIUM | tasks.md:244 (T040), tasks.md:258 (T044); research.md R5 | Nothing tests the wiring of `crateNameFindings` into the default branch (T044) red-first. T040 covers only the negative modes, and the tree test calls the function directly. The wiring is first shown by phase 4's plant leg (T056), after the green. T040 avoids default mode only because `yaml` is SKIPPED today. Under 014 (offline install) it loads. | Once 014 is in, add a runner case: default mode with `--root <temporary git repository>` holding an assembled name expects a `[old-crate-name]` line. It is red on the scaffold and green after T044. |
| C2 | Coverage | MEDIUM | tasks.md:169-172 (T027, T028, T030); spec.md:184-188 (FR-007); constitution VIII | Some phase-2 renames have no test that fails before them: the spawner thread name (FR-006a), the `studio-stub:`/`studio-core:` stderr prefixes and the fake-service usage and stdout prefix. No existing test asserts them (the tests match `mode …` substrings only), FR-007 forbids new tests for them, and phase 3's tree test arrives after they are renamed, so it is never red on them. The approved spec (FR-007) chose this, and FR-012 guards against regression, so this is not a constitution conflict. The phase-2 reviewer should still see it named. | Record in the phase-2 review that these renames are guarded by the FR-012 tree test, not by a phase-2 red. No artifact change is required. |
| C3 | Coverage | MEDIUM | tasks.md:365 (T063); spec.md:285 (SC-006); plan.md:31-32 | SC-006 requires the hygiene gate to exit 0, and the gate is `pnpm hygiene && pnpm test:scripts && pnpm test:terminology` (plan Testing). After the T062 merge, T063 re-runs only `sync-check` and `check-hygiene.mjs`. T060 ran the full gate, but on the head before that merge. | Make T063 run the full hygiene gate commands on the merged head, as CI does (no `node_modules`, locked fetch). |
| L1 | Coverage | LOW | tasks.md:334-337 (T057); spec.md:276-277 (SC-002) | SC-002's "tests kept" comparison lists only Rust tests. Phase 4 edits `hygiene.test.mjs`, but no JS test count is compared. | Add the `node --test` test counts on BASE and HEAD for the files phase 4 changes, or say that SC-002 is scoped to Rust. |
| L2 | Underspecification | LOW | tasks.md:142-172, tasks.md:259-280 (line anchors) | The line anchors were checked against d3833cd and match. T003 merges op 004, which edits `crates/kitty-core` (its flake fix is in `src/supervisor`), so the anchors may shift. | Treat the line numbers as hints. The symbols named in each task are authoritative. |
| L3 | Underspecification | LOW | tasks.md:81 (T004) | T004 redirects `check-hygiene.mjs` into `FEATURE/evidence/base-hygiene.txt`, inside the tree it scans (untracked files are listed), and does not create `evidence/` first. | Write to a path outside the checkout and copy it in afterwards, or `mkdir -p` first and accept the empty self-scan. |

### Author's notes classified

| Note | Verified against the tooling | Operator decision? | Artifact text to change |
|------|------------------------------|--------------------|-------------------------|
| (1) `index.js` import in the phase-3 scaffold | Yes: `red.sh` refuses non-test files and `index.js` is outside `test_pathspec` | No | plan.md:120, :167; research.md:136-137 (P1) |
| (2) phase-2 scaffold renaming only the `[[bin]]` names | Yes: the red tests cannot compile without it, and the needle cannot pass vacuously | No new decision (it relies on the operator's compile-red rule) | data-model.md:46-48; plan.md:160-161 and the VIII row (P2) |
| (3) phase 1 check 2 blind to moved tests | Yes, and under 014 it also fails as `uncovered` (X1) | Yes, T006 (a) (X3) | none beyond recording the decision |
| (4) phase 4 check 2 structurally blind; the red needs `yaml` | Yes. The fix "yaml made resolvable" is unspecified today, and under 014 tdd-check fails as `uncovered` | Yes, T006 (b) (X4) | plan.md:70 if `tdd-exempt.md` is chosen |
| (5) R5's runner test becomes `--scan-dir … --record …` | Yes, and R5's literal `--record` test was ill-formed | No | research.md:131-139; contracts/names.md:39-40 (P3) |
| (6) plan phase 2 file list incomplete | Yes | No | plan.md:98-117, :147-161 (P4) |
| mission 014 precondition (T002) | 014's design changes what notes 3 and 4 assume (X1) and may not cover phase 3 (X2) | Yes, X1 and X2 | plan.md:49-59 (P5) |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T008, T010, T016 | |
| FR-002 | Yes | T008, T011, T012, T013 | |
| FR-003 | Yes | T020, T021, T022, T028 | binary names land in the scaffold (P2) |
| FR-004 | Yes | T021, T025, T029 | |
| FR-005 | Yes | T022, T023, T027 | |
| FR-006 | Yes | T022, T024, T027 | |
| FR-006a | Yes | T021, T022, T030 | thread name has no red (C2) |
| FR-007 | Yes | Rules; T026, T032, T057 | |
| FR-008 | Yes | T014, T015, T056 | |
| FR-009 | Yes | T045, T046, T047, T048 | |
| FR-010 | Yes | T038, T043, T050 | |
| FR-011 | Yes | T037, T045 | |
| FR-012 | Yes | T035–T044, T049, T055, T056 | wiring not red-first (C1) |
| FR-013 | Yes | T037, T043, T045, T046 | |
| SC-001 | Yes | T041, T050, T060 | |
| SC-002 | Yes | T032, T057 | Rust only (L1) |
| SC-003 | Yes | T014, T015, T056 | |
| SC-004 | Yes | T050, T058 | |
| SC-005 | Yes | T045, T059 | |
| SC-006 | Yes | T063 | partial gate run (C3) |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| Workspace member.package | data-model.md:5-14 | T008, T011 | consistent |
| Workspace member.path | data-model.md:5-14 | T008 | consistent |
| Workspace member.library | data-model.md:5-14 | T011 | consistent (T012 implements) |
| Checked name.group | data-model.md:50-54 | T036, T043 | consistent (A, B, C) |
| Checked name.pattern | data-model.md:50-54 | T036, T043 | consistent |
| Checked name.exception | data-model.md:50-54 | T036, T043 | consistent |
| Finding.rule | data-model.md:56-63 | T039, T043 | consistent (`old-crate-name`) |
| Finding.file | data-model.md:56-63 | T039, T043 | consistent |
| Finding.line | data-model.md:56-63 | T039, T043 | consistent (1-based, line of `kitty`, which is the match's first character) |
| Finding.message | data-model.md:56-63 | T039, T043 | consistent (fixed withheld text) |
| Exclusion.scope | data-model.md:65-73 | T038, T043 | consistent (closed list of seven) |
| AllowedForm | data-model.md:70-73 | T037, T043 | cited without a field name; consistent |
| Gate plant leg.target | data-model.md:75-81 | T054, T055 | consistent (index 18; 18 existing legs verified) |
| Gate plant leg.expectFailPattern | data-model.md:75-81 | T054, T055 | consistent |

**Constitution Alignment Issues:** none is a conflict with a MUST. X3 and X4 are VIII/IX matters: a failing
tdd-check may be accepted only by the operator, with the operator's id, and must be reported as failed. P2 and C2 are
VIII-adjacent and are recorded for the reviewers.

**Unmapped Tasks:** none. T001–T006 and T062–T063 are preconditions and landing tasks with no story, by design.

**Metrics:**

- Total Requirements: 20 (14 FR, 6 SC)
- Total Tasks: 63
- Coverage: 100% (20 of 20 requirements with at least one task)
- Ambiguity Count: 2 (L2, L3)
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No CRITICAL finding. The four HIGH findings block T006 and phases 1, 3 and 4 until they are answered. Settle them
  before `/speckit-implement`.
- Operator questions:
  1. Mission 014 scope (X1, X2): should 014 treat `gates/plants/**` as covered (node suite), and does its folded
     compile-red rule cover a Node `ERR_MODULE_NOT_FOUND` on base as well as a cargo build failure?
  2. Phase 1 (X3, T006 a): accept tdd-check's check-2 failure for the move, with check 1 and the T018 evidence
     standing in?
  3. Phase 4 (X4, T006 b): keep the red commit and accept check 2 as structural (and say how the red is recorded), or
     record `tdd-exempt.md` (kind `no-behaviour`) and amend plan.md's VIII row?
- Text to change to match tasks.md (no operator decision; the orchestrator routes it to the plan author). Every edit
  changes the tasks digest, so the analysis must run again:
  - plan.md: precondition 4 for mission 014, phases 2 and 3 opening with a scaffold, the `index.js` import in the
    scaffold, the phase-2 file list and source tree, and the VIII row (P1, P2, P4, P5);
  - research.md R5: the `index.js` placement and the runner-test form (P1, P3);
  - data-model.md: the consistency rule (P2);
  - contracts/names.md §2: the mode wording (P3).
- Tasks fixes worth making in the same pass: T005 (X1), T002 (X2), T040 default-mode case once 014 is in (C1), T063
  (C3), T057 (L1), T004 (L3).
