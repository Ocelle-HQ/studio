---
scope: landing
round: 1
reviewer: reviewer-renata
verdict: approved
base: d4d06504d6e3bbb146d2767c26196ee2b7ef2790
head: ecf2bef2812e2853272cd3a31dc9bd3e4869cbc0
tdd_check: fail
lenses: [contract, rust-host, svelte, lit, security]
---

# Landing review, round 1

This round reviews the integrated diff `origin/main...HEAD` as one change, from scratch. `origin/main` is at d4d06504,
which is also the merge base. HEAD ecf2bef2 is the candidate CI tested (run 52827168567, attempt 1: 24 of 24 jobs
passed and the SonarCloud gate passed). The class is `cross-runtime-contract`, and `review-plan.mjs current` gives the
lenses contract, rust-host, svelte, lit and security. The brief covers correctness and fail-closed behaviour,
compatibility between Rust, TypeScript and the published contract, the lenses, and test quality.

The substantive change:

- The published contract `contracts/studio/settings/README.md`, with 136 fixtures under `fixtures/`.
- `studio_core::settings` in `crates/studio-core/src/settings/` (nine modules) and three integration suites
  (`settings_parity.rs`, `settings_canonical.rs`, `settings_health.rs`).
- `packages/mission-ui/src/contract/settings/` (seven modules) and one `export *` line in the mission-ui root.
- In mission-shell: seven optional `ShellHost` members (`src/core/host.ts`), the guarded entry points
  (`src/settings/host-settings.ts`), the late-result helper (`src/core/late-results.ts`), the fixture host
  (`src/client/settings-fixture.ts`), the `./shell` and `./testing` re-exports, and five logic suites.
- Two fixture-boundary patterns and one ignore in `eslint.config.mjs`.

The rest of the diff is spec, plan, review and evidence records, the triage record and the run summary.

Architect Andy applies to this feature (`landing_architecture_review: true`). The landing receipt comes later in the
`/ocelle-land` order: after the retrospective, on the final candidate (`ocelle-land` § 4 step 2).
`architecture-check.sh landing-status` reports that `reviews/landing/architecture-1.json` does not exist yet. This
round therefore binds no receipt. The phase receipts were bound and checked by each phase's own review.

On `tdd_check: fail`: the committed `tdd-check.json` results are phase 1 `exempt` (`no-behaviour`, data and
documentation only, which I find justified), phase 2 `pass`, phase 3 `fail` and phase 4 `pass`. Phase 3 fails on one
problem only: "final tests on base: unusable red evidence". On the base, the deep package specifier
`@moes-media/mission-ui/src/contract/settings/index` does not resolve. The tool classifies that as `missing-package`,
and its module-not-found rule accepts only relative specifiers. I checked the phase 3 evidence myself:

- On the scaffold 30b1d6f4 the final tests exit 1 with `Error: not implemented`, which is missing behaviour and not a
  setup error (`red-phase.log`, `check-final-tests-on-scaffold.log`).
- `git diff ab764e2e..HEAD -- packages/mission-shell/test/logic/settings-parity.test.ts` is empty.

The operator accepted phase 3 in writing at its round 1 (`reviews/phase-3/operator-accepted.md`, 2026-12-30T19:12:08Z).
Landing precedent (012, 021, 026) records the committed `fail` and approves when the operator has accepted the
cause. I did not rerun `tdd-check.sh`, because it writes phase evidence outside the landing scope. `units.sh
--require-all` exits 0 and `units.sh` prints `[]`. `verdict.sh` gives `ok: true` for phases 1 to 4: phases 1, 2 and 4
approved, phase 3 `changes_requested` and accepted by the operator.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| L1-01 | note | contract-fidelity | svelte | packages/mission-shell/src/settings/host-settings.ts:97, :83; packages/mission-ui/src/contract/settings/decode.ts:81-88 | Both guarded paths decode the host's answer outside the try. In `safeCapabilities` that is `decodeCapabilities(document)`. In `callAndValidate` it is `validateResult`. The decoders' `run()` rethrows anything that is not a decode `Failure`. So an answer object whose property getter throws, or a `Proxy` whose `ownKeys` trap throws, lets the exception escape. I checked this with a disposable probe: `capabilities: () => ({ get schemaVersion() { throw … } })` makes `safeCapabilities` reject with that error. A `readToolInventory` answer with a throwing `outcome` getter does the same, and so does a throwing getter on the apply detail. US2 scenario 2 and US5 scenario 4 say that no error escapes for an answer that does not decode. This is fail-loud, not fail-open: nothing is granted, and no answer is accepted. Both hosts that are planned (016 Tauri IPC, 017 HTTP JSON) hand the shell JSON-parsed data, which cannot hold getters or proxies, and the `ShellHost` types say `JsonValue`. It also follows the R5-11 rule of guarding only the host call. | None for this PR. A follow-up could treat a non-`Failure` exception thrown while decoding a host value as the host's failure: the empty set for capabilities, and `malformed-answer` or `host-failed` for the six entry points. It could also write down that hosts must answer plain JSON data. |
| L1-02 | note | contract-fidelity | svelte | packages/mission-shell/src/settings/host-settings.ts:59-62, :107 | `precheck` treats a member as present when it `!== undefined`. A member set to `null` therefore passes step 2. Then `host.member?.(…)` returns `undefined`, and the answer is `malformed-answer` instead of the contract's `not-available` (§ Entry points, step 2). A non-function member answers `host-failed`. The `ShellHost` type rules both out, and the host is still not reached, so this is fail-closed. | None for this PR; a later edit could test `typeof member === 'function'`. |
| L1-03 | note | contract-fidelity | contract | packages/mission-shell/src/core/late-results.ts:52-57 | `issue(subject, { projectBound: true, projectId: '' })` returns the envelope `{ requestId, projectId: '' }`, and `accept` then accepts an answer stamped `''`. FR-025 and the contract's RequestEnvelope require a non-empty project identity, and `decodeEnvelope` rejects `''`. An injected `nextId` that returns `''` or repeats an id is not checked either. Both values come from the caller (029), not from a host, so no host answer can exploit this. | None for this PR; 029 should pass only the open project's non-empty identity. A guard in `issue` would be cheap. |

