---
phase: 2
round: 1
reviewer: reviewer-renata
verdict: approved
base: 4019ae03d9523c9a57821760e846aa6ddc3d83ad
head: 03981481c97930c1d948ae301a37911b042e98bc
tdd_check: pass
lenses: [security, rust-host, ci-perf, docs-hygiene, frontend]
---

# Phase 2 review, round 1

Lenses: `review-plan.mjs phase 2` gives `security` and `rust-host` (it drops the `ci-perf`, `docs-hygiene` and
`frontend` areas because no phase-2 path matches them); the orchestrator added `ci-perf`, `docs-hygiene` and
`frontend`, so all five were applied. Architect Andy does not apply (`architecture-check.sh required` prints
`{"applicable":false}`). This is the first round of phase 2, so there are no earlier findings or fix notes.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | note | test-quality | rust-host | crates/studio-core/tests/discovery.rs:419 | `discovery_process_for_the_service_variable_test` is a `#[test]` that returns at once without its variable, so it shows up as a passing test with no assertion. T025 calls for this helper, it copies the existing `host_process_for_the_parent_death_test` pattern in `supervision.rs`, and the asserting test is `the_studio_service_variable_is_read_and_the_old_one_is_ignored` (line 479). Evidence section 2 lists it as an addition. | None. |
| R1-02 | note | scope | docs-hygiene | crates/studio-stub/src/lib.rs:5; crates/studio-stub/tests/supervised.rs:63; crates/studio-stub/tests/upstream_flags.rs:18; crates/studio-core/tests/common/mod.rs:547; crates/studio-core/tests/discovery.rs:2 | Doc comments still give the old header, directory, scenario-file and variable names. Some now describe behaviour that phase 2 removed: `lib.rs:5` says the old fixture header wins over the old example header. The FR-009 sweep belongs to phase 3, and the FR-012 tree test (T041) will flag every one of these. | Phase 3 must sweep them. Nothing to change in phase 2. |
| R1-03 | note | test-quality | rust-host | crates/studio-core/src/supervisor/spawner.rs:27; crates/studio-core/src/routes.rs:55; crates/studio-stub/src/main.rs:178; crates/studio-core/src/bin/studio-fake-service.rs:66 | No phase-2 test went red for the renamed spawner thread name, the `studio-core:`/`studio-stub:` stderr prefixes or the fake service's usage and stdout lines. No existing test asserts them, and FR-007 does not allow new ones. tasks.md T032 (analysis C2) and evidence section 7 record this. The source diff for these lines is the plain rename and nothing else. | None. T041 guards them from phase 3. |
| R1-04 | note | test-quality | rust-host | crates/studio-stub/tests/events.rs:159; crates/studio-stub/tests/routes.rs:52, :424 | The red commit wraps three stream-refusal reads in a 5 s `tokio::time::timeout`. Without the bound, an ignored header leaves the default event stream running forever. The assertions are unchanged, and a hang now fails the test, so the tests are stricter. T026 asks for this ("each wait is bounded") and evidence section 8 gives the reason. | None. |
| R1-05 | note | docs-hygiene | docs-hygiene | specs/005-rust-crate-rename/reviews/phase-2/red-phase.log; specs/005-rust-crate-rename/evidence/phase-2.txt | After `redact-sandbox-paths.sh`, the test-binary paths still read `<tmp>/s/<number>/scratchpad/...`. The redactor replaces only the first segment under the temp root. These paths are not absolute, hold no personal data, and the hygiene gate passes on them. | None for this phase. The redactor could collapse the whole temp path (tooling follow-up). |
| R1-06 | note | other | ci-perf | crates/studio-stub/src/main.rs:33; specs/005-rust-crate-rename/evidence/phase-2.txt (section 1 note) | `WORKSPACE_FIXTURES` is compiled in from `CARGO_MANIFEST_DIR`. When worktrees share one `CARGO_TARGET_DIR`, which is `story-test.sh`'s default (the main checkout's `target/`), a stub binary linked in a worktree that has since been removed may be reused, and the binary.rs default-directory test then fails falsely. The implementer hit this once (evidence section 1). This review used target directories that no other worktree had used and saw no failure. This is not a phase-2 defect: the constant predates the phase. | None for this phase. It is a possible cause of false reds in tdd-check runs. |

No blocking findings.

## Contract fidelity

- **FR-003** (binaries): `[[bin]] name = "studio-fake-service"` in `crates/studio-core/Cargo.toml` and
  `name = "studio-stub"` in `crates/studio-stub/Cargo.toml`, both renamed in the scaffold f1093092, which touches
  only those two lines. The tests use `env!("CARGO_BIN_EXE_studio-*")`. US2-5 is covered: the supervision,
  status_mapping and host_exit tests start the fake service under the new name, and the process-name needle
  (`common/mod.rs:656`, `supervision.rs:356`, `:382`) matches it. The data-model consistency rule holds: at the
  scaffold the tests do not compile, and from the red commit on the binary name and the needle agree.
- **FR-004** (variables): `SERVICE_VAR = "STUDIO_MISSION_STATUS_SERVICE"` (`discovery.rs:29`). It is read only in
  `from_process` (`discovery.rs:74`) and has no fallback. `HOST_ROOT_VAR = "STUDIO_SUPERVISION_TEST_HOST_ROOT"`.
  The module doc's step 2 uses the fragment wording of contracts/names.md §1 ("A service variable that began
  `KITTY_` is ignored ... searches `PATH` for `mission-status-api`"), which is operator decision
  PLAN-SECURITY-1-003 (a).
