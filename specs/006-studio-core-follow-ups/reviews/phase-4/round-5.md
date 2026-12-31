---
phase: 4
round: 5
reviewer: reviewer-renata
verdict: approved
base: f22923a036f44dd20b7cad41740f68922dadda10
head: 3d5a4de1f68135fbfce6d1c439ddbca093c3c4a0
tdd_check: pass
lenses: [rust-host, ci-perf, docs-hygiene]
---

# Phase 4 review, round 5

This round reviews the fix round that followed the operator round `round-4.md` (OP-03 and OP-04, the SonarCloud
fold). The change under review is `git diff f22923a0..3d5a4de1`. The fix-round commits are a0393b66 (OP-03), 236ba27a
(OP-04), c8ef056f (fix note and round 4 evidence) and 3d5a4de1 (regenerated check outputs). The plan tool
(`review-plan.mjs phase 4`) gives the lenses `rust-host`, `ci-perf` and `docs-hygiene`. `ci-perf` applies again
because the new `.sonarcloud.properties` is an analysis setting. `architecture-check.sh required` prints
`{"applicable":false}`, so this round binds no Architect Andy receipt.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| N-01 | note | other | ci-perf | PR #91, commit 3d5a4de1 | At review time the candidate has two completed check suites on GitHub: `sonarqubecloud` (SonarCloud Code Analysis "Quality Gate passed", SonarCloud "No new alerts") and `github-advanced-security`. It has no GitHub Actions workflow run for this head yet (`actions/runs?head_sha=3d5a4de1` is empty), so `Gate: all` has not run on this head. The diff since a9efbf01, which passed 24 of 24 jobs, is one comment line in a test, one new properties file and review records. This review ran the local equivalents itself (Checks run). | None for this phase. The landing step must not count `Gate: all` as green for 3d5a4de1 until CI has actually run on it. |

## Contract fidelity

- **OP-03, option 1B** (`round-4.md`): `crates/studio-core/tests/owner_scan_blocking.rs:86` now reads
  `std::thread::sleep(SCAN); // NOSONAR S7488: deliberate; supervisor moves it off the runtime (FR-008, SC-004)`.
  - The diff of a0393b66 is that one line, and the sleep is still a blocking `std::thread::sleep`. No line was added
    above it, so the issue stays on line 86.
  - The comment is accurate. The supervisor runs the injected probe through
    `tokio::task::spawn_blocking(move || probe(pgid, port))` (`crates/studio-core/src/supervisor/mod.rs:703-705`).
    An async sleep in the test would let it pass even if that call ran on the runtime thread, so keeping the blocking
    sleep is right.
  - The suppression follows the repository's existing in-code form: rule id plus reason, as in
    `scripts/check-hygiene.mjs:46` and `scripts/hygiene/fixture-repo.mjs:14`. The line is 120 columns and
    `cargo fmt --all --check` accepts it.
- **OP-04, option 2A** (`round-4.md`): the new root `.sonarcloud.properties` (236ba27a, 7 lines) sets only
  `sonar.cpd.exclusions=crates/studio-core/examples/support/**`.
  - `crates/studio-core/examples/support/` holds only `claims.rs`. `cmp` with `tests/common/claims.rs` at 3d5a4de1
    reports them byte-identical, as D3 (plan.md, Operator decisions D1 to D3) and FR-014 (spec.md:318) require.
  - The comment names D3 and FR-014 correctly and says why the copy exists.
  - The setting removes the directory from copy/paste detection only. Issues, coverage and the rest of the analysis
    still cover it, so no rule check is weakened.
  - This is SonarCloud automatic analysis: the repository has no `sonar-project.properties` and no scanner step in
    `.github/workflows/`, so the root `.sonarcloud.properties` is the file that analysis reads.
  - The effect can be seen on GitHub. On 3d5a4de1, SonarCloud Code Analysis reports "Quality Gate passed" (read with
    the REST check-runs endpoint, read-only), where a9efbf01 failed on reliability and duplication.
