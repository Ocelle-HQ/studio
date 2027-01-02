---
phase: 2
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: a8ab7d7d7978f7d7c360ca86347c735570b26768
head: 349c0c5238b1d3557460de0a691c2ac42b51dedb
tdd_check: fail
lenses: [rust-host, docs-hygiene]
---

# Phase 2 review, round 1

Phase 2 (T014 to T026) adds `Digest::is_unavailable` and `Actual::PinUnreadable` (FR-002, FR-003), maps the
supervisor's `PinUnparseable` outcome to the same mismatch (FR-010), adds `ChangeStream::endpoint` / `generation`
(FR-004), and makes `ServiceEndpoint::loopback` return a `Result` that refuses port 0 (FR-011). The lenses come from
`node tooling/speckit/bin/review-plan.mjs phase 2`: `rust-host` and `docs-hygiene` (area `ci-perf` was dropped by the
plan). Architect Andy does not apply: `architecture-check.sh required` prints `{"applicable":false}`.

The phase base is `a8ab7d7d` (the content of `reviews/phase-2/base.sha`; commit `8f991177` records it). The tested
candidate is `25c1cf45`. `c65dd313` and `349c0c52` change only files under `reviews/phase-2/`
(`git diff --stat 25c1cf45..HEAD -- . ':!specs'` is empty), so HEAD's code is the candidate's code.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | red-first | rust-host | specs/006-studio-core-follow-ups/reviews/phase-2/tdd-check.json:1; tooling/speckit/bin/story-suites.mjs:201-211; specs/006-studio-core-follow-ups/tasks.md:153-161, 182-185, 566-577 | `tdd-check.json` (head `c65dd313`) is `fail`: "final tests on base: unusable red evidence (exit 2 ...): test target crates/studio-core/tests/routes_classify.rs of error E0599 does not fail on the scaffold". I checked this myself and it holds for every existing test binary T018 edits, not just `routes_classify`. I built HEAD's `tests/` on the base in a throwaway worktree: `reads`, `stream` and `status_mapping` fail with E0599 (`no method named expect found for struct ServiceEndpoint`) at `tests/common/mod.rs:174,354`, `reads.rs:487,668`, `stream.rs:783,858` and `status_mapping.rs:53`. On the scaffold `40d783c1`, the same final tests pass: `reads` 14, `stream` 23, `status_mapping` 15, `routes_classify` 8. Mission 014's condition 3 is checked per test binary (PLAN-FRESH-2-004 b, story-suites.mjs:201-211). It counts a base build error only when that binary fails on the scaffold, and an existing regression binary never does. The tooling works as designed, and the tests do what T018 says. **Cause: a conflict between the plan/tasks and the tooling.** T014 changes `loopback` to `Result` in the scaffold, and T018 makes the red commit add `.expect(..)` to existing callers, including `tests/common/mod.rs`, which almost every binary includes. Under the per-binary condition 3 no implementation of those two tasks can give `pass`. Plan VIII's caveat C1 (plan.md:71, 167-168, 233-234) and the tasks Notes assumed mission 014 covers this case, but it does not. tasks.md:576-577 says a `fail` "is a finding for the review, not something the implementer works around". Operator acceptance alone cannot clear this: `verdict.sh:47` refuses any approval whose `tdd_check` is not `pass` or `exempt`, and a `tdd-exempt.md` does not fit because these tests can fail. | The planner or operator picks one of: (a) **Task change, the cheapest.** Change T018 so that existing test callers use an API that compiles on both base and scaffold: `ServiceEndpoint::try_from(SocketAddr::from(([127, 0, 0, 1], port))).expect(..)`. It is public and fallible on the base (base endpoint.rs:71-74) and at HEAD (endpoint.rs:81-93). Existing binaries then build and pass on the base, and only the three new binaries give E0599, which fail on the scaffold and are accepted. Edit the tasks.md rule at line 38 and T018/T026 to match, then redo the red commit and the green commit on the scaffold. `loopback`'s `Result` stays covered by `endpoint_port_zero` and `stream_generation`. (b) **Tooling change**, a separate tooling mission outside this phase's paths: condition 3 accepts a binary that passes on the scaffold when all its base errors are unresolved-item errors on lines the red commit changed in files that exist on base. This weakens the gate and needs its own review. (c) **Operator acceptance** in writing. It records the decision, but by itself `verdict.sh` still blocks approval, so it would also need (b) or a tooling waiver mechanism. |
| R1-02 | note | test-quality | rust-host | crates/studio-core/tests/stream_generation.rs:37-55, 78-115 | Implementer note 1 (live stream only at generation 0): accepted. The fake service answers 404 on the stream route (`src/bin/studio-fake-service.rs:445`), so a stream through `Core` at generation 1 or 2 is the "never connected" case of US4 scenario 1, and scenario 2 is checked with those streams (generations 1 then 2, endpoints `first` / `second`). The live case runs against the stub at generation 0. All three return paths of `ContractClient::open` set the same field from `self.endpoint` (sse.rs:557-560, 576, 596), so an untested live stream at N≥1 has no separate code path. Adding a stream mode to the fake would touch `src/bin/`, which is outside this phase's tasks. | None. Optional: if phase 4 gives the fake a stream route, add a live generation-N case there. |
| R1-03 | note | test-quality | rust-host | crates/studio-core/tests/pin_unreadable.rs:165-191 | Implementer note 2 (US3 scenario 3 at `ContractClient::check_contract`): accepted. The fake has no mode that serves an unparseable document (modes at studio-fake-service.rs:153). The supervisor returns a `CheckOutcome::Mismatch` unchanged as `StartOutcome::Mismatch` (supervisor/mod.rs:563-566) and publishes it with `publish_stopped` (mod.rs:418-420). The test also asserts that `expected` is the real pinned digest and not the placeholder. | None. |
| R1-04 | note | scope | rust-host | crates/studio-core/tests/routes_classify.rs (one call site) | Implementer note 3 (a tenth `loopback` caller): accepted. Phase 1 added `routes_classify.rs`, after tasks.md listed T018's files. T018 says to find the callers with `grep -rn "::loopback(" crates/studio-core/tests`, so this edit is within the task. I re-ran the grep: every caller in `crates/` and `apps/` takes the `Result`. | None. |
| R1-05 | note | scope | rust-host | crates/studio-core/tests/pin_unreadable.rs:95-108; crates/studio-core/tests/panic_status.rs:183; specs/006-studio-core-follow-ups/tasks.md:38 | Implementer note 4 (phase 3 `hooks`): correct, and more than a bookkeeping note. Phase 3 will edit four `SupervisorConfig` literals: `supervision.rs:462` and `:1574`, `panic_status.rs:183` and `pin_unreadable.rs:97`. The tasks rule at line 38 and data-model.md name only the two in `supervision.rs`. R1-01 also applies to phase 3: those binaries will fail to build on the phase 3 base (unknown field `hooks`, E0560, which is not in `UNRESOLVED_ITEM_CODES`, plus an unresolved `SupervisorHooks`) and pass on the phase 3 scaffold. So phase 3's `tdd-check` will fail the same way. | Resolve R1-01 in a way that also covers phase 3, for example a tooling change, or a task change that lets the existing literals compile on both trees. List all four literals in tasks.md and data-model.md. |
| R1-06 | note | docs-hygiene | docs-hygiene | crates/studio-core/README.md ("Handling contract mismatches"); README.md (core section) | The docs say what US3 scenario 4 and FR-003/FR-004 ask for: `PinUnreadable` is a broken installation, `is_unavailable` explains the placeholder, `Unparseable` keeps its meaning, a wildcard arm is needed, the stream-generation guidance is there, and they cite "Studio #31". `contracts/` is unchanged (`git diff --stat a8ab7d7d..HEAD -- contracts/` is empty). `npm run hygiene` finds 0 findings, and I found no sandbox paths in `reviews/phase-2/`. | None. |

