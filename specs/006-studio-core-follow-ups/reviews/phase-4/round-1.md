---
phase: 4
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: f22923a036f44dd20b7cad41740f68922dadda10
head: ba4268d29c6eb024bbc04ca25cbe800538d6d887
tdd_check: pass
lenses: [rust-host, docs-hygiene]
---

# Phase 4 review, round 1

Change under review: `git diff f22923a0..ba4268d2` (scaffold 9fda09c2, red 73a50b5a, green 1cab4f6f, evidence
3f6dd400, tick 35217d4a, check outputs ba4268d2). Lenses from `review-plan.mjs phase 4`: `rust-host`, `docs-hygiene`
(area `ci-perf` dropped by the plan tool). `architecture-check.sh required` prints `{"applicable":false}`, so this
round binds no Architect Andy receipt.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | contract-fidelity | rust-host | crates/studio-core/tests/common/mod.rs:92; crates/studio-core/README.md:125, 129, 134 | The locator refuses a fake that is older than **any** file under `src/` or `examples/`, but cargo relinks the fake only when one of **its own** inputs changes. A file under `examples/` that the fake does not compile (today `examples/leftover_parse.rs`), or a file under `src/` that no target compiles, makes the fake "stale" for good: the refusal's remedy, `cargo build -p studio-core --examples`, does not relink it, and neither does the full `cargo test`. Reproduced on ba4268d2 in a disposable worktree (`check-review-1.log`, § R1-01 probe): after one comment line appended to `examples/leftover_parse.rs`, `cargo build -p studio-core --examples` recompiles only `leftover_parse` and leaves the fake's mtime unchanged; `cargo test -p studio-core --test packaging` then fails 2 of 6 with "the fake service … is older than …/examples/leftover_parse.rs; run `cargo build -p studio-core --examples` at this revision first"; the full `cargo test -p studio-core --frozen` fails at `host_exit`, the first binary that launches the fake; reverting the edit with `git checkout` does not clear it (new mtime); a non-source `src/notes/README.txt` has the same effect. Only touching the fake's own sources or cleaning the target clears it. The README states the opposite (line 125: "`cargo test --workspace` needs nothing more"; line 134: "the full `cargo test --workspace` always does"). research.md R10 left `Cargo.toml` and `Cargo.lock` out of the comparison because "refusing a fake older than those files would refuse a correct fake with no remedy that clears it", and the same reasoning applies to these files. The rule follows tasks T045/T048 and data-model § "Fake-service locator" word for word, so the fix needs a planner decision and the operator's approval, not an implementer workaround. The staleness tests list `examples/leftover_parse.rs` in the layout (crates/studio-core/tests/packaging.rs:151) but only make `src/supervisor/mod.rs` and `examples/support/claims.rs` newer (line 219), so no test covers this case. | Escalate to the planner and operator: change the locator rule so that every refusal can be cleared by the remedy it names, and so that a change cargo does not rebuild the fake for never refuses it. One candidate: compare the fake with the inputs cargo itself recorded for it in the dep-info file it writes beside the uplifted binary (`<target>/<profile>/examples/studio-fake-service.d`). That lists exactly the fake's sources: `src/**`, `examples/studio-fake-service/main.rs`, `examples/support/claims.rs`, and also `contracts/fixtures/mission-status.{openapi,routes}.json` and `crates/studio-stub/src/lib.rs`, see N-02. Another is to narrow the trees to `src/`, `examples/studio-fake-service/` and `examples/support/`, which still leaves non-source files under `src/` open. Then update T045/T048, data-model, research.md R10 and the README. Add a staleness case that matches the decision (for example, a newer `examples/leftover_parse.rs` alone is accepted), red first. Correct README lines 125 and 134 to match the actual behaviour. |
| N-01 | note | other | rust-host | specs/006-studio-core-follow-ups/reviews/phase-4/tdd-check.json | The committed `tdd-check.json` was bound to 35217d4a, not to HEAD ba4268d2. The difference is only the check outputs, but step 3 asks for a run on HEAD, so the reviewer re-ran `tdd-check.sh 4` on ba4268d2: `pass`, same red commit (73a50b5a, exit 1), base exit 1 counted with no build error at all (D3 met: only run-time failures in 10 binaries), scaffold exit 1, head exit 0. The regenerated `tdd-check.json` and `check-*.log` files belong to this round. | None. |
| N-02 | note | docs-hygiene | rust-host | crates/studio-core/README.md:126-134; crates/studio-core/examples/studio-fake-service/main.rs:36 | The fake embeds `contracts/fixtures/mission-status.openapi.json` with `include_bytes!`, and its dep-info also lists `mission-status.routes.json` and `crates/studio-stub/src/lib.rs`. All three lie outside `src/` and `examples/`, so a filtered run after a change to one of them uses a stale fake without a refusal. The README names only `Cargo.toml` and `Cargo.lock` as the known limit. | Settle this together with R1-01: either compare these inputs too (the dep-info option does that), or name them in the README's known limit. |

## Contract fidelity

