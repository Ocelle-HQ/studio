---
phase: 3
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 670fa4810d4fc16469c4680adf02731d2d008aab
head: 3816f7342512b3721ba7feab4f5c174d746ae7e1
tdd_check: fail
lenses: [contract, rust-host, svelte, lit]
architecture_receipt: architecture-1.json
architecture_digest: sha256:810bae755dc230d4e01f896d03d9b423c8492b057cad931d4111cb7a7614874d
---

# Phase 3 review, round 1

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | red-first | contract | specs/030-tool-vocabulary/reviews/phase-3/tdd-check.json; packages/mission-shell/test/logic/settings-parity.test.ts:48 | `tdd-check.sh 3`, rerun by this review on HEAD 3816f734, gives `status: fail`. Its problem: "final tests on base: unusable red evidence (exit 2, expected assertion exit 1)". On base, svelte-check and the logic project fail on `@moes-media/mission-ui/src/contract/settings/index` with TS2307 and "Cannot find package". The tool classifies that as `missing-package`, and its module-not-found rule (FR-018) accepts only relative or path specifiers. The red evidence itself looks sound to me: on the scaffold 30b1d6f4 the final tests exit 1 (`final_tests_on_scaffold_exit: 1`), and in the red log 24 of 26 tests fail with `not implemented` from scaffold bodies (`red-phase.log` line 16126). The bare deep-path specifier is what plan D6 and tasks T018 require (plan.md:50, :156). So this is a gap between the plan's required import and the red/green tool, not a test that cannot fail. This review cannot waive a `fail` status. | One of the following: (a) the operator accepts this tdd-check gap for phase 3 in writing (for example a recorded gate decision that the deep-path bare specifier, missing on base and red on the scaffold, is accepted red evidence), and the next round cites that record; or (b) the tdd-check base-run rule is extended, in a reviewed tooling change, to accept a workspace-package deep path whose target file is missing on base, present at HEAD and red on the scaffold, and tdd-check is rerun. Do not change the test's import: the plan requires the deep path. |
| R1-02 | note | docs-hygiene | contract | specs/030-tool-vocabulary/reviews/phase-3/evidence.md:5 | The evidence says "Base: `94f34080` (`base.sha`)". `base.sha` holds 670fa481, and 94f34080 is the commit that records it. Andy noted the same slip. | Correct it the next time the evidence is touched. |
| ARCH-013 | note | scope | contract | eslint.data-driven.config.mjs; plan.md § Technical Context Constraints | (Andy) `pnpm lint:data-driven` does not enforce the settings-literal rule for settings-only words. A probe adding `'tools.edit-path'` to a shell source leaves it at exit 0. Phase 3 adds no shell source. | (Andy) In phase 4, do not cite a clean lint:data-driven as proof of the settings-literal rule. Show by a grep over packages/mission-shell/src, or by a logic test, that no shell source spells a settings literal. |

ARCH-012 (contract amendment 98cd22ff outside the phase 3 paths) was overruled by the operator, recorded in `architecture-1-decision.md` (`overruled: ["ARCH-012"]` from `architecture-check.sh phase-status 3`). It is not copied as a blocker. `architecture-check.sh phase-status 3` on HEAD: `ready: true`, `blocking: 0`, `operator_required: 0`, exit 0.

## Contract fidelity

