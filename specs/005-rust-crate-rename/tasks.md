---

description: "Task list for mission 005: Rust crate rename to the studio- prefix"
---

# Tasks: Rust crate rename to the studio- prefix

**Input**: Design documents from `specs/005-rust-crate-rename/` (spec.md, plan.md, research.md R1–R8, data-model.md,
contracts/names.md, quickstart.md, reviews/plan/round-1/verify-1.md, analysis-report.md and the operator's answers to
its questions Q1–Q5)

**Prerequisites**: plan.md (plan gate approved at 47aead3, re-approved at 60ca6c8 after the post-gate operator decisions Q1–Q5), spec.md (spec gate approved), the preconditions below

**Tests**: Required. Constitution VIII: each phase opens with a red commit of test files only (Rust red tests in
`crates/*/tests/`; JS tests as `*.test.mjs`), then green. The red/green evidence is recorded with the story scripts
(`.specify/extensions/story/scripts/{base,scaffold,red,tdd-check}.sh`).

**Organization**: The four phases are exactly plan.md's "Phases" section, in that order (scaffolds in phases 2 and
3), with the files each phase names there and in plan.md's Source Code tree. A phase may serve more than one user
story; each task carries the story it serves most directly, and names its FR/SC. Prerequisites and paths per task:
"Task prerequisites and paths".