- **FR-012 scratch directories** (`tests/common/mod.rs:598-631`): `scratch_name` hashes pid, a counter and the time
  with a fresh `RandomState` hasher (SipHash keyed from the OS's random source per thread, a new key for each state)
  and prints 16 hex digits with no pid; `TempDir::new` creates through `claims::create_fresh`
  (`DirBuilder::mode(0o700).create`, fails on an existing path) and panics, by name, on a collision. This matches
  research.md R10 and the T044/T048 review check (`RandomState`, not time-derived).
- **FR-012 claim directory** (`tests/common/claims.rs:41-49, 219-271`): `<tmp>/studio-core-test-ports-<euid>`;
  `check_claim_dir` creates with mode 0700 (`AlreadyExists` falls through to the check), then refuses, by name,
  a symbolic link (`symlink_metadata`), a non-directory, a foreign uid and `mode & 0o022 != 0`. A conforming 0755
  directory is accepted, as FR-012 says. `claim_dir` is the only caller that creates it (U4). The two copies are
  byte-identical at HEAD (the packaging test passes, `cmp` in `evidence-diffs.log`), and the shared doc comment
  names no `tests/` path.
- **FR-013**: the manifest declares an `[[example]]` and no `[[bin]]` (`Cargo.toml:26-30`). From a fresh target
  directory, the release build's executables are `studio-dashboard`, `studio-stub` and `studio-desktop`, and nothing
  matching `*fake*` exists in `release/`. `debug/examples` holds the fake after the examples build (reviewer run,
  `check-review-1.log`). No `#20` spec exists in `specs/`, so FR-013's cross-citation is not due yet; examples are
  never part of a default build, so the change is compatible with any `default-members`.
- **FR-013 locator**: the path is derived from `current_exe()` (no `CARGO_BIN_EXE_*`), as T048 asks. The staleness
  rule is R1-01.
- **FR-014**: the example includes `#[path = "../support/claims.rs"]`, and `grep -rn "tests/" crates/studio-core/examples`
  has no match (reviewer run). `src/bin/` is gone from git.
- **FR-015**: the fake writes only `requests.log`; `packaging` asserts that a supervised run leaves no
  `requests-*.log`, with a positive control on `requests.log`.
- **FR-016**: `readiness_race.rs` covers (a) `ready`, (b) `never-ready` with a 300 ms budget, giving `CAUSE_BUDGET`
  and a single launch, and (c) `exit-at-start` with the test's own server bound only after `wait_gone`, giving
  "service exited: exit status: 1" on every attempt, plus a control check that the served contract is `Match`. This
  matches T050 and the scope that PLAN-CORRECTNESS-1-003 (a) sets.
- **D3 layout**: no test file `#[path]`-includes a file that is missing on the base; `tests/common/claims.rs` is
  changed in place, never deleted; the base and scaffold runs compile and fail at run time (re-run `tdd-check.sh`).
- **Scope**: every changed path is in the phase's tasks or its evidence; `src/` library code and `contracts/` are
  unchanged (`evidence-diffs.log`).

## Test quality

- The red commit 73a50b5a failed exactly the 17 new tests for missing behaviour (`red-phase.log`): the stubs'
  `unimplemented!` panics (whose message does not name the path, so `assert_names` fails), the old
  `<label>-<pid>-<n>` name lacking a 16-hex-digit component, the `[[bin]]` entry, the old locator path and
  `requests-0.log`. None failed on a build or setup error; the 285 existing tests passed.
- `git diff 73a50b5a..HEAD -- tests/test_dirs.rs tests/packaging.rs` is empty. Under `tests/common/`, only the stub
  bodies, `TempDir::new` and `fake_service()` changed. No assertion was weakened, skipped or deleted after red.
- Each test asserts observable behaviour and can fail. There is no `#[ignore]`, conditional assertion or swallowed
  error; refusals go through `catch_unwind` and must name the path; positive controls are present (missing path
  before creation, `requests.log` present, `Match` in case (c)).
- The pid check in `assert_unpredictable` skips the random component itself, with a stated reason (a chance match
  about 6% of the time for a two-digit pid). The old name is still refused by both remaining checks, so this is a
  sound tightening, not a loosening.
- The gap in staleness coverage is folded into R1-01.
- `readiness_race.rs` is new in green; FR-017 asks no failing-first test for FR-016.

## Checks run

All on candidate ba4268d29c6eb024bbc04ca25cbe800538d6d887, in a fresh `CARGO_TARGET_DIR` under the session scratch
directory, deleted afterwards. Output: `check-review-1.log`.

| Command | Result |
|---|---|
| `cargo fmt --all --check` | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | exit 0 |
| `cargo test --workspace --frozen` | exit 0: 305 passed, 0 failed, 1 ignored (the existing helper, ignored on the base too) |
| `npm run hygiene` | exit 0, 0 findings, sync-check in sync |
| `.specify/extensions/story/scripts/tdd-check.sh 4` (fresh `STORY_CARGO_TARGET_DIR`) | `pass`, head ba4268d2 (see N-01) |
| `readiness_race`, 100 runs of the test binary while `tdd-check.sh 4` was building and running (4 CPUs) | 100 of 100 passed; run time 389 / 429 / 588 ms (min / median / max). This confirms research.md R11's 100 of 100 at 1cab4f6f (same code) |
| quickstart § Packaging evidence, fresh target directory | release executables: `studio-dashboard`, `studio-stub`, `studio-desktop`; no `*fake*` in `release/`; `debug/examples/studio-fake-service` present after the examples build; `grep -rn "tests/" crates/studio-core/examples`: exit 1 (no match) |
| R1-01 probe, disposable worktree of ba4268d2 (edits never committed, worktree removed) | after a comment line appended to `examples/leftover_parse.rs`: examples build exit 0 without relinking the fake; `packaging` fails 2 of 6; the full `cargo test -p studio-core` fails at `host_exit` |
| two concurrent `cargo test -p studio-core` runs | not run by the reviewer: the implementer's `evidence-concurrent.log` (at 1cab4f6f) shows both passing; the change since then touches no code |
| `pnpm lint` | not run by the reviewer: no frontend file changed in this phase |

## Earlier findings

None: this is round 1.
