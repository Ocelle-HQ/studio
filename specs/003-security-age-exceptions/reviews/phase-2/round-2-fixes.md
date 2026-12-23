# Phase 2, review round 2: fixes

Review: [round-2.md](round-2.md). Red commit `a0121b1` (tests only), recorded by `red.sh 2 fix-2`
(`"tests_only": true, "red": true, "recorded": true, "exit_code": 1`, log [red-fix-2.log](red-fix-2.log)): the new
R2-12 test fails by assertion (exit 2 where 1 is expected; the output says "could not verify: HTTP 500 from
https://index.crates.io/in/te/internal-secret-crate" instead of the "is not crates.io" refusal). The log's two other
failures are the known `yaml`-less clean-worktree failures of R2-02 (`cargo-pins.test.mjs`, `rust-toolchain.test.mjs`),
not this round's test.

Fix commit `dfc173f` is the tested candidate.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R2-01 | deferred: operator decision (a), relayed by the orchestrator, as in round 1. A tooling issue (`tdd-check.sh` and scaffolds), fixed by missions 011/014; no change to this phase's code. | none | — |
| R2-02 | deferred: operator decision (a), relayed by the orchestrator, as in round 1. A tooling issue (no `yaml` in the runner's clean worktree), fixed by missions 011/014, plus the known supervisor flake (`crates/kitty-core/src/supervisor/mod.rs:705`); no change to this phase's code. | none | — |
| R2-03 | deferred: operator decision (a), relayed by the orchestrator, as in round 1. Waits on the `main` merge at `/ocelle-land` (triage 011); already in tasks.md § Landing condition. | none | — |
| R2-04 | deferred: operator decision (a), relayed by the orchestrator, as in round 1. Waits on the `main` merge at `/ocelle-land` (the `configFindings` API conflict, the hygiene proof leg, `Gate: all`); already in tasks.md § Landing condition. The `parseYaml` call in `configFindings` is not touched in this round, and `main` is not merged. | none | — |
| R2-12 | fixed. `cargoAgeCheck` checks the crate's source against `CRATES_IO_SOURCES` again **before** the index read: a crate from another registry is refused ("not in index: source ... is not crates.io", exit 1) without any request, so its name is not sent to index.crates.io and an index error cannot turn the refusal into exit 2. The R2-08 `unverified` count and the summary wording are kept, and the R2-08 test stays green. | `cargo-age.test.mjs`: "a crate from another registry is refused without a crates.io lookup, even when every index answers 500 (R2-12)" (`internal-secret-crate` from `registry+https://my-corp.example/index`, every URL answers 500; asserts exit 1, the refusal line, no index.crates.io request, no "could not verify", and the summary "1 crates checked, 1 refused"). The test helpers gained a `registry+` source in `cargoLock` and a function form of `routes` in `online`. | scripts/supply-chain/check.mjs (`cargoAgeCheck`); scripts/supply-chain/cargo-age.test.mjs |
| R2-13 | no change (note, accepted by the reviewer) | — | — |

## Checks on the tested candidate `dfc173f`

| Command | Result |
|---|---|
| `node --test scripts/supply-chain scripts/gate-proof scripts/hygiene` | pass, 405/405, about 3 s |
| `pnpm test:scripts` | pass, 502/502 |
| `pnpm lint` | pass (exit 0) |
| `node scripts/gate-proof.mjs leg --gate supply-chain` | pass: `supply-chain proven (clean 0, planted 1)` |
| `node scripts/supply-chain/check.mjs --online` (real network) | pass, exit 0: "0 entries (no advisory lookup)", "cargo: 63 crates at least 14 days old" |