- **Tasks.** T018 to T025 are all ticked, and the work is present. The tasks.md diff over the phase changes tick boxes only. The 98cd22ff contract pin (README, eleven fixtures, `settings_parity.rs`) lies outside the phase 3 paths. ARCH-012 covers it, and the operator has overruled that finding. `studio_core::settings` (crates/studio-core/src) is unchanged.
- **Deep path and boundaries (plan D6, constitution I and II).** `contract/settings/*.ts` imports only relative siblings. `index.ts` holds re-exports only. `packages/mission-ui/src/index.ts` adds one `export *` for screens. The test's module-graph guard asserts that no bare specifier is reached (settings-parity.test.ts:1070). There is no I/O in src, and `lint:no-io` exits 0.
- **FR-009.** `CapabilitySet` is `ReadonlySet<Capability>`. `hostLabel` sits beside it on `CapabilityDocument`. `rules.ts` and `validate.ts` take only the set. A test asserts that the set has no label member (test:805).
- **Result validator (plan D7).** I read `validate.ts` line by line against `crates/studio-core/src/settings/validate.rs`. They match on every point: `hostMayAnswer` per code, the echo of `requestId` and `projectId`, apply with no value only, the snapshot project rules and device-without-edit-path, the inventory location rule, the testTool identity (TS checks a TestToolRequest by its `candidate` member, the counterpart of Rust's `HostRequest::TestTool` match), and browse accepted after its decoder checks the location.
- **Canonical writer (ARCH-011).** `compareCodePoints` walks code points. Keys and strings are written with `JSON.stringify`, which is the serde_json escaping for strings without a lone surrogate. The only number written is `schemaVersion`, as the literal 1.
- **Decoders (ARCH-010 choices 1 to 5, rule U2).** `isUtcTime` (one anchored ASCII regex) agrees with Rust `is_utc_time`. `schemaVersionIsOne` agrees with `as_f64() == Some(1.0)`. `deviceAt` rejects the smallest unknown tool as `unknown-tool`, then decodes in table order. `checkPatch` follows the FR-024 step order. `projectAt` requires a non-empty `projectId`.
- **Boundary probes of my own.** I bundled the settings modules with esbuild into the session scratchpad. Nothing was committed and the tree was not touched. I then probed the validators with valid and invalid cases:
  - Patches:
    - a relative device location gives `invalid-value` at `/set/tools.git.customLocation`;
    - reset of `tools.bzr.customLocation` gives `unknown-tool`;
    - `set: []` gives `malformed-patch` at `/set`;
    - a project scope with no id gives `invalid-scope` at `""`;
    - a project patch setting an application field gives `invalid-scope` at that key;
    - `tools.customLocation` gives `unknown-field`;
    - a bad scope together with an unknown key gives `invalid-scope` first;
    - `schemaVersion` 1.0 is accepted.
  - Results:
    - a testTool answer with a location and no edit-path, and one for a tool mismatch, both give `malformed-answer`;
    - apply with a value, and apply with the shell code `stale`, give `malformed-answer`;
    - read `cancelled` gives `malformed-answer`, and browse `cancelled` passes;
    - a relative browse location, an extra echoed `projectId`, an unknown code, and a snapshot device with no edit-path each give `malformed-answer`.
  - Others:
    - a `constructor` key is `unknown-field`;
    - an untested row with a time, a full-width digit in a time, and a trailing newline after a time are each `invalid-value`;
    - an astral key sorts after U+FFFF.

  Every result matches the contract and the Rust rules.

## Test quality

- The scaffold 30b1d6f4 adds signatures, constants and types only. Every function body throws `not implemented`, and it touches no test file. The final tests fail against it (`final_tests_on_scaffold_exit: 1`).
- Red ab764e2e is tests only. 24 of 26 tests fail with `Error: not implemented (n arguments)`, which means missing behaviour, not a setup error. The two tests that pass on the scaffold are the module-graph guard (plan D6: a guard) and the README table check against the in-test FR-022 list. Its module-linked counterpart is red.
- `git diff ab764e2e..HEAD -- packages/mission-shell/test` is empty. No test was weakened, skipped or loosened after red.
- The assertions are on the unit's observable output. The early `if (!decoded.ok) return;` guards follow an `expect(decoded.ok).toBe(true)` that fails first, so no assertion is conditional. There is no `skip` or `only`, no snapshot-only assertion and no mock. The harness wraps throws into a failure message that names the file, so errors are not swallowed.
- Coverage: the strict fixture format with negative cases, the minimum list, the availability coverage (FR-004), canonical and derived comparison, `validateResult` on every `result:*` fixture, both D13 controls, the canonicalString control, FR-020, FR-022 locations, FR-009, the BrowseRequest identity case, the schemaVersion spellings, prototype keys, literal canonical bytes, the field ownership table (US4 scenario 4) and the module graph. The phase has no events or keyboard paths; screens come in later phases.
- The red/green tool's own verdict is `fail` (R1-01).

## Checks run

All on candidate HEAD `3816f7342512b3721ba7feab4f5c174d746ae7e1`, with a clean source tree. Its code is identical to e014cb90; only review files changed after that.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 3` (rerun, because the committed tdd-check.json had head 8f9d51c4) | `status: fail` (R1-01); scaffold exit 1, head exit 0 |
| `pnpm --filter @moes-media/mission-shell exec vitest run --project logic settings-parity` | 26 passed, exit 0 |
| `pnpm --filter @moes-media/mission-shell test:logic` | 19 files, 447 tests passed, exit 0 |
| `pnpm --filter @moes-media/mission-shell typecheck` (svelte-check) | 0 errors, 0 warnings, exit 0 |
| scoped `pnpm exec tsc --noEmit --strict ...` of quickstart § 2 over `contract/settings/*.ts` | exit 0 |
| `pnpm lint:no-io` | exit 0 |
| `pnpm lint:data-driven` | exit 0 |
| `pnpm lint` | exit 0 |
| `npm run hygiene` | sync-check in sync, 0 findings, exit 0 |
| `pnpm contract:check` | exit 0 |
| `cargo fmt --all --check` | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` (isolated target dir) | exit 0 |
| `cargo test --workspace --frozen` (isolated target dir) | exit 0; settings_parity 8, settings_health 9, settings_canonical ok |
| `pnpm --filter @moes-media/mission-ui typecheck` | not run: dormant gate (#9 to #14), as the tasks direct |
| mission-shell browser project `unit`, mission-ui vitest projects | not run: #69, not in CI |
| `node --test` script suites | not run: no tooling script changed in this phase |

My first tdd-check rerun was stopped at its time limit. I removed its leftover worktree, reran it to completion, and the result above is from the complete run.

## Earlier findings

None: this is round 1.