**Implementer**: undecided (#52). Tasks name files and acceptance checks only.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task in the same step)
- **[Story]**: The user story the task serves (US1–US4 of spec.md); the preconditions and landing tasks carry none
- Paths are repository-relative. `FEATURE` = `specs/005-rust-crate-rename`. `BASE` = the commit phase 1 starts from
  (after T003's merge of `main`)

## Rules that apply to every task

- **Old names in tests (research R6)**: a test that must send, set or plant an old name builds it from parts at run
  time (Rust: `concat!("x-", "kitty", "-stub-example")`, `concat!("KITTY", "_MISSION_STATUS_SERVICE")`,
  `format!(".{}-stub", "kitty")`; JS: `'kitty' + '-core'`). No checked name of FR-012 is committed outside FR-010's
  exclusions; this file and every other file under `specs/` are excluded (FR-010 item 2).
- **FR-007**: no existing test is removed, skipped (`#[ignore]`, `skip`, `only`) or weakened; only names in inputs and
  expectations change. No compile-fail test is added.
- **R2**: files moved in phase 1 carry only the edits each phase needs, so the squash diff keeps every moved file as a
  rename (`R`), never `D`+`A`.
- **Hygiene per phase (plan Phases preamble, R8)**: on each phase head the hygiene gate reports no finding beyond the
  base findings recorded in T004 (same rule and file) and, from phase 3 on, no `[old-crate-name]` finding. Full green
  is required only at landing (SC-006).
- **Hygiene runs as CI runs them (quickstart §5, verify-1 PLAN-CI-PERF-1-003)**: no `pnpm install`; `yaml` and `ajv`
  from `node .github/scripts/locked-fetch.mjs yaml ajv`. Run every hygiene command before any `pnpm install` in that
  checkout, or in a separate checkout that has no workspace `node_modules`.
- **Commits**: signed off (`git commit -s`), conventional subjects; the story scripts' commit subjects
  (`chore(005-rust-crate-rename): phase N scaffold`, `test(005-rust-crate-rename): phase N red — …`,
  `feat(005-rust-crate-rename): phase N — …`).
- **Line numbers are hints (analysis L2)**: the line anchors below were checked at d3833cd; T003's merge (op 004
  edits `crates/kitty-core`) may shift them. The symbol, string or test named in each task is authoritative.
- **Evidence (constitution VII)**: every evidence file is passed through
  `tooling/speckit/bin/redact-sandbox-paths.sh --in-place <file>...` before it is committed; the story scripts redact
  their own logs.

## TDD layout and tdd-check on a rename

`tdd-check.sh <N>` runs four checks: (1) each red commit is tests-only and exits 1; (2) the phase's final test files,
checked out on top of the phase's base, fail; (3) with a scaffold, the final test files fail on assertions against the
scaffold; (4) everything passes at HEAD. `story_test_changes` lists a moved test file under its **new** path, and
`test_pathspec` counts `gates/plants/**` as tests.

This mission runs on mission 014 (plan precondition 4, T002) with the scope the operator amended for it (analysis
Q1): each story worktree installs the locked workspace dependencies offline, so test files that import `yaml`
(`hygiene.test.mjs`, `gate-proof.test.mjs`) run there and are never skipped; `gates/plants/**` counts as run by the
Node suite, so a phase that changes a plant descriptor is not `uncovered`; and in check 2 an exit 2 on base (a cargo
build failure or a Node `ERR_MODULE_NOT_FOUND`) counts as red when check 3 gives an assertion red. Amendment 4
(analysis Q4 (a)) adds that the uncoded rustc error from `env!("CARGO_BIN_EXE_<bin>")` (environment variable not
defined; no error code) counts as compile-red in check 2 when the phase adds that binary, under the same scaffold
condition (check 3 gives an assertion red).

| Phase | Scaffold | Check 1 (red commit) | Check 2 (final tests on base) | Check 3 (on scaffold) |
| --- | --- | --- | --- | --- |
| 1 | none | `crates/kitty-core/tests/workspace.rs` edited in place (exists on base), assertion red | The final tests are `crates/studio-*/tests/**` (moved) and the two plant descriptors. Overlaid on base, the moved tests sit in directories that are not workspace members, so cargo neither builds nor runs them: **check 2 is blind to them**. Its only possible red source is `scripts/gate-proof/gate-proof.test.mjs`'s anchor test, which reads the overlaid plant targets (absent on base). Whatever check 2 reports is **accepted by the operator at gate "phase 1"** (analysis Q2, Q5 (a)) via `.specify/extensions/story/scripts/accept.sh 1`, offered after the first review round when the only blocking item is that check 2 (`verdict.sh` rejects an approved review while tdd-check fails); the implementer never runs `accept.sh` (it needs the operator id), and the landing pass folds phase 1 citing that acceptance, since the history fold otherwise needs tdd-check `pass`. Check 1, the anchor test and the T018 rename-detection evidence stand in; a failure is reported as failed, never as passed. | n/a |
| 2 | `[[bin]]` names only (T020) | tests switched to new names, compiled against the renamed binaries, assertion red | build failure on base (`env!("CARGO_BIN_EXE_studio-*")` undefined, an uncoded rustc error): red under mission 014's compile-red rule as amended by amendment 4 (Q4 (a), T002 (iii)) | assertion red (headers, directory, variable, file names, prefixes still old) |
| 3 | `crate-names.mjs` exports with no behaviour, plus its `index.js` import (T035) | `crate-names.test.mjs`, assertion red | `ERR_MODULE_NOT_FOUND` on base (no `crate-names.mjs`): red under mission 014's rule as amended (Q1 ii) | assertion red |
| 4 | none | `hygiene.test.mjs` descriptor test, assertion red (`yaml` resolves in the story worktree under mission 014) | **Blind**: every file phase 4 changes is a test file under `test_pathspec` (`hygiene.test.mjs`, `gates/plants/hygiene/plant.json`) or evidence under `FEATURE`, so the overlay on base equals HEAD and passes. Structural, and **accepted by the operator at gate "phase 4"** (analysis Q3 (a), Q5 (a)) via `.specify/extensions/story/scripts/accept.sh 4`, offered after the first review round when the only blocking item is that check 2 (`verdict.sh` rejects an approved review while tdd-check fails); the implementer never runs `accept.sh` (it needs the operator id), and the landing pass folds phase 4 citing that acceptance, since the history fold otherwise needs tdd-check `pass`; no `tdd-exempt.md`. | n/a |

A scaffold cannot make check 2 meaningful in phase 1. `scaffold.sh` refuses a commit that touches a test file, and
moving a crate moves its `tests/`. A scaffold that moved only `src/` and the manifests would be the phase's change
itself. See "Notes" for how the two operator-accepted check-2 results are recorded and folded.

---

## Preconditions (before Phase 1)

**Purpose**: Check the spec's Assumptions and plan preconditions 1–4, and record the hygiene base. No code changes.

- [X] T001 Confirm op 004 (#62) has merged to `main` and removed the "Known flake" paragraph: on `origin/main`, `git cat-file -e origin/main:ops/004-supervisor-exit-race && ! git grep -q 'Known flake' origin/main -- docs/ci.md && echo ok` (quickstart §1, research R8). If op 004 merged with the paragraph still in `docs/ci.md`, stop: the case goes back to the operator (spec Assumptions). This mission never edits that paragraph. Prerequisites: none. Paths: none changed.
- [X] T002 Confirm mission 014 (story-tooling test suites and tdd-check exit-code rules) has landed on `main` with the scope the operator amended for this mission (plan precondition 4, analysis Q1 and Q4 (a)). On `origin/main`, read `.specify/extensions/story/scripts/tdd-check.sh`, the story suite classification it uses and `tooling/speckit/test/tdd-check.test.mjs`, and confirm all three parts, each by code and by a test case: (i) a changed file under `gates/plants/**` is classified as run by the Node suite, not `uncovered`; (ii) in check 2, an exit 2 of the final tests on base counts as red when check 3 gives an assertion red (exit 1), both for a cargo build failure and for a Node `ERR_MODULE_NOT_FOUND` (a test file importing a module the base lacks); (iii) amendment 4 (analysis Q4 (a)): in check 2, the uncoded rustc error from `env!("CARGO_BIN_EXE_<bin>")` (environment variable not defined; no error code) counts as compile-red when the phase adds that binary, under the same scaffold condition (check 3 gives an assertion red). Also confirm the story worktree setup installs the locked workspace dependencies offline. If 014 has not landed, or any of the three parts is missing, stop: phases 1 to 4 depend on it, phase 2's check 2 on part (iii) (see "TDD layout"), and the case returns to the operator. Prerequisites: T001. Paths: none changed.
- [X] T003 Merge `origin/main` into `claude/w1-design-rust-005-rename` (a merge, never a rebase; signed-off merge commit) so the branch holds op 004 and mission 014. Confirm plan precondition 2: `git log --oneline <old merge-base>..origin/main -- crates/kitty-core crates/kitty-stub` lists only op 004's commits. If another unit edited `crates/kitty-*`, stop and report. The merge commit is `BASE`. Prerequisites: T002.
- [X] T004 Record the base hygiene findings (plan precondition 3, research R8, quickstart §1 and §5). On `BASE`, in a checkout with no workspace `node_modules` (before any `pnpm install`), run `node .github/scripts/locked-fetch.mjs yaml ajv`, then write the output to a file outside the checkout, so the scan does not see its own output file: `out="$(mktemp -d)/base-hygiene.txt"; node tooling/speckit/bin/sync-check.mjs > "$out" 2>&1; node scripts/check-hygiene.mjs >> "$out" 2>&1; echo "exit $?" >> "$out"`. Then `mkdir -p FEATURE/evidence` and copy it to `FEATURE/evidence/base-hygiene.txt`. Each `FINDING [rule] file:line: message` line is one base finding (the operator-id findings until triage 011 is on `main`). Redact the file with `tooling/speckit/bin/redact-sandbox-paths.sh --in-place FEATURE/evidence/base-hygiene.txt` and commit it alone (`docs(005-rust-crate-rename): record base hygiene findings`, signed off). Prerequisites: T003. Paths: adds `FEATURE/evidence/base-hygiene.txt`.
- [X] T005 Measure the story runner on `BASE` as red.sh and tdd-check run it after mission 014, setup included. From the repository root, run the worktree runner the story scripts use: `bash -c 'source .specify/extensions/story/scripts/common.sh; STORY_TEST_SUITES=node story_run_tests_at "$1" "$2" ""' _ <BASE sha> "$(mktemp -d)/t005.log"` (a detached worktree of `BASE`, the configured `setup_command`, then `test_command`; the function prints the exit code, writes the redacted log and removes its worktree). If 014 changed the function's name or arguments, call it as 014's `red.sh` does. Record: (a) the exit code; (b) that `scripts/hygiene/hygiene.test.mjs` and `scripts/gate-proof/gate-proof.test.mjs` ran and passed, with no `SKIPPED` line and no exit 2 for an unresolved `yaml`; (c) from T002's reading, that `gates/plants/hygiene/plant.json` and `gates/plants/rust/plant.json` are classified under the Node suite. If (b) or (c) fails, phase 4's red cannot be recorded by `red.sh` and phases 1 and 4 would fail as `uncovered`: stop and return to the operator. Report the result for T006; it is not committed. Prerequisites: T003. Paths: none changed.
- [X] T006 Confirm the operator's decisions on tdd-check's two blind checks (analysis Q2, Q3 and Q5 (a), given before tasks start; see "TDD layout" and "Notes") still rest on what T002 and T005 found: (a) phase 1: check 2 cannot see the moved tests; the operator accepts its result at gate "phase 1", with check 1 (T009), the gate-proof anchor test and the T018 rename-detection evidence standing in; (b) phase 4: the red commit in `scripts/hygiene/hygiene.test.mjs` is kept and recorded by `red.sh` (possible because `yaml` resolves in the story worktree, T005 (b)); check 2 is structurally blind and the operator accepts it at gate "phase 4"; no `tdd-exempt.md`, and plan.md's Constitution Check VIII row stands. Each acceptance is made by the operator with `.specify/extensions/story/scripts/accept.sh N` (N = 1 or 4), offered after the first review round of that phase when the only blocking item is that accepted check 2 (`verdict.sh` rejects an approved review while tdd-check fails). The implementer never runs `accept.sh` (it needs the operator id) and records neither acceptance; the evidence reports tdd-check's status and problem text verbatim, never as passed. The landing pass folds phases 1 and 4 citing these acceptances, since the history fold otherwise needs tdd-check `pass`. If T005 contradicts either premise, stop: the case returns to the operator. Prerequisites: T002, T005. Paths: none changed.

**Checkpoint**: preconditions met (mission 014 with the amended scope included), base findings committed, the
premises of the operator's check-2 decisions confirmed. Phase 1 may start.

---

## Phase 1: Packages and paths (US1)

**Goal**: The four packages carry the `studio-` names at their paths, the crate directories have moved, and the
library paths, lock file, plants and hygiene code-file list follow (FR-001, FR-002, FR-008 paths).

**Independent Test**: `cargo metadata` lists exactly `studio-core studio-dashboard studio-desktop studio-stub` at the
four paths, and the rust gate passes (US1 scenarios 1–3).

### Red

- [X] T007 [US1] Run `.specify/extensions/story/scripts/base.sh 1` (records `FEATURE/reviews/phase-1/base.sha`). No scaffold in this phase (see "TDD layout").
- [X] T008 [US1] In `crates/kitty-core/tests/workspace.rs` (old path; it exists on base), change `EXPECTED` to `studio-core`, `studio-dashboard`, `studio-desktop`, `studio-stub` and `MANIFESTS` to `crates/studio-core/Cargo.toml`, `apps/dashboard/server/Cargo.toml`, `apps/desktop/src-tauri/Cargo.toml`, `crates/studio-stub/Cargo.toml` (data-model.md Workspace member.package, Workspace member.path). Serves FR-001, FR-002 and US1-1.
- [X] T009 [US1] Commit T008 alone (`test(005-rust-crate-rename): phase 1 red — packages and paths`, signed off). Run `.specify/extensions/story/scripts/red.sh 1 phase`: it must report `"tests_only": true, "red": true, "exit_code": 1`. `FEATURE/reviews/phase-1/red-phase.log` shows the workspace test failing on the package names and manifest paths, and no compile error.

### Green

- [X] T010 [US1] Move the crates: `git mv crates/kitty-core crates/studio-core`, `git mv crates/kitty-stub crates/studio-stub`, `git mv crates/studio-core/src/bin/kitty-fake-service.rs crates/studio-core/src/bin/studio-fake-service.rs`. Set the root `Cargo.toml` `members` to `crates/studio-core`, `crates/studio-stub`, `apps/desktop/src-tauri`, `apps/dashboard/server` (FR-001).
- [X] T011 [US1] Rename the packages (data-model.md Workspace member.package, Workspace member.library). In `crates/studio-core/Cargo.toml`: `name = "studio-core"`, dev-dependency `studio-stub = { path = "../studio-stub" }`, and the fake service's `[[bin]] path = "src/bin/studio-fake-service.rs"` (its `name` stays until phase 2). In `crates/studio-stub/Cargo.toml`: `name = "studio-stub"`, dev-dependency `studio-core = { path = "../studio-core" }` (the `[[bin]] name` stays until phase 2). `apps/desktop/src-tauri/Cargo.toml`: `name = "studio-desktop"`. `apps/dashboard/server/Cargo.toml`: `name = "studio-dashboard"` (FR-002).
- [X] T012 [US1] Change the library paths `kitty_core` → `studio_core` and `kitty_stub` → `studio_stub` (`use` lines and inline paths) in `crates/studio-core/src/bin/studio-fake-service.rs`, `crates/studio-stub/src/main.rs`, every file under `crates/studio-core/tests/` (including `common/mod.rs`, `contract_check.rs`, `latency.rs`, `discovery.rs`) and `crates/studio-stub/tests/`, and any inline `#[cfg(test)]` module under `crates/studio-*/src/` (FR-002, US1-3).
- [X] T013 [US1] Regenerate the lock file with `cargo update --workspace --offline` (research R3). Accept when `git diff Cargo.lock` changes only the four workspace package entries and the dependency lists that name them, and `cargo build --workspace --frozen` succeeds.
- [X] T014 [P] [US3] Retarget the plants (FR-008). In `gates/plants/rust/plant.json`, the three targets become `crates/studio-core/src/lib.rs` (twice) and `crates/studio-core/tests/plant_test_rust.rs`. In `gates/plants/hygiene/plant.json`, the caret-pin leg's target becomes `crates/studio-core/Cargo.toml`. Every edit anchor must still occur exactly once in its moved target (`scripts/gate-proof/gate-proof.test.mjs`, "every committed edit-overlay anchor occurs exactly once").
- [X] T015 [P] [US3] In `scripts/hygiene/legacy-refs.mjs`, change the `CODE_FILES` entries under `crates/kitty-core/` and `crates/kitty-stub/` to `crates/studio-core/src/discovery.rs`, `crates/studio-core/src/forward.rs`, `crates/studio-core/tests/workspace.rs` and `crates/studio-stub/src/main.rs`, keeping the list's order. Leave `LEGACY` untouched (FR-010 item 3). `scripts/hygiene/legacy-refs.test.mjs` ("the code-file list names files that exist") passes (US3-2).
- [X] T016 [US1] Check rename detection (research R2): `git diff --find-renames --name-status "$(cat FEATURE/reviews/phase-1/base.sha)" HEAD -- crates` lists every file under `crates/kitty-*` as `R` to its `crates/studio-*` path, and none as `D` or `A`.
- [X] T017 [US1] Commit the green with T007–T016 ticked (`feat(005-rust-crate-rename): phase 1 — packages and paths`, signed off).

### Evidence

- [X] T018 [US1] Run the phase-1 checks on the phase head and write their output to `FEATURE/evidence/phase-1.txt`:
  - `cargo metadata --no-deps --format-version 1 | node -e '…'` (quickstart §2), which must print `studio-core studio-dashboard studio-desktop studio-stub`;
  - `cargo fmt --all --check && cargo clippy --workspace --all-targets --frozen -- -D warnings && cargo test --workspace --frozen`;
  - in a checkout without workspace `node_modules`, after `node .github/scripts/locked-fetch.mjs yaml ajv`: `node --test scripts/hygiene/legacy-refs.test.mjs scripts/gate-proof/gate-proof.test.mjs` and `node tooling/speckit/bin/sync-check.mjs; node scripts/check-hygiene.mjs`, whose `FINDING` lines add nothing beyond `FEATURE/evidence/base-hygiene.txt`;
  - the T016 rename listing;
  - `.specify/extensions/story/scripts/tdd-check.sh 1`: its status and, if check 2 fails, its problem text, both quoted verbatim. A check-2 failure ("final tests pass against base") is reported as failed, never as passed; the evidence states that the operator accepts it at gate "phase 1" with `.specify/extensions/story/scripts/accept.sh 1`, offered after the first phase-1 review round when this check 2 is the only blocking item (analysis Q2, Q5 (a), see "Notes"; the implementer does not run `accept.sh`), and names what stands in: check 1 (T009, the workspace test red on the old names), the gate-proof anchor test in `scripts/gate-proof/gate-proof.test.mjs` (above) and the T016 rename listing (above). If check 2 is red only through the anchor test, the evidence says so: it is still blind to the moved tests.
- [X] T019 [US1] Redact with `tooling/speckit/bin/redact-sandbox-paths.sh --in-place FEATURE/evidence/phase-1.txt`, then commit it (`docs(005-rust-crate-rename): phase 1 evidence`, signed off).

**Checkpoint**: The workspace is `studio-*` (US1 scenarios 1–3). The owned names are still old.

---

## Phase 2: Owned names (US2)

**Goal**: The binaries, environment variables, headers, default directory, thread and temp prefixes, fake-service
files and stderr prefixes carry the new names, with no alias (FR-003 to FR-006a).

**Independent Test**: The rust gate passes. The old-name tests show that an old header, the old directory and the old
variable each have no effect (US2 scenarios 1–5).

### Scaffold

- [X] T020 [US2] Run `.specify/extensions/story/scripts/base.sh 2`. Scaffold commit, with no test file: in `crates/studio-core/Cargo.toml`, the fake service's `[[bin]] name = "studio-fake-service"`; in `crates/studio-stub/Cargo.toml`, `[[bin]] name = "studio-stub"`. Nothing else. Commit (`chore(005-rust-crate-rename): phase 2 scaffold`, signed off) and run `.specify/extensions/story/scripts/scaffold.sh 2`, which must report `"recorded": true`. This is needed because the red tests use `env!("CARGO_BIN_EXE_studio-…")`, which does not compile without these targets (exit 2, which `red.sh` does not record). The data-model.md consistency rule still holds in substance: at the scaffold commit the old tests do not compile, so the process-name needle cannot pass vacuously; from the red commit on, the binary name and the needle agree, and the scenario and count file names follow in the green (T028).

### Red (test files only, one commit)

- [X] T021 [P] [US2] Switch the existing tests in `crates/studio-core/tests/` to the new names (data-model.md Crate-owned name rows):
  - `CARGO_BIN_EXE_studio-fake-service` in `host_exit.rs:17`, `status_mapping.rs:21` and `supervision.rs:35`;
  - the scenario file `studio-fake-service.json` in `common/mod.rs:554`, `reads.rs:103` and `supervision.rs:265`;
  - the count file `studio-fake-service.count` in `status_mapping.rs:559` and `:566`;
  - the process-name needle `studio-fake-service` in `common/mod.rs:656` and `supervision.rs:356` and `:382`;
  - `HOST_ROOT_VAR = "STUDIO_SUPERVISION_TEST_HOST_ROOT"` in `supervision.rs:1559`;
  - the temp prefix `studio-core-{label}-…` in `common/mod.rs:527`;
  - the claim directory `studio-core-test-ports` in `common/claims.rs:37`.

  Serves FR-003, FR-004, FR-006a and US2-5.
- [X] T022 [P] [US2] Switch the existing tests in `crates/studio-stub/tests/` to the new names (data-model.md Crate-owned name rows):
  - `CARGO_BIN_EXE_studio-stub` in `binary.rs`, `openapi.rs`, `select.rs`, `supervised.rs:20` and `upstream_flags.rs`;
  - the usage text `usage: studio-stub` in `binary.rs:231`, `select.rs:388` and `upstream_flags.rs:264` (verify-1 note);
  - the argv0 match `ends_with("studio-stub")` in `supervised.rs:105`;
  - the headers `x-studio-stub-example` and `x-studio-stub-fixture` in `events.rs:162`, `guard.rs:151` and `:158`, `routes.rs` (lines 54, 191, 208, 228, 229, 247, 415) and `select.rs:82` and `:96`;
  - the default directory `.studio-stub` in `upstream_flags.rs:20`;
  - the temp prefixes `studio-stub-…` in `binary.rs:332`, `openapi.rs:149`, `select.rs:195`, `supervised.rs:69` and `upstream_flags.rs:36` (`studio-stub-{tag}`, verify-1 note);
  - the `.expect("… starts")` and `.expect("… runs")` messages.

  Serves FR-003, FR-005, FR-006, FR-006a and US2-1.
- [X] T023 [US2] Add the old-header test to `crates/studio-stub/tests/select.rs` (US2-2, research R6, FR-005). A `GET /api/v1/project` with only the old example header (name assembled from parts) set to a non-default vendored example of `Project` (for example `Project.all-null`) answers byte-identically to the same read with no selection header. So does one with only the old fixture header set to `projectEmpty`. As a positive control in the same test, the new header with each of the same values gives a body that differs from the default `Project.example`.
- [X] T024 [US2] Add the default-directory test to `crates/studio-stub/tests/binary.rs` (US2-3, research R6, FR-006). A project root holding only `<root>/.kitty-stub/fixtures` (directory name assembled with `format!(".{}-stub", "kitty")`, with a distinguishable fixture), started with `--mission-status.project-root=<root>` and no `--fixtures`, does not serve that fixture. A root holding `<root>/.studio-stub/fixtures` with the same fixture serves it. The temp directories use the `studio-stub-` prefix.
- [X] T025 [P] [US2] Add the US2-4 child-process test to `crates/studio-core/tests/discovery.rs` (research R6, FR-004; data-model.md Crate-owned name "Environment variable" row and State rule). The test re-runs `std::env::current_exe()` filtered to a helper test, with `env_clear()`, an absolute `PATH` to a temp directory holding no `mission-status-api`, and an explicit environment (the re-exec pattern `supervision.rs` uses for `HOST_ROOT_VAR`). The helper calls `DefaultDiscovery::from_process(None, DEFAULT_BINARY_NAME.into()).locate()` and reports the result. Case 1: only `STUDIO_MISSION_STATUS_SERVICE` set to an executable file, so the result is that path. Case 2: only the old variable (name assembled from parts) set to an executable file, so the result is `NotFound` from the `PATH` step. The test process's own environment is never changed, which keeps the file's "no test touches the process environment" rule.
- [X] T026 [US2] Commit T021–T025 alone (`test(005-rust-crate-rename): phase 2 red — owned names`, signed off). Run `.specify/extensions/story/scripts/red.sh 2 phase`: it must report `"tests_only": true, "red": true, "exit_code": 1`. In `FEATURE/reviews/phase-2/red-phase.log`, every new or changed test fails because a name is still old (header, directory, variable, scenario or count file, usage, stderr), not because of a compile error or a hang. Each fake-service wait is bounded.

### Green

- [X] T027 [P] [US2] In `crates/studio-stub/src/lib.rs`, set `FIXTURE_HEADER = "x-studio-stub-fixture"` and `EXAMPLE_HEADER = "x-studio-stub-example"` (lines 45–46) and the accept-retry stderr prefix `studio-stub:` (line 352). In `crates/studio-stub/src/main.rs`, set the default directory `.studio-stub` (line 114), `USAGE` to `usage: studio-stub …` (line 27) and the stderr prefixes `studio-stub:` (lines 178–212). In `crates/studio-stub/Cargo.toml`, the comment at line 24 names `CARGO_BIN_EXE_studio-stub`. No alias and no fallback (FR-005, FR-006; data-model.md Crate-owned name rows for the HTTP headers, Default directory, Stub usage text and Stderr prefix).
- [X] T028 [P] [US2] In `crates/studio-core/src/bin/studio-fake-service.rs`: the scenario file `studio-fake-service.json` (line 83), the count file `studio-fake-service.count` (line 102), the usage lines (66, 79), the stdout line `studio-fake-service: mode …` (147) and the module doc (lines 1–4). FR-003; data-model.md Crate-owned name rows for the Fake-service scenario file, count file, and usage and stdout.
- [X] T029 [P] [US2] In `crates/studio-core/src/discovery.rs`: `SERVICE_VAR = "STUDIO_MISSION_STATUS_SERVICE"` (line 27). The module doc's step 2 names the new variable and states, in the fragment wording of contracts/names.md §1 (no checked name), that an old `KITTY_`-prefixed service variable alone is ignored and the `PATH` search for `mission-status-api` applies (FR-004, operator decision PLAN-SECURITY-1-003 (a)).
- [X] T030 [P] [US2] In `crates/studio-core/src/routes.rs:55`, the stderr prefix becomes `studio-core:`. In `crates/studio-core/src/supervisor/spawner.rs:27`, the thread name becomes `studio-core-spawner` (FR-006a; data-model.md Crate-owned name rows for the Thread name and Stderr prefix).
- [X] T031 [US2] Re-run T016's rename check for the whole branch (`BASE..HEAD`): every moved file is still `R`. Then commit the green with T020–T031 ticked (`feat(005-rust-crate-rename): phase 2 — owned names`, signed off).

### Evidence

- [X] T032 [US2] Run the phase-2 checks on the phase head and write their output to `FEATURE/evidence/phase-2.txt`:
  - `cargo fmt --all --check && cargo clippy --workspace --all-targets --frozen -- -D warnings && cargo test --workspace --frozen`;
  - `cargo test --workspace --frozen -- --list` on the phase-2 base and head: every base test is present (renamed where needed), and the only additions are T023–T025;
  - `git grep -nE '#\[ignore' -- crates` shows no new entry;
  - `node tooling/speckit/bin/sync-check.mjs; node scripts/check-hygiene.mjs` (as CI runs it: locked fetch, no `pnpm install`), with no finding beyond `FEATURE/evidence/base-hygiene.txt`;
  - `.specify/extensions/story/scripts/tdd-check.sh 2`: status `pass`, check 2 a build failure (the uncoded `env!("CARGO_BIN_EXE_studio-*")` error) counted red, check 3 an assertion red. `pass` is expected only with mission 014's amendment 4 in place (T002 (iii), analysis Q4 (a)); without it, report the status verbatim and stop: the case returns to the operator;
  - a note for the phase-2 review (analysis C2): the renames of the spawner thread name (FR-006a), the `studio-stub:`/`studio-core:` stderr prefixes and the fake service's usage and stdout lines have no phase-2 red, because no existing test asserts them and FR-007 adds none; they are guarded against regression by the FR-012 tree test (T041) from phase 3 on.
- [X] T033 [US2] Redact with `tooling/speckit/bin/redact-sandbox-paths.sh --in-place FEATURE/evidence/phase-2.txt`, then commit it (`docs(005-rust-crate-rename): phase 2 evidence`, signed off).

**Checkpoint**: Every owned name is new, and the old ones have no effect (US2 scenarios 1–5).

---

## Phase 3: The FR-012 check and the sweep (US1-4, US3-4, US4)

**Goal**: A hygiene check rejects every checked name outside the FR-010 exclusions and the FR-013 forms, and the
repository holds none: README, docs, comments, scripts and shell support files are swept (FR-009 to FR-013).

**Independent Test**: In the hygiene job's setup (no workspace `node_modules`), `pnpm test:scripts 2>&1 | grep -n
'crate-names'` shows the crate-names tests failing on the red commit and passing on the green. The tree test and
`node scripts/check-hygiene.mjs` report no `[old-crate-name]` finding.

### Scaffold

- [X] T034 [US3] Run `.specify/extensions/story/scripts/base.sh 3`.
- [X] T035 [US3] Scaffold commit, with no test file. It adds `scripts/hygiene/crate-names.mjs`, which imports Node built-ins only and exports `CHECKED`, `ALLOWED` and `EXCLUDED` as empty frozen arrays and `crateNameFindings(file, text)` returning `[]`; nothing calls it. It also adds `void import('./crate-names.test.mjs');` to `scripts/hygiene/index.js`. Commit (`chore(005-rust-crate-rename): phase 3 scaffold`, signed off) and run `.specify/extensions/story/scripts/scaffold.sh 3`, which must report `"recorded": true`. The `index.js` import goes in the scaffold (plan.md phase 3, research R5) because `red.sh` refuses a red commit that changes a file outside `test_pathspec`, and `index.js` is not a test file. `pnpm test:scripts` reports the missing test file on the scaffold commit only. Prerequisites: T034. Paths: adds `scripts/hygiene/crate-names.mjs`; modifies `scripts/hygiene/index.js`.

### Red (test files only, one commit)

Every test is in `scripts/hygiene/crate-names.test.mjs`, imports only Node built-ins and `./crate-names.mjs`, and has
a title starting with `crate-names:`, so quickstart §5's `grep -n 'crate-names'` finds it in `pnpm test:scripts` output
(verify-1 note). Every checked name in the file is assembled from parts.

- [X] T036 [US3] Matcher cases, `crate-names: groups …` (research R4; data-model.md Checked name.group, Checked name.pattern, Checked name.exception):
  - group A with each separator (`-`, `_`, spaces and tabs, one LF, one CRLF: `kitty\r\ncore`, `kitty \r\n core`) and each suffix (`core`, `stub`, `fake`, followed by anything, for example `-test-ports`, `.kitty-stub`, `X-Kitty-Stub-Example`), case-insensitive, all matched;
  - two line breaks between the words not matched;
  - `kitty` preceded by a letter or a digit not matched;
  - group B, both variables, matched case-sensitively (a lowercased variable is not a group B match);
  - group C with `desktop` and `dashboard` (`kitty-desktop`, "Kitty Desktop", "kitty dashboard"), matched;
  - the `spec` exception: "Spec Kitty core" and "spec-kitty-dashboard" not reported, "Spec  \n\n Kitty core" reported.

  Serves FR-012.
- [X] T037 [US1] Allowed-form cases, `crate-names: allowed forms …` (research R4 `ALLOWED`; data-model.md AllowedForm):
  - (a) the record path alone, and with a path below it, pass;
  - (a) the record path followed by `-`, `_` or `.` and a name, by a `..` segment that leads to a checked name, or preceded by a path character, is reported;
  - (a) **a full stop directly after the bare record path** (`… see <record path>.`) is reported (verify-1 note on PLAN-SECURITY-1-001);
  - (b) "the kitty-core mission" with spaces, tabs, an LF and a CRLF break passes;
  - (b) "the kitty-core missions", "bathe kitty-core mission" and "the mission-shell and kitty-core missions" are reported;
  - the exact README note text of contracts/names.md §1 yields no finding, as written and with CRLF line ends.

  Serves FR-011 and FR-013.
- [X] T038 [US3] Exclusion cases, `crate-names: exclusions …`, one per FR-010 item with its scope (research R4 `EXCLUDED`; data-model.md Exclusion.scope):
  - item 1: `kitty-specs/`, `.kittify/` and `vendor/` paths not reported;
  - item 2: `specs/`, `ops/` and `triage/` paths not reported;
  - item 3: a name inside `LEGACY` of `scripts/hygiene/legacy-refs.mjs` is not reported, one outside it is;
  - item 4: `kitty-desktop` on the four anchored lines of `scripts/hygiene/rules.mjs` and `scripts/hygiene/hygiene.test.mjs` is not reported; elsewhere in those files, or another checked name on those lines, it is;
  - item 5: in `packages/mission-ui/`, group C is not reported and groups A and B are;
  - item 6: in `packages/mission-shell/src/ui/copy.ts`, `…/test/shell/banners.test.ts` and `…/README.md`, the exact lowercase `kitty desktop` and `kitty dashboard` are not reported, while "Kitty Desktop" and group A are;
  - item 7: `scripts/hygiene/crate-names.mjs` and `crate-names.test.mjs` are not reported; in `gates/plants/hygiene/plant.json`, only the leg object holding `expectFailPattern` `[old-crate-name] plant-hygiene-crate-name.txt` is excluded, and a name in another leg (for example the caret-pin leg) is reported;
  - a path not on the list (for example `README.md`, `docs/ci.md`) is reported.

  Serves FR-010 and US3-4.
- [X] T039 [US3] Finding-shape cases, `crate-names: finding …` (data-model.md Finding.rule, Finding.file, Finding.line, Finding.message):
  - each finding is `{ rule: 'old-crate-name', file, line, message: 'old crate-owned name (value withheld)' }`;
  - `line` is the 1-based line of `kitty` for a match wrapped across a line break;
  - the message and every other field never contain the matched text.

  Serves FR-012.
- [X] T040 [US3] Runner cases, `crate-names: runner …` (research R5, contracts/names.md §2, PLAN-FRONTEND-1-001). Each spawns `node scripts/check-hygiene.mjs` (the repository's runner, by its path from the test file) against a temporary git repository holding an assembled checked name in a committed text file:
  - `--scan-dir <dir>` and `--scan-dir <dir> --record <file>` (the form gate-proof `assemble` uses): no `[old-crate-name]` line in the output;
  - the default mode, `--root <temporary repository>` (analysis C1): the output holds an `[old-crate-name]` line naming that file and line, and never the matched text. This case is red on the scaffold (the check is not wired in) and green after T044. It imports `yaml` through the runner, which resolves in the story worktree under mission 014 and in the hygiene job through the locked fetch.
- [X] T041 [US1] Tree test, `crate-names: tree …` (FR-012, SC-001, US1-4). It lists the repository's files as the runner does (`git ls-files -co --exclude-standard` from the repository root), runs `crateNameFindings` on each readable text file, and asserts the result is empty. On failure it prints every `file:line`, never the matched text.
- [X] T042 [US3] Commit T036–T041 alone (`test(005-rust-crate-rename): phase 3 red — old-name check`, signed off). Run `.specify/extensions/story/scripts/red.sh 3 phase`: it must report `"tests_only": true, "red": true, "exit_code": 1`. In a checkout without workspace `node_modules` (locked fetch only), run `pnpm test:scripts 2>&1 | grep -n 'crate-names'` and keep the output, which shows the crate-names tests failing, for T050. Against the no-behaviour scaffold the tree test and the two `--scan-dir` runner cases pass; the matcher, allowed-form, exclusion and finding cases and the default-mode runner case fail.

### Green

- [X] T043 [US3] Implement `scripts/hygiene/crate-names.mjs` per research R4, with Node built-ins only and every name built from parts (data-model.md Checked name.group, Checked name.pattern, Checked name.exception, AllowedForm, Exclusion.scope, Finding.rule, Finding.file, Finding.line, Finding.message):
  - `CHECKED` (groups A–C, line break `\r?\n`, a whole-text scan);
  - the `spec` exception;
  - `ALLOWED` masks (a) and (b), bounded as R4 says, applied before matching;
  - `EXCLUDED`: the closed list of seven entries, each scoped exactly;
  - `crateNameFindings`.

  Serves FR-010, FR-012 and FR-013.
- [X] T044 [US3] In `scripts/check-hygiene.mjs`, call `crateNameFindings` only in the default branch, over the `listFiles(root)` set, beside `configFindings`. Do not call it in `scanFiles` or `scanText`, over `DEFAULT_STATIC`, or for `--storybook-static`, `--scan-dir` or `--record` (research R5; contracts/names.md §2). Findings go through the existing `print`. Commit (`feat(005-rust-crate-rename): phase 3 — old-name check`, signed off). On this commit the matcher, allowed-form, exclusion, finding and runner cases (the default-mode case included) pass. The tree test and `node scripts/check-hygiene.mjs` fail, listing every remaining `FINDING [old-crate-name] <path>:<line>` line; keep that output for T050.
- [X] T045 [P] [US4] Sweep `README.md` (FR-009, FR-011, FR-013; US4 scenarios 1 and 3):
  - line 3: "Ocelle Studio (desktop)";
  - lines 223 and 252–253: Ocelle Studio (desktop) and Ocelle Studio (dashboard);
  - line 226: reword "the mission-shell and kitty-core missions" into an FR-013 form;
  - lines 250–251, 279, 282, 293–307, 320–344, 394, 404–410 and 461: `crates/studio-*`, `studio-stub`, `-p studio-stub`, `X-Studio-Stub-*`, `.studio-stub/fixtures`, "Studio core" (and the `### Studio core` heading with every link to its anchor), `STUDIO_MISSION_STATUS_SERVICE`;
  - the removed-names note, with the exact text of contracts/names.md §1;
  - in "Run the stub as the service", keep the build and start lines in the code block and move the host line into prose that does not read as a command (contracts/names.md §1, SC-005).

  No bare record path is followed directly by a full stop (wrap it in backticks or reword).
- [X] T046 [P] [US4] Sweep the crate docs, comments and test-support strings, with no behaviour change (FR-009, FR-013):
  - in `crates/studio-core/src/`: `lib.rs` (lines 1, 4), `endpoint.rs:6`, `facade.rs` (lines 1, 29), `forward.rs:48`, and `discovery.rs` (leave the FR-013 phrase at line 19 as it is);
  - `crates/studio-stub/src/lib.rs` (lines 1–5) and `crates/studio-stub/src/main.rs` (lines 1, 9);
  - every remaining comment or message in `crates/studio-*/tests/**`.

  "Kitty core"/"Kitty stub" become "Studio core"/"Studio stub", the hosts become Ocelle Studio (desktop) and (dashboard), and each bare `contracts/kitty-core-api.md` citation becomes `kitty-specs/kitty-core-01M50D10/contracts/kitty-core-api.md`.
- [X] T047 [P] [US4] In the host doc comments, change `apps/desktop/src-tauri/src/main.rs:1` to "Ocelle Studio (desktop) placeholder: …" and `apps/dashboard/server/src/main.rs:1` to "Ocelle Studio (dashboard) placeholder: …" (FR-009, US4-3).
- [X] T048 [P] [US4] Sweep the scripts and shell support files (FR-009, FR-013):
  - `.gitattributes:29` names `studio-stub`;
  - `scripts/contract/generate.mjs:78` names `crates/studio-stub`;
  - `packages/mission-shell/src/client/fixture.ts:48` names `X-Studio-Stub-Example`;
  - in `packages/mission-shell/README.md`, line 3 names Ocelle Studio (desktop) and Ocelle Studio (dashboard); line 186's `` `kitty-core` `` becomes `` `studio-core` `` (keep "the kitty-core mission"); line 228's `` `kitty-core` `` becomes `` `studio-core` ``;
  - leave line 85, `packages/mission-shell/src/ui/copy.ts`, `packages/mission-shell/test/shell/banners.test.ts` and `packages/mission-ui/**` group C untouched (FR-010 items 5, 6).
- [X] T049 [P] [US3] Update the docs:
  - `docs/hygiene.md` "Rules" gains an `old-crate-name` entry: what it rejects (groups A–C), the whole-text scan across one line break, the `spec` exception, the two FR-013 forms, a pointer to `EXCLUDED` in `scripts/hygiene/crate-names.mjs`, and that it runs in the default scan only;
  - the hygiene row of `docs/ci.md` (line 18) names the check;
  - confirm `git grep -n -i kitty docs/ci.md` shows no checked name, so the `docs/ci.md` rename edit is a no-op after op 004.

  Serves FR-012.
- [X] T050 [US1] Confirm the sweep is complete and the exclusions are untouched (US1-4, SC-001, FR-010):
  - the tree test passes, and `node scripts/check-hygiene.mjs` prints no `[old-crate-name]` line;
  - with `B3=$(cat FEATURE/reviews/phase-3/base.sha)`: `git diff --quiet "$B3" HEAD -- kitty-specs .kittify vendor ops triage packages/mission-shell/src/ui/copy.ts packages/mission-shell/test/shell/banners.test.ts`, and `git diff --name-only "$B3" HEAD -- specs | grep -v '^specs/005-rust-crate-rename/'` is empty;
  - `git diff "$B3" HEAD -- scripts/hygiene/legacy-refs.mjs scripts/hygiene/rules.mjs scripts/hygiene/hygiene.test.mjs` touches neither the `LEGACY` block nor the four anchored lines.

  Commit the sweep with T034–T050 ticked (`feat(005-rust-crate-rename): phase 3 — sweep to studio names`, signed off).

### Evidence

- [X] T051 [US3] Run the phase-3 checks on the phase head, in a checkout without workspace `node_modules` (after `node .github/scripts/locked-fetch.mjs yaml ajv`, before any `pnpm install`, quickstart §5), and write their output to `FEATURE/evidence/phase-3.txt`:
  - `pnpm hygiene && pnpm test:scripts && pnpm test:terminology`: no finding beyond `FEATURE/evidence/base-hygiene.txt`, and no `[old-crate-name]` line;
  - `pnpm test:scripts 2>&1 | grep -n 'crate-names'`: the crate-names tests pass;
  - the T042 red output and the T044 tree-test output;
  - `cargo fmt --all --check && cargo clippy --workspace --all-targets --frozen -- -D warnings && cargo test --workspace --frozen`;
  - `.specify/extensions/story/scripts/tdd-check.sh 3`: status `pass`, check 2 an `ERR_MODULE_NOT_FOUND` counted red, check 3 an assertion red.
- [X] T052 [US3] Redact with `tooling/speckit/bin/redact-sandbox-paths.sh --in-place FEATURE/evidence/phase-3.txt`, then commit it (`docs(005-rust-crate-rename): phase 3 evidence`, signed off).

**Checkpoint**: The check is in the hygiene gate and the tree is clean (SC-001, US1-4, US4).

---

## Phase 4: Plant leg and proof (US3)

**Goal**: The hygiene plant proves the new check, every rust and hygiene plant still turns its gate red, and the
mission's acceptance evidence is recorded (FR-008, FR-012 plant leg, SC-002 to SC-005). No production code changes.

**Independent Test**: `node scripts/gate-proof.mjs local --only hygiene` and `--only rust`: every leg is red under its
plant and the tree is green. The new leg fails with `[old-crate-name] plant-hygiene-crate-name.txt`.

### Red

- [X] T053 [US3] Run `.specify/extensions/story/scripts/base.sh 4`. No scaffold and no `tdd-exempt.md` in this phase (analysis Q3 (a), T006 (b)). Prerequisites: T052. Paths: none changed besides what `base.sh` records.
- [X] T054 [US3] In `scripts/hygiene/hygiene.test.mjs`, test "the plant descriptor names the unique label and commits no token literal": append `'[old-crate-name] plant-hygiene-crate-name.txt'` as the last entry of the expected `expectFailPattern` list (after the SECURITY.md entry); add the new leg, at the next index after the current last leg of `gates/plants/hygiene/plant.json` (29 with plant.json at 29 legs, indices 0–28), to the "every generated plant writes exactly its target" loop, so that with 29 legs it reads `[...plants.slice(7, 14), ...plants.slice(15, 17), plants[29]]`; and raise `assert.equal(plants.length, 29)` by one (to 30 with plant.json at 29 legs). Count the legs in plant.json when the task runs rather than trusting these numbers. Legs 21–28 keep their own assertions (the in-place edit, invalid-entry, hook-file and workspace-key/flag/variable checks; legs 27 and 28 are covered by the `expectFailPattern` list only) (research R7; data-model.md Gate plant leg.target, Gate plant leg.expectFailPattern). Leave untouched the allow-list test's `kitty-desktop` comment and loop ("only the three folders of the upstream example: kitty-desktop, ocelle-console and archive", FR-010 item 4). Commit alone (`test(005-rust-crate-rename): phase 4 red — old-name plant leg`, signed off). Run `.specify/extensions/story/scripts/red.sh 4 phase`: it must report `"tests_only": true, "red": true, "exit_code": 1`. `yaml` resolves in the story worktree under mission 014 (T005 (b)); `red-phase.log` shows the descriptor test failing on the missing leg, with no `SKIPPED` line and no exit 2. If the red is not recorded, stop and return to the operator rather than writing a `tdd-exempt.md`. Prerequisites: T053. Paths: modifies `scripts/hygiene/hygiene.test.mjs`.

### Green

- [X] T055 [US3] Append one leg at the end of `gates/plants/hygiene/plant.json` (the next index after the current last leg, 29 with plant.json at 29 legs; it must be the index T054 asserts), following research R7 and the shape of the existing generated legs (data-model.md Gate plant leg):
  - `gate: "hygiene"`;
  - the same `ciCommand` as the other legs;
  - `expectFailPattern: "[old-crate-name] plant-hygiene-crate-name.txt"`;
  - one overlay: target `plant-hygiene-crate-name.txt`, a `generated` description, and the generator `node -e "require('fs').writeFileSync('plant-hygiene-crate-name.txt','uses '+'kitty'+'-core'+'\n')"`.

  No checked name is committed. Commit (`feat(005-rust-crate-rename): phase 4 — old-name plant leg`, signed off).

### Proof and evidence (quickstart §1–§8)

- [X] T056 [P] [US3] Prove the plants on the committed head (FR-008, FR-012, SC-003, US3 scenarios 1 and 4): `node scripts/gate-proof.mjs local --only hygiene > FEATURE/evidence/plant-proof-hygiene.txt 2>&1` and `node scripts/gate-proof.mjs local --only rust > FEATURE/evidence/plant-proof-rust.txt 2>&1`. Every leg must be red under its plant and the unplanted tree green; the new leg fails with `[old-crate-name] plant-hygiene-crate-name.txt`. Never run `gate-proof.mjs leg` in the checkout.
- [X] T057 [P] [US1] Show the tests kept (SC-002, quickstart §3) in `FEATURE/evidence/tests-kept.txt`:
  - `cargo test --workspace --frozen -- --list` on `BASE` and on HEAD (names only), with old names mapped to new ones per data-model.md;
  - every `BASE` test is present on HEAD, and the only additions are T023–T025;
  - `git diff BASE HEAD -- crates | grep -E '^\+.*#\[ignore'` is empty;
  - for the Node test file the mission changes (analysis L1): `node --test scripts/hygiene/hygiene.test.mjs` on `BASE` and on HEAD, in a checkout with no workspace `node_modules` after `node .github/scripts/locked-fetch.mjs yaml ajv`, reports the same number of tests, all passing, with no skip or todo; the only new Node test file is `scripts/hygiene/crate-names.test.mjs` (quickstart §3).
- [X] T058 [P] [US4] Show the untouched trees and rename detection (SC-004, research R2, quickstart §6) in `FEATURE/evidence/history-and-untouched.txt`:
  - `git diff --quiet BASE HEAD -- kitty-specs .kittify vendor && echo unchanged`;
  - `git diff --find-renames --name-status BASE HEAD -- crates | grep -v '^R'`, which lists only added files (`A`) under `crates/studio-*` (the new tests);
  - `git log --follow --oneline -- crates/studio-core/src/lib.rs | tail -n 3`, which reaches commits from before the move.
- [X] T059 [P] [US4] Run the README stub commands (SC-005, US4-1, quickstart §7) and write `FEATURE/evidence/readme-stub.txt`:
  - run the "Run the stub" commands and the stub lines of "Run the stub as the service" as written, on a clean checkout;
  - substitute `<port>` from the stub's `listening 127.0.0.1:<port>` line, `<name>` with a non-default vendored example of `Project`, `<project-dir>` with a fresh empty directory, and `<repo>` with the checkout root;
  - make every `curl` bounded with `--max-time`; `GET /api/v1/events` counts as answered once it has received its first frame;
  - stop each stub with SIGTERM and record exit 0;
  - `cargo build` and `cargo run` exit 0, and `GET /api/v1/project` answers;
  - record the README host line as "not run until #20: no host reads `STUDIO_MISSION_STATUS_SERVICE` yet; the variable is proved by the US2-4 test in `crates/studio-core/tests/discovery.rs`".
- [X] T060 [P] [US3] Run the full quickstart §2 and §5 checks on HEAD and write `FEATURE/evidence/hygiene-and-rust-head.txt`:
  - the §2 member listing and `cargo fmt --all --check && cargo clippy --workspace --all-targets --frozen -- -D warnings && cargo test --workspace --frozen`;
  - then, in a checkout with no workspace `node_modules` (after `node .github/scripts/locked-fetch.mjs yaml ajv`, before any `pnpm install`), `pnpm hygiene && pnpm test:scripts && pnpm test:terminology` and `pnpm test:scripts 2>&1 | grep -n 'crate-names'`;
  - findings: none beyond `FEATURE/evidence/base-hygiene.txt`, and no `[old-crate-name]`.

  Serves SC-001 and SC-006 (pre-landing).
- [X] T061 [US3] Redact every evidence file: `tooling/speckit/bin/redact-sandbox-paths.sh --in-place FEATURE/evidence/*.txt`. Then run `node scripts/check-hygiene.mjs`; its acceptance is no finding beyond the base findings and no `[old-crate-name]` finding. Commit (`docs(005-rust-crate-rename): phase 4 evidence`, signed off) with T053–T061 ticked. Run `.specify/extensions/story/scripts/tdd-check.sh 4` and give its status and check-2 problem text verbatim to the phase-4 review: check 1 must hold (the T054 red); a check-2 failure is reported as failed, never as passed, and is the structural blind spot the operator accepts at gate "phase 4" with `.specify/extensions/story/scripts/accept.sh 4`, offered after the first phase-4 review round when this check 2 is the only blocking item (analysis Q3 (a), Q5 (a), see "Notes"). The implementer does not run `accept.sh` (it needs the operator id); the landing pass folds phase 4 citing that acceptance.

**Checkpoint**: Every acceptance check has evidence on a named commit. The mission is ready for review but not for
landing.

---

## Landing gate (after Phase 4; landing, not implementation)

- [x] T062 Before landing, confirm triage 011 (the operator-id hygiene change) is on `origin/main`. Merge `origin/main` into the branch (a merge, never a rebase; signed off). Re-run the tree test and `node scripts/check-hygiene.mjs` on the merged head: a new file from `main` may carry a checked name (plan Risks). Fix any finding test-first as a review fix. Prerequisites: T061 and the landing-pass fold of phases 1 and 4 (see "History fold" below), which runs before this merge.
- [x] T063 On the merged head, run the full hygiene gate as CI does (analysis C3; plan Testing): in a checkout with no workspace `node_modules`, after `node .github/scripts/locked-fetch.mjs yaml ajv`, `node tooling/speckit/bin/sync-check.mjs && pnpm hygiene && pnpm test:scripts && pnpm test:terminology` must exit 0 with no `FINDING` line, and `pnpm test:scripts 2>&1 | grep -n 'crate-names'` shows the crate-names tests passing (SC-006, US3-3, constitution VII). Re-run the rust gate (`cargo fmt --all --check && cargo clippy --workspace --all-targets --frozen -- -D warnings && cargo test --workspace --frozen`). Record both in `FEATURE/evidence/landing-hygiene.txt`, redact it with `tooling/speckit/bin/redact-sandbox-paths.sh --in-place`, and commit it. The operator merges.

**History fold for this mission (analysis U2; see "Notes", Q5)**: the landing pass folds phases 1 and 4 citing the
operator acceptances. The landing fold's range base is always phase 1's `FEATURE/reviews/phase-1/base.sha` (analysis
I4), whether or not phases 2 and 3 were folded per phase (the optional per-phase fold). It replaces the default
"latest remap commit or PR base": the range from the PR base holds the design-time merge commit and T003's merge, and
a later remap commit would leave phase 1 out. Phases 1 and 4 are not folded per phase,
because the per-phase fold needs tdd-check `pass`. The fold's proof, `tdd-check.sh N` for every phase, reports phases
1 and 4 as failed on check 2: that result is the accepted one, and the landing record quotes its status and check-2
problem text verbatim, never as passed, citing `FEATURE/reviews/phase-1/operator-accepted.md` and
`FEATURE/reviews/phase-4/operator-accepted.md`. Phases 2 and 3 must report `pass`. The fold runs before T062's merge
of `origin/main`: `fold-history.sh` refuses a range that holds merge commits or commits already on `main`.

---

## Dependencies & Execution Order

- **Preconditions (T001–T006)** block Phase 1. T001–T003 in order; T004 and T005 after T003; T006 after T002 and
  T005.
- **Phase 1 → Phase 2 → Phase 3 → Phase 4**, strictly (plan Phases; `base.sh` refuses a phase while the previous one is
  incomplete). Phase 2 needs the moved directories and new library names. Phase 3's tree test needs every owned name
  renamed. Phase 4's plant leg needs the check.
- **Within a phase**: base.sh, then the scaffold (phases 2 and 3), then the red commit (tests only), then red.sh,
  then the green tasks, then the evidence.
- **Landing gate (T062–T063)** waits for Phase 4, triage 011 on `main`, and a fully green hygiene gate.

## Task prerequisites and paths

Repository paths each task adds, modifies, renames or has the story scripts write (`FEATURE` = `specs/005-rust-crate-rename`).

| Task | Prerequisites | Paths |
| --- | --- | --- |
| T001 | none | none |
| T002 | T001 | none |
| T003 | T002 | merge commit only (brings `main`'s changes) |
| T004 | T003 | adds `FEATURE/evidence/base-hygiene.txt` |
| T005 | T003 | none |
| T006 | T002, T005 | none |
| T007 | T006 | `FEATURE/reviews/phase-1/base.sha` (written by `base.sh`) |
| T008 | T007 | modifies `crates/kitty-core/tests/workspace.rs` |
| T009 | T008 | `FEATURE/reviews/phase-1/red-phase.log` (written by `red.sh`) |
| T010 | T009 | renames `crates/kitty-core/` → `crates/studio-core/`, `crates/kitty-stub/` → `crates/studio-stub/`, `crates/studio-core/src/bin/kitty-fake-service.rs` → `crates/studio-core/src/bin/studio-fake-service.rs`; modifies `Cargo.toml` |
| T011 | T010 | modifies `crates/studio-core/Cargo.toml`, `crates/studio-stub/Cargo.toml`, `apps/desktop/src-tauri/Cargo.toml`, `apps/dashboard/server/Cargo.toml` |
| T012 | T011 | modifies `crates/studio-core/src/bin/studio-fake-service.rs`, `crates/studio-stub/src/main.rs`, `crates/studio-core/tests/**`, `crates/studio-stub/tests/**`, inline test modules under `crates/studio-*/src/**` |
| T013 | T012 | modifies `Cargo.lock` |
| T014 | T010 | modifies `gates/plants/rust/plant.json`, `gates/plants/hygiene/plant.json` |
| T015 | T010 | modifies `scripts/hygiene/legacy-refs.mjs` |
| T016 | T013, T014, T015 | none |
| T017 | T016 | modifies `FEATURE/tasks.md` (ticks) |
| T018 | T017 | adds `FEATURE/evidence/phase-1.txt` |
| T019 | T018 | modifies `FEATURE/evidence/phase-1.txt` |
| T020 | T019 | modifies `crates/studio-core/Cargo.toml`, `crates/studio-stub/Cargo.toml`; `FEATURE/reviews/phase-2/` (written by `base.sh`, `scaffold.sh`) |
| T021 | T020 | modifies `crates/studio-core/tests/{host_exit,status_mapping,supervision,reads}.rs`, `crates/studio-core/tests/common/{mod,claims}.rs` |
| T022 | T020 | modifies `crates/studio-stub/tests/{binary,openapi,select,supervised,upstream_flags,events,guard,routes}.rs` |
| T023 | T022 | modifies `crates/studio-stub/tests/select.rs` |
| T024 | T022 | modifies `crates/studio-stub/tests/binary.rs` |
| T025 | T020 | modifies `crates/studio-core/tests/discovery.rs` |
| T026 | T021–T025 | `FEATURE/reviews/phase-2/red-phase.log` (written by `red.sh`) |
| T027 | T026 | modifies `crates/studio-stub/src/lib.rs`, `crates/studio-stub/src/main.rs`, `crates/studio-stub/Cargo.toml` |
| T028 | T026 | modifies `crates/studio-core/src/bin/studio-fake-service.rs` |
| T029 | T026 | modifies `crates/studio-core/src/discovery.rs` |
| T030 | T026 | modifies `crates/studio-core/src/routes.rs`, `crates/studio-core/src/supervisor/spawner.rs` |
| T031 | T027–T030 | modifies `FEATURE/tasks.md` (ticks) |
| T032 | T031 | adds `FEATURE/evidence/phase-2.txt` |
| T033 | T032 | modifies `FEATURE/evidence/phase-2.txt` |
| T034 | T033 | `FEATURE/reviews/phase-3/base.sha` (written by `base.sh`) |
| T035 | T034 | adds `scripts/hygiene/crate-names.mjs`; modifies `scripts/hygiene/index.js` |
| T036 | T035 | adds `scripts/hygiene/crate-names.test.mjs` |
| T037–T041 | T036 | modifies `scripts/hygiene/crate-names.test.mjs` |
| T042 | T036–T041 | `FEATURE/reviews/phase-3/red-phase.log` (written by `red.sh`) |
| T043 | T042 | modifies `scripts/hygiene/crate-names.mjs` |
| T044 | T043 | modifies `scripts/check-hygiene.mjs` |
| T045 | T044 | modifies `README.md` |
| T046 | T044 | modifies `crates/studio-core/src/{lib,endpoint,facade,forward,discovery}.rs`, `crates/studio-stub/src/{lib,main}.rs`, comments in `crates/studio-*/tests/**` |
| T047 | T044 | modifies `apps/desktop/src-tauri/src/main.rs`, `apps/dashboard/server/src/main.rs` |
| T048 | T044 | modifies `.gitattributes`, `scripts/contract/generate.mjs`, `packages/mission-shell/src/client/fixture.ts`, `packages/mission-shell/README.md` |
| T049 | T044 | modifies `docs/hygiene.md`, `docs/ci.md` |
| T050 | T045–T049 | modifies `FEATURE/tasks.md` (ticks) |
| T051 | T050 | adds `FEATURE/evidence/phase-3.txt` |
| T052 | T051 | modifies `FEATURE/evidence/phase-3.txt` |
| T053 | T052 | `FEATURE/reviews/phase-4/base.sha` (written by `base.sh`) |
| T054 | T053 | modifies `scripts/hygiene/hygiene.test.mjs`; `FEATURE/reviews/phase-4/red-phase.log` (written by `red.sh`) |
| T055 | T054 | modifies `gates/plants/hygiene/plant.json` |
| T056 | T055 | adds `FEATURE/evidence/plant-proof-hygiene.txt`, `FEATURE/evidence/plant-proof-rust.txt` |
| T057 | T055 | adds `FEATURE/evidence/tests-kept.txt` |
| T058 | T055 | adds `FEATURE/evidence/history-and-untouched.txt` |
| T059 | T055 | adds `FEATURE/evidence/readme-stub.txt` |
| T060 | T055 | adds `FEATURE/evidence/hygiene-and-rust-head.txt` |
| T061 | T056–T060 | modifies `FEATURE/evidence/*.txt`, `FEATURE/tasks.md` (ticks) |
| T062 | T061; the landing-pass fold of phases 1 and 4 | merge commit only; a finding is fixed test-first as a review fix |
| T063 | T062 | adds `FEATURE/evidence/landing-hygiene.txt` |

## Parallel Opportunities

- Phase 1 green: T014 and T015 (plants, `CODE_FILES`) in parallel after T010–T013.
- Phase 2 red: T021, T022 and T025 touch different files and run in parallel; T023 (`select.rs`) and T024
  (`binary.rs`) share files with T022 and follow it. Phase 2 green: T027, T028, T029 and T030 in parallel.
- Phase 3 red: T036–T041 are cases in one file (`crate-names.test.mjs`), so they carry no [P] marker. Phase 3 sweep: T045, T046, T047, T048 and T049 in parallel after T044.
- Phase 4 proof: T056–T060 in parallel after T055. T061 last.

```text
# Phase 2 green, together:
T027 crates/studio-stub/src/{lib.rs,main.rs}, crates/studio-stub/Cargo.toml
T028 crates/studio-core/src/bin/studio-fake-service.rs
T029 crates/studio-core/src/discovery.rs
T030 crates/studio-core/src/routes.rs, crates/studio-core/src/supervisor/spawner.rs

# Phase 3 sweep, together:
T045 README.md
T046 crates/studio-*/src/**, crates/studio-*/tests/** comments
T047 apps/desktop/src-tauri/src/main.rs, apps/dashboard/server/src/main.rs
T048 .gitattributes, scripts/contract/generate.mjs, packages/mission-shell/{src/client/fixture.ts,README.md}
T049 docs/hygiene.md, docs/ci.md
```

## Notes

- **Operator decisions from the cross-artifact analysis** (`analysis-report.md`, questions Q1–Q5; the acceptances are
  recorded with the operator's id at the phase gates, not by the implementer):
  - **Q1 (X1, X2)**: mission 014's scope is amended so that (i) `gates/plants/**` counts as run by the Node suite and
    (ii) a Node `ERR_MODULE_NOT_FOUND` on base counts as red in check 2 when check 3 gives an assertion red, as a
    cargo build failure does. 014 with this scope is plan precondition 4, checked by T002 and measured by T005.
  - **Q2 (X3)**: phase 1's tdd-check check 2 (the moved tests are not workspace members on base) is accepted by the
    operator at gate "phase 1" (see Q5), with check 1 (T009), the gate-proof anchor test and the T018 rename-detection
    evidence standing in. T018 quotes tdd-check's status and problem text verbatim; the result is never reported as
    passed.
  - **Q3 (X4), option (a)**: phase 4 keeps its red commit in `scripts/hygiene/hygiene.test.mjs` (T054), recordable
    because mission 014 makes `yaml` resolve in the story worktrees. Check 2 is structurally blind (every changed file
    is a test file or evidence) and is accepted by the operator at gate "phase 4" (see Q5). No `tdd-exempt.md`; plan.md's
    Constitution Check VIII row stands in substance.
  - **Q4, option (a)**: mission 014 gets scope amendment 4: the uncoded rustc error from
    `env!("CARGO_BIN_EXE_<bin>")` (environment variable not defined; no error code) counts as compile-red in check 2
    when the phase adds that binary, under the same scaffold condition (check 3 gives an assertion red). Phase 2's
    check 2 relies on it; T002 confirms it as part (iii), and T032 expects `pass` only with it in place.
  - **Q5, option (a)**: the acceptances of phase 1's and phase 4's check 2 happen at gate "phase N" through
    `.specify/extensions/story/scripts/accept.sh N`, run by the operator (it needs the operator id; the implementer
    never runs it). It is offered after the first review round of that phase when the only blocking item is that
    accepted check 2, because `verdict.sh` rejects an approved review while tdd-check fails. The landing pass folds
    phases 1 and 4 citing these acceptances, since the history fold otherwise needs tdd-check `pass`.
  - **Folding with the accepted results (analysis U2, I4)**: the landing fold always starts from phase 1's
    `FEATURE/reviews/phase-1/base.sha`, never from the PR base or a later remap commit, whether or not phases 2 and 3
    were folded per phase (see "Landing gate"): the range from the PR base holds the design-time merge commit and
    T003's merge. The landing proof (`tdd-check.sh N` for every phase) reports the failed
    check 2 of phases 1 and 4 verbatim, citing `FEATURE/reviews/phase-N/operator-accepted.md`; it is the accepted
    result, not a new finding. The fold runs before T062 merges `origin/main` (analysis I3), because `fold-history.sh`
    refuses a range that holds merge commits or commits already on `main`.
- **Phase-2 renames with no red (analysis C2)**: the spawner thread name, the stderr prefixes and the fake service's
  usage and stdout lines are guarded by the FR-012 tree test from phase 3 on, not by a phase-2 red; T032 tells the
  phase-2 review.
- **Plant leg index after missions 009/010 (operator decision, tasks-only fix)**: plan.md, research.md R7 and
  data-model.md say "index 18" / "the other 18 legs", written before missions 009/010 grew `gates/plants/hygiene/plant.json`
  to 29 legs; T054 and T055 govern (append at the end, index computed from plant.json).
- **No inline-test exemption**: every red test in this mission is in a crate's `tests/` or a `*.test.mjs` file, so no
  phase records `tdd-exempt.md` (kind `rust-inline`).

## Implementation Strategy

- **MVP**: phases 1 and 2. The hosts (#20, #21) can build on `studio-core` and `studio-stub` with their new outward
  names. The mission does not land at the MVP: FR-012 (phase 3) and its proof (phase 4) are part of the same
  governance-security change.
- **Incremental**: each phase is reviewed on its own (story review per phase) and must leave the rust gate green and
  the hygiene gate with no finding beyond the base.
- **Landing**: only after T062–T063, by the operator.

## Coverage

| Requirement | Tasks |
| --- | --- |
| FR-001 | T008, T010, T016 |
| FR-002 | T008, T011, T012, T013 |
| FR-003 | T020, T021, T022, T028 |
| FR-004 | T021, T025, T029 |
| FR-005 | T022, T023, T027 |
| FR-006 | T022, T024, T027 |
| FR-006a | T021, T022, T030 |
| FR-007 | Rules section; T026, T032, T057 |
| FR-008 | T014, T015, T056 |
| FR-009 | T045, T046, T047, T048 |
| FR-010 | T038, T043, T050 |
| FR-011 | T037, T045 |
| FR-012 | T035–T044, T049, T055, T056 |
| FR-013 | T037, T043, T045, T046 |
| SC-001 | T041, T050, T060 |
| SC-002 | T032, T057 |
| SC-003 | T014, T015, T056 |
| SC-004 | T050, T058 |
| SC-005 | T045, T059 |
| SC-006 | T063 |
