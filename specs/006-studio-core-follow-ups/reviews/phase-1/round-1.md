---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: approved
base: 02aff29d043cdde7af116005d9cebb8de5161c85
head: 06989833e9e57cfaead38c1e99665cbc016afe21
tdd_check: pass
lenses: [rust-host, docs-hygiene]
---

# Phase 1 review, round 1

Phase 1 (T001 to T013) adds the host-facing API: `classify` / `RouteMatch` over the embedded route table (FR-001,
SC-007, SPEC-3-01), and the terminal `Stopped` + `SupervisorPanicked` status after a supervisor panic (FR-005,
SC-002). The lenses come from `node tooling/speckit/bin/review-plan.mjs phase 1`: `rust-host` and `docs-hygiene`
(area `ci-perf` was dropped by the plan). Architect Andy does not apply: `architecture-check.sh required` prints
`{"applicable":false}`.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | note | scope | docs-hygiene | specs/006-studio-core-follow-ups/reviews/phase-1/route.json:1 | The routing record omits `crates/studio-core/src/lib.rs`, the root `README.md` and the test files `supervision.rs`, `status_mapping.rs` and `host_exit.rs`, although the phase edits them. Every one of these edits is assigned by a phase 1 task: T002 (lib.rs re-export, tasks.md:71), T009 (the three test files, tasks.md:118-121), T011 (root README) and T012 (research.md R11, a feature record, which phase-paths drops by design). The omission comes from the routing tooling, not from the implementer: `parsePhases` in `tooling/speckit/bin/lib/phase-paths.mjs:22-38` reads only the first line of each task (`TASK_LINE`), so paths named on continuation lines are lost. `review-plan.mjs phase 1` lists all of these files because it also counts the files changed since base. The implement role's scope is `*`, so nothing is out of scope. | None for this phase. Optional tooling follow-up: let `phasePaths` read the continuation lines of a task. |
| R1-02 | note | contract-fidelity | rust-host | crates/studio-core/tests/routes_classify.rs:172 | Departure (1): T003 (tasks.md:81) and research.md R1 say to open the stream with `ContractClient::open`, but that method is private (`crates/studio-core/src/sse.rs:534`). The test calls the public `open_stream` (sse.rs:529-532), which builds the target with `stream_target(&scope)` and then calls `open(&target)`. A test server records the target the core sent, for three scopes including a cursor that has `;`, `/` and `..`, and every recorded target classifies as `Stream`. This is the target the task asks for, reached through the only public path, so US1 scenario 4 (the stream half) is covered. Accepted. | None. Optional: name `open_stream` in tasks.md T003 and research.md R1 when those files are next edited. |
| R1-03 | note | test-quality | rust-host | crates/studio-core/tests/panic_status.rs:237-256, 298-308 | Departure (2): the `PortPicker` fails its first pick (generation 1 crashes and backs off) and panics on its second pick, so the terminal generation is 2. T004 asks only for a panic "after the first `Starting`" with "the last published generation", and this meets that. It is also stricter than a panic on the first pick: a terminal generation of 1 would pass even if `LastStatus` never tracked publishes, because it starts at 1 (supervisor/mod.rs:174-180). Generation 2 can come only from a tracked publish. The test asserts the whole sequence (`Starting g1`, `Crashed g1`, `Backoff g1`, `Starting g2`, terminal g2). Accepted. | None. |
| R1-04 | note | test-quality | rust-host | crates/studio-core/tests/panic_status.rs:179-230 | Departure (3): the quit assertion (US2 scenario 3) sits in the `Discovery` panic test function. T004 says "in the same test function as a new assertion", which this meets. The quit is a real `Cmd::Quit`: `SupervisorHandle::join` sends it (supervisor/mod.rs:137), and the machine handles it in `commanded` (mod.rs:442-445). I checked "unchanged" against the base: a disposable probe at 02aff29d, with the same `NoPorts` picker and `join()`, published exactly `Starting g1 a0`, `Crashed g1 a0`, `Backoff(500ms) g1 a0`, `Stopped g1 a0` with `DegradedReason::None`, the same sequence and last status that the HEAD test asserts. All the pre-existing supervision and quit tests also pass at HEAD, and the phase changed none of their assertions. Accepted. | None. |