One blocking finding (R1-01). It is the only one.

## Contract fidelity

- **FR-002** `Digest::is_unavailable` (contract.rs:57-59) is `*self == Self::unavailable()`: true exactly for the
  all-zero placeholder. `unavailable()` stays `pub(crate)`.
- **FR-003** `Actual::PinUnreadable { detail }` (contract.rs:235-238) is added to the `#[non_exhaustive]` enum, so
  hosts keep compiling. The facade's `unreadable_pin` (facade.rs:188-197) publishes it with the placeholder `expected`.
  The reflow of `Status` / `Unparseable` onto several lines is a rustfmt change only.
- **FR-010** The supervisor's `Attempt::PinUnparseable` (supervisor/mod.rs:567-575) now returns
  `StartOutcome::Mismatch` with the same `expected` and `detail` text as the facade, published as `Stopped` +
  `ContractMismatch` (mod.rs:418-420), instead of `ServiceMissing(CannotExecute)`. The test asserts the whole status
  (g1, a0, `left_initial_start`), and the connection hint (`degraded: contract-mismatch`) matches the facade's.
- **FR-004** `ChangeStream` holds the private `endpoint` in every return path of `open`. `endpoint()` returns it and
  `generation()` returns `endpoint.generation()` (sse.rs:387-396). The existing public `CoreStatus::generation`
  provides the core side.