## Contract fidelity

- **One contract, two runtimes (FR-002, FR-003, FR-005, constitution III).** I read the Rust and TypeScript decoders
  side by side against README § Decode order and errors. They match on:
  - the JSON-type step and the tagged-union discriminator (`source`, `candidate`, `outcome`);
  - the smallest unknown key by code point (`code_point_order` over `chars`, and `compareCodePoints` over
    `codePointAt`);
  - known keys in table order, and arrays by index with the uniqueness check at the key field;
  - the FR-024 patch step order, with `set` keys in code-point order and then `reset` in order;
  - the snapshot's `device.tools` rule: the smallest unknown tool first, then table order;
  - rule U2 for `project.projectId`;
  - the time shape (`is_utc_time` and the anchored regex);
  - `schemaVersion` by numeric value (`as_f64() == Some(1.0)` and `=== 1`);
  - the FR-022 location syntax.
- **Differential check of my own.** I built a disposable worktree, removed afterwards and never committed. In it I
  mutated every committed fixture input: values replaced from a pool of contract words, keys deleted, renamed and added
  (astral, U+E000, `__proto__`, `constructor`), and array elements removed, duplicated and added. That gave 90,304
  cases over four seeds. I ran each case through both runtimes' decoders (including `inventoryTotals`, `viewingImpact`
  and `offeredActions` for the desktop, dashboard and empty sets) and through `validateResult` for every `result:*`
  kind. The outcomes were compared as strings: canonical string, or code and pointer, or validator outcome. Both
  runtimes gave the same string for every case: 0 differences, about 6,600 valid decodes, and no non-decode exception
  on the TypeScript side.
- **Canonical form (D4, ARCH-011).** Rust sorts keys explicitly (needed because `preserve_order` is on) and writes
  strings with `serde_json`. TypeScript writes them with `JSON.stringify` and sorts by code point. The only number
  emitted is `schemaVersion: 1`. `capabilities-host-label-escapes` pins the bytes on both sides.
- **FR-016 health mapping.** `mission_status_health` matches on `degraded` first and names every variant of
  `DegradedReason`, `MissingReason` and `SupervisionState` without a wildcard. The core types are not changed (the
  diff touches `lib.rs` with one `pub mod settings;` line only).
- **Result validator (D7, FR-029, FR-030).** `validate.rs` and `validate.ts` agree on:
  - the echo of `requestId` and `projectId` (dropped or added counts as a mismatch);
  - the codes a host may send, per entry point;
  - apply-without-value;
  - the snapshot project rules;
  - the `tools.edit-path` location rule for snapshots, inventories and test results;
  - test-tool identity;
  - the browse location.
  The differential above covers the `result:*` mutations as well.
- **Entry points (FR-010, FR-028, D8, OQ-1).** Order: capability, then member, then decode and fill the patch detail
  from the envelope and validate it, then the `customLocation` check, then the call (a throw or rejection is
  `host-failed`), then the validator. The host gets the filled patch, so its `projectId` is always the envelope's.
  With no project open, a project-scope detail answers `invalid-scope` (probe). `safeCapabilities` returns the
  `CapabilitySet` alone, so FR-009 holds by type. See L1-01 and L1-02 for the edge cases.
- **Late results (FR-026).** The four acceptance conditions and settle-on-accept are implemented as written. My probe
  confirms that subjects do not cross-accept. See L1-03.
- **Fixture boundary (FR-007).** The fixture JSON is imported only by `src/client/settings-fixture.ts`, which only
  `src/testing.ts` reaches. The eslint patterns and `settings-boundary.test.ts` hold this, with a positive control.
  The mission-ui root adds `export * from './contract/settings/index.js'`. I checked its 120 exported names against
  the root's existing exports: no collision.
- **Vendored contract (FR-001).** Nothing under `contracts/spec-kitty/` or `contracts/fixtures/` changed.
  `pnpm contract:check` passes.
