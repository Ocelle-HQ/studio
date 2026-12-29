---
phase: 2
round: 3
reviewer: reviewer-renata
verdict: approved
base: a8ab7d7d7978f7d7c360ca86347c735570b26768
head: 4851746e6a4d40c893f453149d104bd841312b51
tdd_check: pass
lenses: [rust-host, docs-hygiene]
---

# Phase 2 review, round 3

This round reviews the fix for round 1's R1-01 and round 2's operator findings OP-01 and OP-02. The plan and tasks
were re-approved (f72c2937, 24ac349d), with T017 (D1), T018 and T026 amended. Fix commit `a1b6ef7b` changes the
test call sites, `3a9d9cf4` redoes the T026 evidence and adds `round-2-fixes.md`, and `4851746e` holds the
tdd-check outputs. The lenses come from `node tooling/speckit/bin/review-plan.mjs phase 2`: `rust-host` and
`docs-hygiene` (area `ci-perf` dropped). Architect Andy does not apply: `architecture-check.sh required` prints
`{"applicable":false}`.

Tested candidate: HEAD `4851746e`. Its code equals `a1b6ef7b`: `git diff --stat a1b6ef7b..HEAD -- . ':!specs'` is
empty.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R3-01 | note | red-first | rust-host | tooling/speckit/bin/story-test.sh:524 (the `cargo test --workspace --locked --offline --no-run` call, check-final-tests-on-base.log:45); specs/006-studio-core-follow-ups/reviews/phase-2/evidence.md:73-75 | Check 2 builds on the base without `--keep-going`, so cargo stops at the first new binary that fails to build, and only that binary's errors are judged. The committed run (head 3a9d9cf4) stopped at `stream_generation` (20 × E0599). My re-run at 4851746e stopped at `endpoint_port_zero` (2 × E0599). Which binary is judged depends on build order. So the check does not show by itself that `pin_unreadable` fails only with unresolved-item codes, or that every existing binary builds on the base. evidence.md:73-75 says tdd-check builds all three new binaries on the base, which is more than the log shows. I closed the gap myself (see Checks run): each new binary built alone on the base fails only with E0599, and all 14 existing binaries build and pass there. | None for this phase. Optional, as a separate tooling mission: make the final-tests-on-base build `--keep-going` (or build per target), so every new binary's base errors are judged. |

Round 1's notes R1-02 to R1-05 carry forward unchanged. R1-05's phase 3 concern is settled by D2 in the approved
tasks (see OP-02 below). R1-06 still holds: `npm run hygiene` reports 0 findings at HEAD, and `contracts/` is
unchanged.

No blocking finding.

## Contract fidelity

`src/` has not changed since round 1: `git diff --stat 349c0c52..HEAD` lists no file outside
`specs/006-studio-core-follow-ups/` except the eight test files of `a1b6ef7b`. Round 1's mapping of FR-002, FR-003,
FR-004, FR-010 and FR-011 to the code still holds. `red-commits`, `scaffold.sha` and `base.sha` are byte-identical
to round 1's head (`git diff --stat 349c0c52..HEAD` on those three files is empty). `red-commits` still names only
`phase 8f8d1060`. The fix commit is not recorded as a red commit, as T018's fix round requires.

The replacement call `ServiceEndpoint::try_from(SocketAddr::from(([127, 0, 0, 1], port)))` produces the same value
that `loopback(port)` produced. At HEAD, both go through the private `unsupervised(port)` (generation 0) after the
port-0 check (endpoint.rs:41-47, 81-94). `try_from` also checks loopback, and the literal address always passes that
check. No existing test changes the endpoint it builds.

## Test quality

- **Scope of the fix commit.** `git show --stat a1b6ef7b` lists exactly the eight files T018 names:
  `common/mod.rs`, `reads.rs`, `stream.rs`, `latency.rs`, `status_mapping.rs`, `contract_check.rs`,
  `routes_classify.rs` and `endpoint_port_zero.rs`. It has 41 insertions and 12 deletions. No `src/` file, no other
  test and no feature file is touched.
- **No weakening.** `git diff 8f8d1060..HEAD -- crates/studio-core/tests/` equals the fix commit. It holds the 10
  call-site replacements (2 + 2 + 2 + 1 + 1 + 1 + 1) with the same argument (`port`, `4173`, `4001`) and the same
  `.expect("a non-zero port")`, plus rustfmt reflow. No assertion, test function, `#[ignore]` or skip is added or
  removed. The `endpoint_port_zero.rs:8-11` rewrite
  `assert_eq!(ServiceEndpoint::loopback(0).err(), Some(EndpointError::ZeroPort))` is as strict as the old
  `assert_eq!(loopback(0), Err(ZeroPort))`. If `loopback(0)` returns `Ok`, the left side is `None` and the assertion
  fails. That is how it fails on the scaffold (check-final-tests-on-scaffold.log:179, panic at
  `endpoint_port_zero.rs:8:5`).