- **FR-011** `loopback(0)` returns `Err(ZeroPort)`; any other port returns `Ok` with generation 0 (endpoint.rs:41-47).
  `TryFrom<SocketAddr>` now goes through the private `unsupervised` and keeps its own loopback and port-0 checks. The
  inline unit test takes the `Result`. Every caller in the workspace is updated.
- The scaffold `40d783c1` adds only signatures (`unimplemented!` bodies, an unused variant, `loopback` returning `Ok`
  for every port) and no test file.

## Test quality

- The red commit `8f8d1060` changes only `crates/studio-core/tests/` and `scaffold.sha`. In `check-red-phase.log` /
  `red-phase.log`, all 9 new tests fail because behaviour is missing: `unimplemented!` of `is_unavailable` /
  `endpoint`, `Unparseable` where `PinUnreadable` was expected, `ServiceMissing` where a contract mismatch was
  expected, and `Ok(port 0)` where `Err` was expected. None failed for a build or setup reason.
- `git diff 8f8d1060..HEAD -- crates/studio-core/tests/` is empty, so no test was weakened after red.
- The edits to existing tests are only the `.expect("a non-zero port")` additions plus rustfmt reflow. No assertion
  changed. No `#[ignore]`, skip or conditional assertion was added. The one ignored test (`latency`) was ignored on
  the base already.
- Coverage: US3 scenarios 1 to 3 and the Edge Case "pin checked first" (facade and supervisor); US4 scenarios 1 and 2
  (live, never connected, restart); US5 scenario 5 (0, 1, 65535) and scenario 6. US3 scenario 4 is docs and a
  non-exhaustive enum, checked by reading.
- The scaffold run's final tests fail on assertions or `unimplemented!` for the three new binaries (exit 1). The
  existing binaries pass there, which is the cause of R1-01.

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `cargo fmt --all --check` | HEAD 349c0c52 (code = 25c1cf45) | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | HEAD 349c0c52 (code = 25c1cf45) | exit 0 |
| `cargo test --workspace --frozen` | HEAD 349c0c52 (code = 25c1cf45) | exit 0, no failures (1 ignored: `latency`, already ignored on base) |
| `npm run hygiene` | HEAD 349c0c52 | exit 0, 0 findings, sync-check in sync |
| `grep -rn "::loopback(" crates/ apps/` | HEAD 349c0c52 | every caller takes the `Result` |
| `git diff --stat a8ab7d7d..HEAD -- contracts/` | HEAD 349c0c52 | empty |
| HEAD's `tests/` built on base `a8ab7d7d` (`reads`, `stream`, `status_mapping`, throwaway worktree) | base + HEAD tests | E0599 in all three binaries (confirms R1-01) |
| HEAD's `tests/` run on scaffold `40d783c1` (`reads`, `stream`, `status_mapping`, `routes_classify`) | scaffold + HEAD tests | all pass (confirms R1-01) |
| `.specify/extensions/story/scripts/tdd-check.sh 2` (re-run) | HEAD 349c0c52 | **not run to completion**: the disk ran out of space (ENOSPC in `pnpm install` of the story setup), so the run's output is not evidence. I restored the committed outputs. The verdict uses the committed `tdd-check.json` (head `c65dd313`). It differs from HEAD only in the check logs it wrote, and my targeted probes above reproduce its finding. |

## Earlier findings

None: this is the first round of phase 2.