- **Lenses.**
  - contract: the points above; schema version 1 and the README's Compatibility section handle drift.
  - rust-host: pure library code, with no `std::fs`, `process`, `net`, `env`, `tokio`, `unsafe`, `unwrap()`, `expect(`
    or `panic!` in `src/settings/`. No host is changed, and red tests are in `tests/`.
  - svelte: no Svelte component changed. The new code sits outside the layering-restricted folders, and
    `late-results.ts` in `core/` imports mission-ui by type only. No shell source spells a settings literal (my grep,
    plus the literal scanner in `settings-surface.test.ts`). Mapping intents to entry points is 029's job.
  - lit: no element or screen; the settings modules are pure and do no I/O.
  - security: no workflow, dependency, lockfile or pin change; fixtures use synthetic paths and ids; `npm run hygiene`
    finds 0 problems. The contract adds a normative rule for hosts (locations used only as a direct program path,
    hosts refuse `not-permitted`). Those rules are tested by hosts 016 and 017, not here.

## Test quality

- I read the five new logic suites and the three Rust suites. They assert observable results: canonical strings,
  codes and pointers, outcomes, whether host spies were called, console spies, and named fixture files in failure
  messages. I found no `skip`, `only`, `todo`, `#[ignore]`, conditional assertion or assertion-free test. The
  `it.each` tables are concrete.
- Controls (FR-006, SC-002): both suites run the renamed-key and changed-value controls on every run. I also ran the
  manual control in the disposable worktree. Renaming `requiredVersion` in the Rust canonical writer failed
  `settings_parity`, and so did renaming it in the TypeScript canonical writer (with the mission-ui link pointed at the
  worktree). Each failure names `degraded.json` and `inventory-desktop.json` at `/tools/1/requiredVer`.
- No test was weakened after its red commit. Phase 3 (`ab764e2e..HEAD`) and phase 4 (`07431a31..HEAD`) leave their
  test files unchanged. Phase 2 (`2452c4e6..HEAD`) adds:
  - `settings_canonical.rs`, the byte pins of review R1-01;
  - eleven minimum-list names and the `canonicalString` harness rule, both from 98cd22ff, which ARCH-012 covers and
    the operator overruled;
  - one relaxation: a `testTool` or `browseExecutable` fixture no longer needs `input.request`. The reason is the
    phase 3 operator decision, and the replacement fixture `result-test-without-request` asserts `malformed-answer`.
    It is stricter in behaviour and gives its reason.
- Acceptance coverage: US1 to US5, including scenarios 1 to 13 of US5, map to named tests (plan § Test per row).
  `settings_health.rs` covers every FR-016 row and every combination of today's variants.
- A minor wording slip, not a finding: the title of `host-settings.test.ts:483` says "step 4 before the host", but
  its body and assertion check that step 2 comes first, which is the contract's order.

## Checks run

All checks ran on candidate ecf2bef2812e2853272cd3a31dc9bd3e4869cbc0 in a clean tree.

| Command | Result |
|---|---|
| `cargo fmt --all --check` | pass (exit 0) |
| `cargo clippy --workspace --all-targets -- -D warnings` | pass (exit 0) |
| `cargo test -p studio-core` | pass. settings_parity 8, settings_canonical 11, settings_health 9; all other suites pass; `latency` has 1 ignored test, which existed before this change |
| `pnpm --filter @moes-media/mission-shell test:logic` | pass: 23 files, 603 tests |
| `pnpm --filter @moes-media/mission-shell typecheck` | pass (exit 0) |
| `pnpm lint` | pass (exit 0) |
| `pnpm lint:no-io` | pass (exit 0) |
| `pnpm lint:data-driven` | pass (exit 0) |
| `pnpm contract:check` | pass (exit 0) |
| `npm run hygiene` | pass: sync-check in sync, 0 findings |
| `units.sh --require-all` / `units.sh` | exit 0 / `[]` |
| `verdict.sh 1` to `verdict.sh 4` | `ok: true` each |
| Differential Rust/TypeScript run (disposable worktree, 90,304 cases) | 0 differences |
| Manual renamed-field control, both runtimes (disposable worktree) | each runtime's parity suite fails, naming the fixture and pointer |
| `architecture-check.sh landing-status` | not applicable yet: the landing receipt comes later in the `/ocelle-land` order |
| `.specify/extensions/story/scripts/tdd-check.sh` | not run: it writes phase evidence outside the landing scope. The committed results are used (see above) |
| mission-ui package-wide `typecheck`, mission-shell browser `unit` project, mission-ui vitest projects | not run: dormant (#9 to #14, #69), as the plan states |

CI for this head (run 52827168567, attempt 1, given by the orchestrator): 24 of 24 jobs passed, every gate and proof
job passed, and the SonarCloud quality gate passed.

## Earlier findings

This is the first landing round. Phase blockers that are still open: phase 3 R1-01, the TDD tool's classification of
the deep package specifier. The operator accepted it in writing (`reviews/phase-3/operator-accepted.md`). My reading
of the phase 3 red evidence supports that acceptance (see above). ARCH-012 was overruled by the operator
(`reviews/phase-3/architecture-1-decision.md`).