- **The new tests still fail for the right reason** on the scaffold in the re-run: `pin_unreadable` 5/5 (assertions
  and `unimplemented!` of `is_unavailable`), `stream_generation` 3/3 (`unimplemented!` of `ChangeStream::endpoint`),
  `endpoint_port_zero` 1/1 (assertion). The red commit and its logs are unchanged.
- **Remaining `loopback` callers.** `grep -rn "::loopback(" crates/ apps/` at HEAD lists only `src/endpoint.rs:136`
  (unit test), `endpoint_port_zero.rs:9,15` and `stream_generation.rs:63`. No test binary that exists on the base
  calls `loopback`, as T026 requires.

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `cargo fmt --all --check` | 4851746e | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | 4851746e | exit 0 |
| `cargo test --workspace --frozen` | 4851746e | exit 0: 265 passed, 0 failed, 1 ignored (`latency`, ignored on the base too) |
| `npm run hygiene` | 4851746e | exit 0, 0 findings, sync-check in sync |
| `grep -rn "::loopback(" crates/ apps/` | 4851746e | 4 calls, none in a binary that exists on the base |
| `.specify/extensions/story/scripts/tdd-check.sh 2` (re-run with its own `STORY_CARGO_TARGET_DIR`, because the committed `tdd-check.json` names head 3a9d9cf4) | 4851746e | exit 0, `status: pass`, `problems: []`. Base exit 2, counted 1: 2 × E0599 in `endpoint_port_zero.rs`. Scaffold exit 1, head exit 0, red commit `8f8d1060` exit 1. The rewritten `tdd-check.json` and `check-*.log` files are the evidence for this round. They contain no sandbox paths. |
| Base `a8ab7d7d` with HEAD's `crates/studio-core/tests/` laid over it (a `git archive` extract, fresh target dir): `cargo test -p studio-core --frozen --test <t> --no-run` for each new binary alone | base + 4851746e tests | `pin_unreadable`: 6 × E0599 (5 × `Digest::is_unavailable`, 1 × `Actual::PinUnreadable`). `endpoint_port_zero`: 2 × E0599 (`err`, `unwrap_or_else` on `ServiceEndpoint`). `stream_generation`: 20 × E0599 (`endpoint`, `generation`, one `expect`). Every error is in the binary's own file, none is in `tests/common/`, and every error has a code. This matches the implementer's counts. |
| Same extract: `cargo test -p studio-core --frozen` with all 14 existing binaries | base + 4851746e tests | all build and pass: config_defaults 2, contract_check 10, discovery 19, host_exit 1, latency 0 (1 ignored), panic_isolation 3, panic_probe 1, panic_status 3, reads 14, routes_classify 8, status_mapping 15, stream 23, supervision 28, workspace 2 |
| `.specify/extensions/story/scripts/verdict.sh 2` | 4851746e + this round | not run in this repository: the caller asked me not to commit. Dry run in a disposable local clone, with this file and the re-run tdd-check outputs committed on top of 4851746e: `"ok":true`, `fresh: true`, `problems: []`. Clone deleted. |

## Earlier findings

- **R1-01 (round 1, blocking): resolved.** tdd-check check 2 is usable and reports `pass` at HEAD. The existing test
  binaries no longer fail to build on the base. I built and ran all 14 of them on the base with HEAD's tests. Only
  the three new binaries fail there, each with E0599 only, and each fails on the scaffold by assertion or
  `unimplemented!`. Option (a) of R1-01 was taken, as the operator decided in round 2.
- **OP-01 (round 2, blocking): resolved.** Fix commit `a1b6ef7b` does what the amended T018 fix round says: eight
  files, 10 calls moved to the `try_from` form, and the D1 `.err()` rewrite of `endpoint_port_zero.rs` line 8. It
  rewrites no history and leaves `red-commits`, `scaffold.sha`, `base.sha` and `src/` unchanged. T026 is redone at
  `a1b6ef7b` (evidence.md, evidence-*.log, with the base-binaries table and the red-to-HEAD tests diff), and
  `tdd-check.sh 2` passes. No `fix-2` red entry is needed: this is a test-build fix, not a behaviour change, and T018
  says it is not recorded with `red.sh`.
- **OP-02 (round 2, blocking): resolved for this phase.** Decision D2 in the approved tasks (24ac349d, tasks.md
  "Decision D2") adds no field to `SupervisorConfig`. The hooks go through the hidden `spawn_supervisor_with_hooks`,
  so the four existing literals stay unchanged, and all four are now named. Phase 2 needs no code change for this.
  Whether phase 3 builds on its base is for phase 3's review to check.
