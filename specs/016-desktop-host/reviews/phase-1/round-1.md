---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: ddae5e084871a2d90678f8222ebf823d02f14c98
head: 1e15cfb306da0c85dc7f1307f110aa9a4033df12
tdd_check: fail
lenses: [contract, rust-host, security, ci-perf, docs-hygiene]
---

# Phase 1 review, round 1

Candidate: `1e15cfb3` (branch `claude/w2-design-hosts-016`), base `ddae5e08`, class `cross-runtime-contract`. Lenses
from `node tooling/speckit/bin/review-plan.mjs phase 1`: `contract`, `rust-host`, `security`, `ci-perf`,
`docs-hygiene` (areas `frontend` and `a11y` dropped: no path of theirs changed). Architect Andy does not apply
(`architecture-check.sh required` prints `{"applicable":false}`), so no receipt is bound.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | red-first | contract | specs/016-desktop-host/reviews/phase-1/tdd-check.json:1 | `tdd-check.sh 1`, re-run by this review at `1e15cfb3`, reports `status: fail` with one problem: "final tests on base: unusable red evidence (exit 2, expected assertion exit 1): cargo: crates/studio-workspace-check/tests/members.rs: its test binary does not fail on the scaffold". The cause is the one analysis I16 predicted (analysis-report.md:81): `members.rs` is the moved `workspace.rs` (T004), and the scaffold (`2a9ccb8f`) already lists `studio-workspace-check` in `members`, so the moved test is green on the scaffold by construction and `compileRed` refuses the orphan-on-base run. Everything else in the check holds: red commit `e397e0d4` exit 1, scaffold exit 1 (with `cross_target.rs` failing on `E0599` and `release_outputs.rs` on its assertions, check-final-tests-on-scaffold.log:16723-16777), HEAD exit 0. No test was weakened. The procedure makes every `fail` problem blocking, and no operator decision on I16 is recorded in approvals.md. | Operator decision (principle IX), as analysis I16 offers: either accept this one refusal at the phase gate (the phase's red evidence is `release_outputs.rs` red at `e397e0d4`, `red-phase.log`, plus `cross_target.rs` red at `4d1d9616`, `red-t113.log`, and red on the scaffold in the committed scaffold log), or change the tooling in its own op (a renamed test whose source exists on base). Do not weaken or rewrite `members.rs`. |
| R1-02 | note | docs-hygiene | docs-hygiene | specs/016-desktop-host/tasks.md:149-151 | T113 step 2 still says `tdd-check.sh 1` checks `cross_target.rs` "on base (the crate is new, so the compile-red rule for a crate the phase adds applies)". That does not hold (R1-01): the base run is refused for `members.rs`. evidence.md describes it correctly; the task text and research.md:451-454 were not reworded as I16's remedy asked. | Reword T113 step 2 (and research R15) as I16 says, together with the R1-01 decision. |
| R1-03 | note | docs-hygiene | docs-hygiene | specs/016-desktop-host/quickstart.md:10 | Analysis I17 is still open: quickstart §1 describes `cargo test -p studio-workspace-check` as "members, default-members, release outputs" and does not say that it now also checks the `studio-core` library for both extra targets and needs them installed. | Apply I17's one-line fix when convenient (phase 7 or a fix round). |
| R1-04 | note | test-quality | ci-perf | gates/plants/rust/plant.json:72 | The `plant_release_bin_rust` pattern (taken from contracts/ci.md:27) also appears in cargo's own progress line for the planted bin target (`Running unittests src/bin/plant_release_bin_rust.rs`), so the proof would count any later failure in the `cargo test` step, such as the studio-core flake #62, as this plant's. The intended failure does happen (evidence.md "T012", and this review's proof leg exits 101 at the test step), so the plant is proven today; the pattern is only weaker than `plant_test_rust`'s convention (a token cargo prints only on that failure). | Optional: a pattern printed only by the release-outputs assertion, e.g. `("studio-core", "plant_release_bin_rust")`, with contracts/ci.md updated with it. |
| R1-05 | note | other | ci-perf | docs/ci.md:269-290 | The rust job's CI time with the cross-target checks is estimated (2 to 2.5 minutes), not measured: the branch was not pushed during the run. docs/ci.md says so plainly. This review measured the gate step at 81.5 s with a cold target directory on this machine (crates fetched) and the proof leg at 194.3 s, consistent with the recorded numbers and inside the 5-minute job and new 7-minute leg timeouts. | Replace the local numbers with the first CI run's, as docs/ci.md already says. |

## Contract fidelity

- **FR-019 / SC-007 (default-members, release outputs).** `Cargo.toml:66` sets `default-members` to
  `crates/studio-core` and `apps/dashboard/server`. `release_outputs.rs` reads `cargo metadata --frozen --no-deps` from
  the workspace root and asserts the default-member directories, the absence of `studio-desktop` and the exact bin
  targets. I challenged its boundary in a disposable worktree (never committed): an auto-discovered
  `crates/studio-core/src/main.rs` fails it, a second dashboard bin (`src/bin/extra.rs`) fails it, adding
  `crates/studio-stub` to `default-members` fails two of its tests, and an extra `studio-core` example (not a release
  output) passes, as it should. The check matches the rule it claims.
- **FR-018 (membership check out of `studio-core`).** `members.rs` is a `git mv` of `workspace.rs`; the diff changes only
  the module comment and the two expected lists (plus the crate itself). Every assertion is kept.
  `scripts/hygiene/legacy-refs.mjs:58` follows the rename.
- **FR-017 (studio-core for Windows and Apple silicon).** T113 removes exactly one line
  (`crates/studio-core/src/supervisor/process.rs:233`, the `#[cfg(target_os = "linux")]` on `pgid()`); the field already
  exists on every target and Linux behaviour is unchanged. T009 adds only `cfg` attributes (and one
  `cfg_attr(not(unix), allow(unused_imports))` with its comment) in `tests/common/mod.rs` and 14 test files; no
  assertion changed. The gating goes beyond the probe's candidate list for six files because `TempDir` and `CoreRig`
  need `claims.rs`; evidence.md "T009" records the difference and the reason, as T009 asks. On Linux every gated test
  still compiles and runs (`cfg(unix)`/`cfg(target_os = "linux")`), so CI coverage is unchanged.
- **`cross_target.rs`.** Runs `cargo check -p studio-core --lib --frozen --target <t>` with `RUSTFLAGS=-D warnings`, as
  T113 specifies. A missing target is an assertion failure naming `rust-toolchain.toml` and `rustup target add`, never
  a skip.
- **FR-020 / contracts/ci.md `Gate: rust`.** The gate step (`.github/workflows/ci.yml:100`), every `ciCommand` in
  `gates/plants/rust/plant.json`, `README.md` and `docs/ci.md` carry the same string as contracts/ci.md:14-20, in the
  contract's order (cross-target checks before clippy and test). The job stays pnpm-free with no apt step; the targets
  come from `rust-toolchain.toml:9` through `rustup toolchain install`. The interval in which no gate compiles
  `studio-desktop` (until T047) is the accepted analysis U4.
- **Plants.** Seven plants as contracts/ci.md:23-30 declares; each fails at its declared step in this review's own
  proof leg (see Checks).
- **Scaffold.** `2a9ccb8f` adds the empty crate and its workspace membership only, no test file and no behaviour.
- **Scope.** Changed paths outside the phase's code are the feature's own spec documents (tasks ticks, the analysis
  and the operator's phase-1-scope decision, committed by their own steps) and the phase evidence. No commit touches
  `packages/mission-ui`, `packages/mission-shell` or `tooling/speckit/governance/classes.json`.
- **Security lens.** No new dependency (the new crate has none; `Cargo.lock` gains only the workspace package). The
  workflow's permissions and pinned actions are unchanged; the new targets come from the pinned toolchain's
  distribution. Nothing changes what may merge.
- **rust-host lens.** No host, binding, supervision or reader code changes beyond the `pgid()` visibility; the
  Principle II read rules and the Kiblet rule are not touched. Red tests live in `tests/`.
- **docs-hygiene lens.** New comments and docs cite "Studio #20" / "Studio #27"; no bare issue number, sandbox path or
  private reference found; the hygiene gate is clean. README's testing section states the dormant `unit-tests` gate and
  that the `desktop` gate arrives with the desktop host (FR-022 first half).

## Test quality

- `release_outputs.rs` (red at `e397e0d4`, `red-phase.log:16627-16662`): all three tests failed on their assertions for
  the missing `default-members` (the right reason). Assertions are on `cargo metadata` output, unconditional, with no
  `ignore`, skip or swallowed error.
- `cross_target.rs` (red at `4d1d9616`, `red-t113.log`): cargo exit 101, both tests failed on the assertion carrying
  `E0599` for `pgid` at `crates/studio-core/src/supervisor/mod.rs:704`. The commit adds only this test file. It was not
  recorded with `red.sh`, for the reason T113 step 2 gives; the scaffold run of `tdd-check.sh` shows it red there too.
- `members.rs`: a moved test; it passes on the scaffold by construction (R1-01).
- No test changed after its red commit: `git diff e397e0d4..HEAD -- crates/studio-workspace-check/tests` shows only
  the later addition of `cross_target.rs`, and `git diff 4d1d9616..HEAD` of that file is empty.
- The phase's independent test (tasks.md:77-79) is covered: removing a member (`plant_member_rust`), a `[[bin]]` in a
  default member (`plant_release_bin_rust`, and the boundary cases above), and the library failing for either target
  (`cross_target.rs`).

## Checks run

All on candidate `1e15cfb306da0c85dc7f1307f110aa9a4033df12`.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (re-run: the recorded `tdd-check.json` had head `2eaa3d1a`) | `fail`: red commit exit 1, scaffold exit 1, HEAD exit 0, final tests on base refused (R1-01). The refreshed `tdd-check.json` and `check-*.log` are committed with this review. |
| `Gate: rust` exact command, with an empty `CARGO_TARGET_DIR` in a scratch directory | pass, exit 0, 81.5 s (fmt, both cross-target checks, clippy `-D warnings`, `cargo test --workspace --exclude studio-desktop`: 45 test binaries ok) |
| `node scripts/gate-proof.mjs leg --gate rust --jobs 1` (clean worktree at the candidate) | `rust proven (clean 0, planted 1, 194311 ms)`: clean exit 0; `plant_fmt_rust` exit 1; `plant_clippy_rust`, `test plant_test_rust ... FAILED`, `plant_member_rust`, `plant_release_bin_rust`, `plant_windows_rust`, `plant_unix_test_rust` exit 101 |
| `node scripts/gate-proof.mjs coverage` | `coverage ok` |
| `npm run hygiene` | `sync-check` in sync; `hygiene: 0 finding(s)` (run on the tree including the refreshed evidence) |
| `node --test scripts/gate-proof scripts/hygiene` | 503 tests, 503 pass, 0 fail |
| `cargo test -p studio-workspace-check --test release_outputs` boundary cases (disposable worktree, not committed) | four cases as expected (Contract fidelity) |

A first `Gate: rust` run in the shared `target/` directory, concurrent with `tdd-check.sh`, failed in
`studio-stub`'s `the_default_fixtures_directory_is_the_studio_one_and_the_old_one_is_not_read`: the `studio-stub`
binary in the shared target directory had been rebuilt by a `tdd-check` worktree and carried that removed worktree's
compile-time fixtures path. That run is discarded as contaminated by the concurrent check; the isolated run above is
the result. Not run: the job in GitHub Actions (the branch's CI is not part of this review), and anything on a
Windows or macOS host (only the cross-target `check` is in scope, quickstart §7).

## Earlier findings

None: this is round 1.
