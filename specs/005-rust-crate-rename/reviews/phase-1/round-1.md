---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: ebf38d1650531663533d163bced9ecc7d59668da
head: 65f190636a0573ea27b1d2e84e62f26cec6de6df
tdd_check: fail
lenses: [security, rust-host, ci-perf, docs-hygiene, frontend]
---

# Phase 1 review, round 1

Lenses: `review-plan.mjs phase 1` gives `security`, `rust-host`, `ci-perf` (it drops `docs-hygiene` and `frontend`
for this phase by path); the caller's `lenses=` input adds `docs-hygiene` and `frontend`, so all five were applied.
Architect Andy: `architecture-check.sh required` prints `{"applicable":false}`, so no receipt is bound.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | red-first | rust-host | specs/005-rust-crate-rename/reviews/phase-1/tdd-check.json:1 | tdd-check (rerun by this review at 65f19063) reports `status: fail`, with a single problem, in check 2: "final tests on base: unusable red evidence (exit 2, expected assertion exit 1): no scaffold.sha: no rule counts an unusable base run as red without a scaffold run; cargo: ... the scaffold run gives no assertion red for" the 23 moved test files. Check 1 (red 963ad631, exit 1) and check 4 (head, exit 0) pass. The cause matches tasks.md:75 ("TDD layout", phase 1 row): on base the overlaid `crates/studio-*/tests/**` are not workspace members, so cargo runs none of them (23 "not in a workspace member package" lines), and the node lane's only failure is the gate-proof anchor test (`not ok 36`, ENOENT on `crates/studio-core/Cargo.toml`). This is the check-2 result that the operator decided in advance to accept at gate "phase 1" (analysis Q2, Q5 (a); T006 (a)). No other blocking item was found. | No code change. The operator decides on acceptance with `.specify/extensions/story/scripts/accept.sh 1`, per tasks.md "TDD layout"/T006 (a). Until then the phase cannot be approved: `verdict.sh` rejects an approval while tdd-check fails. |
| R1-02 | note | docs-hygiene | security | specs/005-rust-crate-rename/evidence/t003-merge.md:6 | It says 82b1ba9d "pins `block-buffer` in the root `Cargo.toml` and `Cargo.lock`". `git show 82b1ba9d -- Cargo.toml` changes only the date comment on the `sha2` pin. The `block-buffer` 0.12.2 hold exists only in `Cargo.lock:58` (unchanged by this phase). A future `cargo update` can move it, and the supply-chain age gate is what stops that. | Optional: correct the wording when the file is next touched. Not a phase-1 defect. |
| R1-03 | note | scope | ci-perf | crates/studio-core/tests/latency.rs:3 | The doc comment's run command `cargo test -p kitty-core --test latency -- --ignored` now names a package that does not exist. Planned for the phase-3 sweep (T046, "every remaining comment or message in `crates/studio-*/tests/**`"); README `crates/kitty-*` paths are covered by T045. | None in phase 1; check in the phase 3 review. |
| R1-04 | note | other | ci-perf | gates/plants/rust/plant.json, gates/plants/hygiene/plant.json | This review did not re-prove the retargeted plants with `gate-proof.mjs local`. The plan puts that in phase 4 (T056). For phase 1, the anchor test in `scripts/gate-proof/gate-proof.test.mjs` ("every committed edit-overlay anchor occurs exactly once") passes at HEAD and fails on base, so the retargets resolve. | None; T056 re-proves them. |

## Contract fidelity

- FR-001 / FR-002 / US1-1, US1-3: root `Cargo.toml` `members` names `crates/studio-core`, `crates/studio-stub` and
  the two app paths. The four packages are named `studio-core`, `studio-stub`, `studio-desktop` and
  `studio-dashboard`. The dev-dependencies point at `../studio-*`, and the fake-service `[[bin]] path` is
  `src/bin/studio-fake-service.rs`. The two `[[bin]] name`s stay `kitty-fake-service` / `kitty-stub`, as T011 says
  (phase 2 renames them). `workspace.rs` asserts the four names and four manifest paths through `cargo metadata`.
- T012: I checked every moved file. With only `kitty_core`→`studio_core` and `kitty_stub`→`studio_stub` applied to
  the base copy, its sorted lines equal HEAD's for every file except the two `Cargo.toml`s and `workspace.rs`, which
  carry the T008/T011 edits. So the moves carry no behaviour change; the only extra differences are
  rustfmt import reorders. `git grep kitty_core\|kitty_stub` in `crates/` and `apps/` returns nothing.