No blocking findings.

## Contract fidelity

**SPEC-3-01 (binding operator constraint): the pass-through refusal precedes classification.**
- `classify` (crates/studio-core/src/routes.rs:91-94) calls `crate::forward::pass_through_accepts(target)` before
  anything else and returns `NoMatch` when it is false. Only after that does it cut the query at the first `?`, strip
  `/api/v1`, split the path on `/` and match the templates (routes.rs:95-110). This is the rule order of data-model.md
  `RouteMatch`.
- `ContractClient::forward` (crates/studio-core/src/forward.rs:65-69) calls the same function and refuses with
  `InvalidParameter("path_and_query")`. `pass_through_accepts` (forward.rs:48-54) is the `/api/v1/` prefix, then
  `is_safe_target`, then `target.parse::<http::Uri>()`.
- After that check, `forward` can refuse a target only in `Request::builder().uri(path_and_query)` (forward.rs:70-74).
  The builder parses with `Uri::try_from(&str)`, the same parser as `str::parse::<Uri>` (both go through
  `Uri::from_shared` on the bytes), and the method is the constant `GET`. So every target `forward` refuses, for any
  reason, already fails `pass_through_accepts`, and `classify` maps it to `NoMatch`. That includes `http::Uri` parse
  failures and the 65534-byte limit. `forward` is the only pass-through entry point in the crate (grep for
  `fn forward`).
- The observable behaviour of `forward` is unchanged. Before this phase, a `Uri` parse failure was already refused by
  the builder with the same `InvalidParameter("path_and_query")`, before any connect. Only the place of the check
  moved.
- **My own boundary challenge.** I ran a disposable probe at HEAD (never committed, its worktree removed). For 29
  targets of my own, it checked both directions of the invariant (classified as an operation ⇒ `forward` does not
  refuse; `forward` refuses ⇒ `NoMatch`). The targets were a tab, DEL, `\x01`, CR/LF and `\n`, `<`, `>` and a
  backtick in the path, `|`, `^`, `}` and `"` in the path or query, a doubled `??`, a bare or short `%` escape, an
  absolute-form URI, `*`, a trailing slash after a placeholder, `%2E%2e`, a literal `{x}` segment, `/api/v1/events?`,
  `/api/v1/events/x`, and a 70000-byte path. All 29 agreed. The `Uri` parser accepts some of them (`|`, `^`, `"` in
  the path) and refuses others (`<`, `>`, a backtick, a control byte, a length over the limit). Both functions share
  that one decision, which is the point of the constraint.

**FR-001 / SC-007.** `classify` and `all_operations` work over the one `table()` (routes.rs:69-71, 97-99), and
`template_matches` (routes.rs:116-126) is "same count, equal literals, non-empty placeholders, no decoding". The table
has 10 entries (9 reads, 1 stream). Its 45 pairs have no overlap, and a test asserts both facts.

**FR-005 / SC-002.** `spawn_supervisor` (crates/studio-core/src/supervisor/mod.rs:235-262) wraps the sink in
`LastStatus`, which starts at generation 1 and records each published generation (mod.rs:165-205). It spawns the
machine and then a `watch` task that holds the machine's handle in `AbortOnDrop` (mod.rs:207-229).
- On `is_panic()` the watcher publishes exactly one status, `Stopped` + `SupervisorPanicked`, `attempt: 0`,
  `left_initial_start: true`, with the last generation. The machine, its command receiver and its child guard go with
  the panicked task, so nothing is published after the terminal status, and a retry sends into a closed channel.
