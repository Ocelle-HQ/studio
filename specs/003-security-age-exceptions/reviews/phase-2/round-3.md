---
phase: 2
round: 3
reviewer: reviewer-renata
verdict: changes_requested
base: 88f0b81fcad4abaf3b2ce810d7a4d36036469bb4
head: 2e74d6311f5b8375796d204c1a41544e56cf50bd
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene]
---

# Phase 2 review, round 3

The code candidate is `dfc173f`. The red commit is `a0121b1` (tests only, recorded by `red.sh 2 fix-2`). `7c5a00f` adds
the fix note and the red evidence, and HEAD `2e74d63` adds only the red/green check outputs. `git diff --quiet dfc173f
2e74d63 -- scripts docs .github eslint.config.mjs package.json crates Cargo.toml Cargo.lock` is clean. The committed
`tdd-check.json` named head `7c5a00f`, not HEAD, so I reran `tdd-check.sh 2` at `2e74d63`. It reports the same status
and the same two problems. Its outputs are committed with this review.

Summary: R2-12 is resolved. The source check runs before the index read again, a crate from another registry causes
no request to index.crates.io, and the R2-08 `unverified` count still works. The fix has a red test that failed by
assertion at `a0121b1`. The fix is a 5-line reorder and adds nothing new. **The only findings left are R2-01 to R2-04,
which the operator has deferred.** The verdict stays `changes_requested` only because those four are not yet accepted
in writing in the repository and `tdd_check` is `fail`. Once the operator records acceptance of R2-01 to R2-04 at the
phase gate (`accept.sh`), nothing else blocks this phase.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2-01 | blocking | reviews/phase-2/tdd-check.json (rerun at `2e74d63`) | Unchanged. The TDD-check problem is "final tests on base: unusable red evidence (exit 2, expected assertion exit 1)": the new library test files cannot import `osv.mjs` or `check.mjs` at base. The scaffold lane still exits 1 by assertion. Deferred by operator decision. That decision is not yet a written acceptance in the repository. | Written operator acceptance at the gate (`accept.sh`), or `tdd-check.sh` learns about scaffolds (missions 011/014). |
| R2-02 | blocking | reviews/phase-2/tdd-check.json; check-head.log:453, 849, 2879-2887 | Unchanged. The TDD-check problem is "tests fail at HEAD (exit 1)": `cargo-pins.test.mjs` and `rust-toolchain.test.mjs` fail because the clean worktree has no `yaml`. The run also hit the supervisor flake again (`crates/kitty-core/src/supervisor/mod.rs:705`), which passed 3 of 3 times when I ran it alone. None of these files changed in this phase. Deferred by operator decision. | Written operator acceptance, or missions 011/014. |
| R2-03 | blocking | `pnpm hygiene` at `2e74d63` | Unchanged. `pnpm hygiene` exits 1 on exactly the 6 known `private-repo-ref` findings. Nothing else is reported. Deferred to the `main` merge at `/ocelle-land` (tasks.md § Landing condition). | Land triage 011 and merge `main` at landing, or written operator acceptance. |
| R2-04 | blocking | tasks.md § Landing condition; docs/ci.md:210-220 | Unchanged. T036's "CI green except the triage 011 dependency" is not met (the `configFindings` / `parseYaml` main-API conflict, the hygiene proof leg, `Gate: all`). This round did not touch them. I did not read CI. | At landing, per tasks.md § Landing condition, or written operator acceptance. |

There are no new findings this round. R2-13 (note) was accepted in round 2 and is unchanged.

## Contract fidelity

- **R2-12, scripts/supply-chain/check.mjs:403-415 (dfc173f).** In `cargoAgeCheck`, `if (!CRATES_IO_SOURCES.has(c.source))`
  now comes before `registry(ctx, 'cargo', c.name)`. It refuses the crate with "not in index: source ... is not
  crates.io", counts it in `failed` and returns without a request. The `.catch` that counts an `Unverifiable` in
  `unverified` and rethrows it is kept unchanged after the source check. The summary at :427-428 is unchanged. So the
  R2-08 behaviour remains, but it now applies only to crates.io crates, which is the only place an index read happens.
  The diff `4ecaefa..dfc173f -- scripts/supply-chain/check.mjs` is exactly this reorder plus one comment.
- **My probes** used a disposable worktree at `dfc173f`, with extra tests through the existing `online()` and `repo()`
  helpers. I removed them and did not commit them.
  - A `registry+` crate from another registry, with every URL answering 500: exit 1, the refusal, **no** request, no
    "could not verify". This is the committed test.
  - A `sparse+https://my-corp.example/index/` source, with every URL answering 500: exit 1, the refusal, no request.
    To write the source verbatim, I widened the fixture helper inside the probe only. The committed helper writes only
    `registry+` sources verbatim, which is enough for the committed test.
  - Another-registry crate plus a crates.io crate whose index answers 500: one request, to the crates.io crate only.
    The output has both the refusal and "could not verify", and the summary is "2 crates checked, 1 refused, 1 could not
    be verified". Exit 2, as before this phase's round 2. Exit-code precedence did not change.
  - An another-registry crate with the same name as a crates.io crate (`serde@9.9.9` from my-corp next to
    `serde@1.0.229`): the private one is refused. The single index read belongs to the crates.io crate and would happen
    anyway, so the probe leaks nothing new. Exit 1.
  - An another-registry crate when the index answers 404: exit 1, no request.