- **Scope.** Since round 3's head eeee2a66, the only commits of this feature that change files outside `specs/` are
  a0393b66 (one line in `owner_scan_blocking.rs`) and 236ba27a (`.sonarcloud.properties`). The other paths listed by
  `review-plan.mjs` (`.github/workflows/ci.yml`, `scripts/gate-proof*`, `tooling/speckit/*`, `triage/02*`,
  `.specify/memory/constitution.md` and others) arrive through the merges of `origin/main` (52477f33, 5d2930a8).
  `git diff 52477f33^2 HEAD` over those directories shows only this feature's own run summary, log entry and triage
  record. Library code, `contracts/`, the manifests and `tests/common/` did not change in the fix round. `tasks.md`
  has no round 4 tasks; all 16 task lines of `## Phase 4:` are ticked.
- **Constitution.** Principle VIII: both findings are non-behavioural (a comment and an analysis setting), so the fix
  round rightly has no red commit and `red-commits` gains no `fix-4` entry. Principle II and the rust-host host rules
  are not touched: no host, adapter, spawn site or reader changed. The earlier rounds' contract-fidelity points on
  FR-012 to FR-016 still hold, because the fix touches none of that code.

## Test quality

- The only test change since round 3 is the trailing comment on line 86 of `owner_scan_blocking.rs`. The test keeps
  its assertions: the probe ran, the outcome is `Ready`, a tick was due during the scan, and the worst lateness is
  at most `MAX_LATE`. No test was weakened, skipped or deleted after its red commit. The red commits 73a50b5a
  (phase) and 22c6fc8a (fix-2) are unchanged, and the regenerated `check-red-phase.log` and `check-red-fix-2.log`
  show both still exit 1 against the current tooling.
- The test still measures the right thing: in this review's run it reported a worst lateness of 1.507 ms over 27
  ticks during the 300 ms scan (`timing: owner_scan_blocking` line), well under 50 ms.
- The one ignored test in the suite, `latency.rs::change_relay_latency` (`#[ignore = "NFR-003 measurement, not a
  gate"]`), is older than the phase base and is outside this change.

## Checks run

All on candidate 3d5a4de1f68135fbfce6d1c439ddbca093c3c4a0. The only uncommitted files during the runs were the check outputs under this directory; no source, test or manifest file differed from the commit.

| Command | Result |
|---------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 4`, with `STORY_CARGO_TARGET_DIR` set to a fresh scratch directory | `pass`, `head` 3d5a4de1, red commits `phase` and `fix-2` exit 1, final tests on base exit 1 (counted 1), on scaffold exit 1, head exit 0, no problems. This run wrote the uncommitted `tdd-check.json` and `check-*.log` in this directory. |
| `cargo fmt --all --check` | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` (fresh target directory) | exit 0 |
| `cargo build -p studio-core --examples --frozen`, then `cargo test --workspace --frozen` (same fresh target) | exit 0. 39 `test result: ok`, no failures; one ignored, older than the phase. |
| `cargo test -p studio-core --frozen --test owner_scan_blocking -- --nocapture` | 1 passed. Worst lateness 1.507 ms over 27 ticks. |
| `npm run hygiene` (`sync-check.mjs` and `check-hygiene.mjs`) | exit 0, 0 findings. Rerun after this file and the regenerated logs were written: 0 findings. |
| `pnpm lint` | exit 0 |
| `node --test scripts/gate-proof/gate-proof.test.mjs tooling/speckit/test/constitution-ii.test.mjs` | 100 tests, 100 pass |
| GitHub check suites for 3d5a4de1, REST, read-only | `sonarqubecloud` success (Quality Gate passed), `github-advanced-security` success. No Actions workflow run yet (note N-01). |

Before the recorded `tdd-check.sh` run, a first run on the same candidate also returned `pass`, with identical
fields. It did not set `STORY_CARGO_TARGET_DIR`, so it built into the main checkout's shared `target/` rather than a
fresh one. That is why this review reran it with a fresh directory and records only the second run.

## Earlier findings

- **OP-03 (blocking, round 4): resolved.** a0393b66 adds the in-code `NOSONAR S7488` comment, with the reason, on the
  line of the issue. It makes no other change, and the sleep stays blocking. SonarCloud reports no new alerts on
  3d5a4de1. Non-behavioural, so no red commit is due.
- **OP-04 (blocking, round 4): resolved.** 236ba27a adds the root `.sonarcloud.properties` with exactly the operator's
  exclusion and a comment citing D3 and FR-014. D3 is kept (the byte-identical copy is still present). The SonarCloud
  quality gate passes on 3d5a4de1. Non-behavioural, so no red commit is due.