- **FR-005** (headers): `FIXTURE_HEADER`/`EXAMPLE_HEADER` are `x-studio-stub-*` (`lib.rs:45-46`). The selection
  logic (`lib.rs:474-483`) is unchanged, so "fixture wins" still holds, and
  `routes.rs::the_fixture_header_wins_over_the_example_header` asserts it with the new headers.
- **FR-006** (directory): `main.rs:114` reads `<root>/.studio-stub/fixtures` only. Without it, the stub falls back to
  the compiled-in workspace fixtures.
- **FR-006a** (prefixes): the spawner thread is `studio-core-spawner`. The test temp prefixes `studio-core-{label}-…`,
  `studio-core-test-ports` and `studio-stub-…` are renamed in every file T021/T022 list.
- **No alias** (data-model State rule): in a disposable worktree (not committed, since removed) I added, one at a
  time, a fallback to the old example header in `lib.rs`, to the old variable in `discovery.rs` and to the old
  directory in `main.rs`. Each was caught: `an_old_selection_header_alone_has_no_effect` failed on the body,
  `the_studio_service_variable_is_read_and_the_old_one_is_ignored` failed at `discovery.rs:491`, and
  `the_default_fixtures_directory_is_the_studio_one_and_the_old_one_is_not_read` failed with `copied-project` against
  `example-project`. So the green tests enforce the "no effect" rule. They do not settle for something weaker.
- **Security lens**: the change only renames names. Discovery's rules (absolute, non-empty, explicit choice never
  falls back) are unchanged. No new input is read, and the stub still binds `127.0.0.1` only. No secret, pin,
  workflow or supply-chain input changed.
- **Rust-host lens**: red tests live in `tests/` (constitution VIII), not inline. Every new child process or stub
  start has a bound (10 s child wait in `discovery.rs`, 5 s `listening` wait in `binary.rs`). The test process's
  own environment is never changed (`env_clear()` on the child only).
- **ci-perf lens**: no workflow, gate, plant or cache file changed. See R1-06 for a target-dir hazard that predates
  this phase.
- **frontend lens**: no file under `packages/` or `apps/*` frontend code changed. Nothing to judge.
- **docs-hygiene lens**: the committed evidence and logs contain no absolute home, user or temporary path (searched
  for home, root, user and temporary path prefixes). See R1-05 and R1-02.
- **Tasks**: all 14 tasks T020–T033 are ticked (`git diff --word-diff` of tasks.md shows only `[ ]` changed to
  `[X]`). Their work is present. The phase touched nothing outside the phase-2 paths of `route.json` and its
  review/evidence directory. All seven phase commits are signed off and use conventional subjects.
- **Rename detection (T031)**: evidence section 5 shows 44 `R` entries under `crates/` for the branch.

## Test quality

- Added tests: `select.rs::an_old_selection_header_alone_has_no_effect` (US2-2), `binary.rs::the_default_fixtures_
  directory_is_the_studio_one_and_the_old_one_is_not_read` (US2-3), `discovery.rs::the_studio_service_variable_is_
  read_and_the_old_one_is_ignored` and its helper (US2-4). Each checks observable behaviour: the response body, the
  served project name, the discovery result in a real child process. Each has a positive control: the new header
  changes the body, the new directory is served, the new variable is found. The old names are assembled from parts
  (research R6).
- Red (red-phase.log, commit 9be3287e, exit 1): every new or renamed test failed on an assertion, never on a compile
  error. The causes were the old header constant (routes/select/events assertions, now bounded instead of hanging),
  the old default directory (`left: "copied-project"`), the old variable (`left: "missing NotFound …"`), the old
  scenario file name (the fake service exits 2 "no readable scenario file", so supervision shows exit status 2),
  and the old usage text (`usage: studio-stub` assertions).
- No weakening: `git diff 9be3287e..HEAD -- crates/studio-core/tests crates/studio-stub/tests` is empty. There is no
  new `#[ignore]` (the only one is the unchanged NFR-003 latency measurement), no `skip`/`only` and no deleted test.
  The test list goes from 242 to 246, and the 4 additions are the T023–T025 tests (evidence section 2). My gate run
  agrees: 245 passed + 1 ignored = 246.
- Scaffold (`scaffold.sha` f1093092): only the two `[[bin]]` names change, with no behaviour and no test file.
  tdd-check shows the final tests failing against it (exit 1, assertion red).
- Every acceptance scenario of US2 (1–5) has a test. US2-1 is covered by the existing route/select/events tests,
  now on the new headers.

## Checks run

All on candidate `03981481c97930c1d948ae301a37911b042e98bc` (HEAD), with cargo target directories that no other
worktree had used.

| Command | Candidate | Result |
|---------|-----------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 2` (re-run: the committed `tdd-check.json` had head 25db50eb) | 03981481 | `pass`: red commit 9be3287e exit 1; final tests on base exit 2, counted red as a rust compile-red (`CARGO_BIN_EXE_studio-fake-service` unresolved); on scaffold exit 1; head exit 0; no problems. Outputs committed with this review. |
| `cargo fmt --all --check` | 03981481 | pass (exit 0) |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | 03981481 | pass (exit 0) |
| `cargo test --workspace --frozen` | 03981481 | pass (exit 0; 245 passed, 0 failed, 1 ignored) |
| `node tooling/speckit/bin/sync-check.mjs` | 03981481 | pass (exit 0) |
| `npm run hygiene` | 03981481 | pass (exit 0, 0 findings) |
| Alias mutations (old header, old variable, old directory) against the three new tests, in a disposable worktree | 03981481 + uncommitted mutations | each mutation turned its test red (see Contract fidelity) |
| `pnpm test:scripts` / `node --test` script suites | — | not run: phase 2 changes no script or governance-tooling file |

## Earlier findings

None. This is round 1 of phase 2.