- `join()` maps both a watcher `JoinError` and the watcher's `Err(SupervisorPanicked)` to `SupervisorPanicked`
  (mod.rs:141).
- `connection_state_hint` maps `(Stopped, SupervisorPanicked)` to `Some("degraded: service-missing")`
  (crates/studio-core/src/status.rs:75-78). It adds no `ConnectionState` string, so constitution III holds, and
  neither `DegradedReason` nor `RouteMatch` is serialized to the frontend (no `Serialize`, and nothing in `contracts/`
  or `packages/` mirrors them).
- Drop: `SupervisorHandle::drop` aborts the watcher, and the watcher's guard aborts the machine (A-05). The
  `host_exit` and `status_mapping` drop tests pass at HEAD.
- I also probed dropping the handle before the runtime has polled any task. The machine still ran, both at base and
  at HEAD, with identical results, so the phase introduces no regression there. A side remark, not a finding: the
  guard is built inside `watch` on its first poll, and building it before the watcher is spawned would make the
  intent independent of poll order.

**Contracts/rust-api.md.** All the public surface of phase 1 is present: `classify` at the crate root and in
`routes`, the `#[non_exhaustive] RouteMatch`, the `DegradedReason::SupervisorPanicked` variant, the hint behaviour,
and the `#[doc(hidden)] routes::all_operations`. The host guidance is in `crates/studio-core/README.md`: classify,
forward only `Read`/`Stream`, restart after a panic, and the known limit of the shared hint value. The root
`README.md` has `RouteMatch` in the wildcard list, the hint-table row and the `classify` entry, each linking to the
crate README. Phase 1 makes none of the phase 2 contract items (`PinUnreadable`, the `loopback` signature), which is
correct.

**Tasks.** T001 to T013 are ticked and their work is present. T001 is the merge f8cd77ba with its precondition commit
02aff29d, both before base. T002 is the scaffold d217a911, T003 and T004 the red commit 6a25c983, and T005 to T011
the green commit ece4f6e2. For T012, research.md R11 records a worst case of 92.4 ms over 200 samples. For T013, the
evidence logs and evidence.md are in `reviews/phase-1/`. Nothing outside the phase changed (see R1-01).

**Constitution.**
- II (host boundaries): unaffected. No new state read, and no reader spawn site.
- III: see above.
- VII: hygiene gate green. No absolute paths in the phase evidence (grep for `/tmp/`, `/home/`, `/root/` finds
  none). "Studio #31" is always qualified.
- VIII: red tests are in `tests/`, red came first, and the evidence is on named commits.
- X: all 7 commits since base are signed off and use conventional subjects.

## Test quality

- **Red for the right reason** (`red-phase.log`). In `routes_classify`, the four tests that reach `classify` fail on
  the scaffold's `unimplemented!("classify")` (the missing behaviour). The table tests fail on the scaffold's empty
  `all_operations` (counts 0 instead of 10, 108 and 45). In `panic_status`, both panic tests time out with no terminal
  status (the frozen status, the behavioural red of research R2), and the hint test gets `None`. There are no build
  or setup failures: all other suites passed in the red run.
- **Scaffold** (d217a911): signatures only, in `lib.rs`, `routes.rs` and `status.rs`, with no test file. Its
  `all_operations` is `std::iter::empty()` and its `classify` is `unimplemented!`. `tdd-check.json` records that the
  final tests fail on the scaffold (`final_tests_on_scaffold_exit: 1`) and compile-red on base (E0599 in
  `panic_status.rs`, counted as red).
- **No loosening after red.** `git diff 6a25c983..HEAD` shows no change to `routes_classify.rs` or `panic_status.rs`.
  The edits to `common/mod.rs`, `supervision.rs`, `status_mapping.rs` and `host_exit.rs` are the mechanical T009 swap
  of the `FAKE` constant for `fake_service()`, with no assertion changed.