- T013 / research R3: the `Cargo.lock` diff only replaces the four workspace package entries (dependency lists
  renamed). No registry package changed. `--frozen` builds, clippy and tests succeed.
- T014 (FR-008): rust plant targets `crates/studio-core/src/lib.rs` (x2) and `crates/studio-core/tests/plant_test_rust.rs`;
  hygiene caret-pin target `crates/studio-core/Cargo.toml`.
- T015: `CODE_FILES` entries renamed in order; `LEGACY` untouched; `legacy-refs.test.mjs` passes.
- T016 / R2: `git diff -M --name-status base..HEAD -- crates` gives 44 `R`, no `D`/`A`.
- Scope: every changed file outside `crates/` is one of the phase's listed paths (root and app manifests,
  lock file, the two plants, `legacy-refs.mjs`, `tasks.md` ticks for T007–T019, evidence and review records).
- Operator decision on T003 (`evidence/t003-merge.md`): the SHA-256 known-answer test
  `contract::tests::digest_is_standard_sha256` moved with `contract.rs` (R100, identical to 82b1ba9d's content).
  It is now at `crates/studio-core/src/contract.rs:387`. It **runs and passes** there:
  `cargo test -p studio-core --lib --frozen -- --exact contract::tests::digest_is_standard_sha256` gave "1 passed;
  0 failed; 61 filtered out" at 65f19063, and it is in the 62-test `studio_core` lib run of the full workspace
  test. Its expected value `44136fa3...aaff8a` equals `printf '{}' | sha256sum`, so the test can fail. The
  `block-buffer` 0.12.2 entry in `Cargo.lock` is unchanged.
- Security lens: no new dependency or version, no workflow change, the pins hold, and discovery/headers/env names
  are untouched (phase 2). Rust-host lens: no loopback, Host/Origin, supervision or panic code changed (all
  `src/` files R100 except the fake-service `use` lines). CI-perf: nothing under `.github/` names the old
  paths or packages, and no gate is skipped. Docs-hygiene: no absolute home, root or temp path appears in any
  changed file, and the logs are redacted. Frontend: the phase touches no Lit or Svelte file, so there is nothing to
  inspect.

## Test quality

- Red commit 963ad631 changes only `crates/kitty-core/tests/workspace.rs` (T008). `red-phase.log` shows both
  workspace tests failing on assertions (`left: {"kitty-core", ...} right: {"studio-core", ...}`, and the manifest
  path test). There is no compile error.
- `git diff 963ad631:crates/kitty-core/tests/workspace.rs HEAD:crates/studio-core/tests/workspace.rs` is empty, so
  the test was not changed after red.
- FR-007: no test was removed, skipped or weakened. Apart from `workspace.rs` (stricter names and paths), the moved
  test files differ from base only in library paths and import order. The only `#[ignore]` (`latency.rs:34`, an
  NFR measurement) is on base unchanged. Test counts per binary are the same as on base.
- Check 2 is blind to the moved tests by construction (R1-01). Check 1, the anchor test and the rename listing
  stand in for it, as the plan states.

## Checks run

All checks ran on candidate `65f190636a0573ea27b1d2e84e62f26cec6de6df`.

| Command | Result |
|---------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (rerun; the committed json recorded head 107201f6) | `fail`: check 2 only (R1-01); red exit 1, head exit 0 |
| `cargo fmt --all --check` | pass (exit 0) |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | pass (exit 0) |
| `cargo test --workspace --frozen` | pass (exit 0; 0 failed in every binary) |
| `cargo test -p studio-core --lib --frozen -- --exact contract::tests::digest_is_standard_sha256` | pass (1 passed) |
| worktree without `node_modules`: `node .github/scripts/locked-fetch.mjs yaml ajv` | pass (exit 0) |
| same: `node --test scripts/hygiene/legacy-refs.test.mjs scripts/gate-proof/gate-proof.test.mjs` | pass (53/53, 0 skipped) |
| same: `node tooling/speckit/bin/sync-check.mjs` | pass (in sync) |
| same: `node scripts/check-hygiene.mjs` (the hygiene gate behind `npm run hygiene`) | pass (0 findings; base had 0) |
| `git diff -M --name-status base..HEAD -- crates` | 44 `R`, 0 `D`/`A` |
| `node scripts/gate-proof.mjs local --only rust` / `--only hygiene` | not run: phase 4 task (T056); see R1-04 |
| full Node suite (`story-test.sh` node lane) | ran inside tdd-check's head run (head exit 0); not run separately |

## Earlier findings

None: this is round 1.