- **Other `registry()` callers** (:283, :355, :369, :514, :590) handle exception entries that the operator wrote for
  the `cargo` (crates.io) ecosystem. They are not lockfile crates and are unchanged since round 2. The fix does not
  touch them, and they are not part of R2-12.
- **Scope.** Since round 2 only `check.mjs` (`cargoAgeCheck`), `cargo-age.test.mjs` and the phase-2 review records have
  changed. Every task in `## Phase 2:` is ticked (0 open boxes).

Lenses:
- **security:** an outbound request no longer carries the names of crates from other registries. A network failure
  cannot turn a definite refusal into a "could not verify" anymore. The gate fails closed in every case I probed.
- **ci-perf:** the fix removes requests and adds none. `check.mjs --online` took 0.39 s and the supply-chain proof leg
  1.66 s. `pnpm test:scripts` took 5.5 s (502 tests), within round 2's range. The new test uses an injected fetch and
  fake timers.
- **docs-hygiene:** the new test and the code comment hold no absolute paths, user names or private references. The
  host `my-corp.example` is a reserved example domain. A grep of the regenerated logs and `tdd-check.json` for home,
  temp and root paths finds nothing (they use `<tmp>`), so no redaction was needed. `pnpm hygiene` shows only the 6
  known findings, none of them in files this round changed.

## Test quality

- New test: `cargo-age.test.mjs:182`, "a crate from another registry is refused without a crates.io lookup, even when
  every index answers 500 (R2-12)". It asserts exit 1, the exact refusal line, no index.crates.io call (over
  `r.calls`), no "could not verify", and the summary. It checks the observable behaviour (output, exit, outbound calls
  through the injected fetch), with no conditional or skipped assertion.
- Helper changes: `cargoLock` now writes a `registry+` source verbatim, and `online` accepts a routes function. Both
  are additive, and every earlier test passes unchanged.
- Red for the right reason (`check-red-fix-2.log:1113-1125`, rerun by me): exit `2 !== 1`, with "could not verify:
  HTTP 500 from https://index.crates.io/in/te/internal-secret-crate" in the output. The missing behaviour is the cause,
  not the setup. The log's other two failures (:453, :849) are the `yaml` cases of R2-02.
- No weakening after red: `git diff a0121b1..HEAD -- '*.test.mjs'` is empty.
- The R2-08 test (`cargo-age.test.mjs:171`) passes at HEAD, so the `unverified` count still works.

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `tdd-check.sh 2` (rerun by me) | 2e74d63 (code = dfc173f) | **fail**: R2-01, R2-02 (the cargo lane hit the supervisor flake again) |
| `node --test scripts/supply-chain scripts/gate-proof scripts/hygiene` | 2e74d63 | pass, 405/405, 4.5 s |
| `pnpm test:scripts` | 2e74d63 | pass, 502/502, 5.5 s |
| `pnpm lint` | 2e74d63 | pass |
| `pnpm hygiene` | 2e74d63 | **fail**, exit 1: the 6 known `private-repo-ref` findings (R2-03) |
| `node scripts/supply-chain/check.mjs --online` (real network) | 2e74d63 | pass, exit 0: "0 entries (no advisory lookup)", "cargo: 63 crates at least 14 days old", 0.39 s |
| `node scripts/supply-chain/check.mjs` (offline) | 2e74d63 | pass, exit 0 |
| `node scripts/gate-proof.mjs leg --gate supply-chain` | 2e74d63 | pass: clean 0, planted 1, 1.66 s |
| `cargo fmt --all --check`; `cargo clippy --workspace --all-targets -- -D warnings` | 2e74d63 | pass |
| `cargo test -p kitty-core a_child_that_has_exited_beats_a_ready_future` (3 times) | 2e74d63 | pass 3/3. The full lane belongs to the TDD check (R2-02). |
| `node scripts/gate-proof.mjs leg --gate hygiene` | — | **not run**: it is in tasks.md § Landing condition (R2-04) |
| CI check runs for this candidate | — | **not run**: I did not read them. R2-04 is deferred to landing. |
| Disposable R2-12 boundary probes (worktree at `dfc173f`, removed, not committed) | dfc173f | as described in Contract fidelity |

## Earlier findings

| Round 2 | Status | Evidence |
|---|---|---|
| R2-01 | not resolved; deferred by operator decision | still listed in the rerun `tdd-check.json` |
| R2-02 | not resolved; deferred by operator decision | still listed; check-head.log:453, 849, 2879 |
| R2-03 | not resolved; deferred to landing | `pnpm hygiene` exit 1, the 6 known findings |
| R2-04 | not resolved; deferred to landing | tasks.md § Landing condition unchanged |
| R2-12 | **resolved** | check.mjs:405-415; test `cargo-age.test.mjs:182`; red at `a0121b1` (`fix-2` in `red-commits`, exit 1); probes above |
| R2-13 (note) | accepted in round 2, unchanged | — |

What remains: only R2-01 to R2-04, all deferred by operator decision. No code change is requested. The phase can pass
the gate once the operator accepts those four in writing with `accept.sh`.