- **Assertions.**
  - Every test asserts observable behaviour. Every loop is followed by a count assertion (108 built targets,
    10 templates, 45 pairs, at least 70 edge cases, 24 accepted targets), so no loop can pass vacuously.
  - There is no `#[ignore]`, `skip` or conditional assertion. The early `continue` in
    `every_target_that_classifies_as_an_operation_is_accepted_by_the_pass_through` comes after an unconditional
    equality assertion, and it is bounded by the `matched == 24` count.
  - Each panic test checks with the panic counter that exactly its own panic happened.
- **Coverage of the story.**
  - US1 scenarios 1 and 4: every read entry, 4 values × 3 query sets, plus the stream target that `open_stream`
    actually sends.
  - US1 scenario 2: `/api/v1/events` with and without a query.
  - US1 scenario 3: an extra or missing segment, no prefix, an encoded slash.
  - US1 scenario 5: every Edge Cases shape of spec.md (the trailing slash, `//`, the bare prefix in both forms, the
    empty `?`, undecoded `%20`, `;` `%2F` `%5C` `%3B` in both cases, `.`/`..` also as `%2e`/`%2E`, `pr%6Fject`,
    `Project`, `#`, a backslash and a non-ASCII byte in the path and in the query, and the path-only characters in the
    query), the three `http::Uri` branch targets with `forward` refusing each against a closed port, `?x={` as the
    project read, and the converse (every classified target is accepted by `forward`, which then tries to connect and
    gets `ConnectRefused`).
  - US2 scenario 1: both panic sites within 1 s, with generation, attempt, `left_initial_start` and the hint.
  - US2 scenario 2: after a retry no discovery runs, the status is unchanged, `stop()` returns `SupervisorPanicked`,
    and the queue is empty.
  - US2 scenario 3: see R1-04.

## Checks run

All checks ran in the review worktree on candidate **06989833e9e57cfaead38c1e99665cbc016afe21** (HEAD), with a fresh
cargo target directory and toolchain 1.98.1.

| Command | Candidate | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (re-run because the recorded `head` was 208c58e1, not HEAD) | 06989833 | `status: pass`, `problems: []`, red phase exit 1, final tests on base exit 2 (compile-red counted), on scaffold exit 1, head exit 0. It rewrote `tdd-check.json` and the four `check-*.log` files with `head` 06989833. |
| `cargo fmt --all --check` | 06989833 | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | 06989833 | exit 0 |
| `cargo test --workspace --frozen` | 06989833 | exit 0: 256 passed, 0 failed, 1 ignored (the existing `host_process_for_the_parent_death_test` helper) |
| `npm run hygiene` | 06989833 | exit 0: sync-check in sync, 0 findings |
| `cargo build -p studio-core --examples --frozen` | 06989833 | exit 0 |
| `cargo test -p studio-core --frozen --test panic_status -- --nocapture`, 100 runs, with `cargo test --workspace --frozen -q` looping in a second process as load | 06989833 | 100 of 100 runs passed. 199 timing samples parsed (one line was split by the parallel test's output), worst 90.8 ms against the 1 s bound of SC-002. |
| Disposable probe: `classify`/`forward` agreement on 29 extra targets | 06989833 | pass (see Contract fidelity). Not committed, worktree removed. |
| Disposable probe: quit sequence on base | 02aff29d | pass: the same sequence and last status that the HEAD test asserts. Not committed, worktree removed. |
| Disposable probe: handle dropped before the first poll | 02aff29d and 06989833 | the same behaviour on both (no regression). Not committed, worktree removed. |
| `node --test` script suites | — | not run: the phase changes no script under `tooling/`, `.specify/` or `scripts/`. |
| `tooling/speckit/bin/architecture-check.sh phase-status 1` | — | not run: `architecture-check.sh required` prints `{"applicable":false}`. |

## Earlier findings

None: this is round 1.
