---
phase: 2
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: cca77198ce19070368ee13e9695bc67375c2f276
head: 05ce7bf47a612403dc01739d51383070ec0dd4af
tdd_check: pass
lenses: [contract, rust-host]
architecture_receipt: architecture-1.json
architecture_digest: sha256:688b6da8a7cfc63cf09e253ec7fdde7854f27da389db4ea19d07eb9c9abd4c48
---

# Phase 2 review, round 1

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | test-quality | contract | crates/studio-core/src/settings/canonical.rs:22-60; crates/studio-core/tests/settings_parity.rs:427-443 | No test can fail on the canonical writer. The writer's layout (compact JSON, object keys sorted by code point) is the definition of agreement in contract § Canonical form ("Two runtimes agree on a value when their canonical strings are byte-equal"), and T012 implements it. But the harness passes both the decoded value and `expect.canonical` through this same `canonical_string` (`compare`, line 428), and no test checks the writer's output against an independent byte string. So any layout or ordering bug shows up on both sides and cancels out. I checked this in a disposable worktree. (a) Writing `", "` instead of `","` between object members, and (b) sorting keys in reverse (`b.0.cmp(a.0)` in place of `code_point_order`): with either mutation all 7 `settings_parity` tests still pass. This behaviour was implemented with no test that fails without it (constitution VIII), and the contract's byte-equality is not checked on the Rust side. The TypeScript side can only be held to the same writer if the bytes are pinned. | Add a red test in `crates/studio-core/tests/` (a `fix-1` red commit). It asserts exact canonical strings from `studio_core::settings::canonical_string` and from `Canonical::canonical_string` of decoded values. At least: no whitespace; keys sorted by code point at more than one nesting level, including a key above U+FFFF against a key in U+E000 to U+FFFF; `schemaVersion: 1.0` written as `1`; arrays kept in order. Also compare at least one decoded fixture per document family (for example `inventory-desktop`, `snapshot-desktop`, `patch-theme`, `result-test-ok`'s value) with a literal expected string. The test must fail with each of the two mutations above. |
| R1-02 | note | docs-hygiene | contract | specs/030-tool-vocabulary/reviews/phase-2/evidence.md:5 | The evidence gives the base as `df372862`, but `base.sha` holds `cca77198`. `df372862` is the commit that recorded `base.sha`. The scripts read `base.sha`, so no check is wrong, but the sentence is inaccurate. | If evidence.md is touched again, name `cca77198` as the base, or say that `df372862` is the commit that recorded it. |
| ARCH-010 | note | contract-fidelity | architecture | specs/030-tool-vocabulary/reviews/phase-2/evidence.md, section "Interpretations where the README leaves a choice" | (Andy) Five decode choices that the README leaves open, and that no fixture pins, are recorded only in the phase 2 evidence. They cover patch customLocation ownership, unknown widget keys in a patch, the order of unknown-tool in a snapshot's device.tools, times checked by shape only, and a testTool answer with no TestToolRequest. The TypeScript decoders of phase 3 can choose differently on any of them while both parity suites stay green. | (Andy) Phase 3 implements the five recorded choices as stated in the phase 2 evidence, and its evidence confirms each. Pinning them with fixtures is a contracts/ change outside the phase 3 scope, for the operator to schedule if wanted. |

Receipt `architecture-1.json`: 0 blocking findings, none overruled. `architecture-check.sh phase-status 2` exits 0
with `ready: true` at head `05ce7bf4`.

## Contract fidelity

I read every changed mechanism against `contracts/studio/settings/README.md` (the authority after phase 1, ARCH-009),
the spec and plan D3 to D5, D7, D9 to D11, D13 and D14.

- **Decode order (D3, README § Decode order and errors).** The type is checked first, then a tagged union's
  discriminator (`decode_source`, `decode_candidate`, `decode_outcome`), then the smallest unknown key compared as
  `char` sequences (`decode.rs:154-191`), then the known keys in table order, and arrays by index with the
  uniqueness check at the key field (`tools.rs` `decode_observation_at` and `seen`; `prefs.rs` `decode_widgets`). A
  missing required key is `invalid-value` at the object's pointer. `schemaVersion` is checked by its `f64` value.
- **Patch (FR-024, D10).** `check_patch_at` (`prefs.rs:481-587`) runs every `malformed-patch` cause first
  (unknown top-level key, `schemaVersion`, `scope` type, `set` and `reset` shape, set-and-reset, both empty). After
  that come `invalid-scope` (scope value, `projectId` rule, foreign-owned field by pattern), `unknown-tool`,
  `unknown-field` and `invalid-value`, each across the whole patch, `set` keys in code-point order before `reset`.
  The canonical form always writes `set` and `reset`. A PatchDetail rejects `projectId` as `malformed-patch`.
- **Snapshot.** Operator rule U2 is enforced (`decode_project`, `prefs.rs:366-374`). An unknown tool under
  `device.tools` is `unknown-tool`. Empty all-optional objects are omitted in the canonical form; `project` keeps
  `projectId`.
- **Observation and inventory (FR-013 to FR-019).** The tool table is checked for purpose, kind and requirement.
  The reason/availability rule runs in both directions, with `contract-mismatch` iff `incompatible`. `untested`
  with a time is rejected. Duplicate rows and actions are rejected at the later duplicate. `viewing_impact`,
  `offer_action`, `offered_actions` and `inventory_totals` match the README rules. `is_absolute_location` matches
  FR-022.
- **Result validator (D7).** `validate_result` (`validate.rs:372-420`) checks the echo (request and project
  identity), the codes a host may send per entry point (`host_may_answer`, exhaustive with no wildcard), the value
  presence rule, the three snapshot project rules, test-tool identity, the browse value's single absolute
  `location`, and the FR-030 location rule without `tools.edit-path`.
- **Health (D14, FR-016).** `mission_status_health` (`health.rs:14-35`) matches the spec table row for row. It
  names every variant with no wildcard. `status.rs` and `discovery.rs` are unchanged
  (`git diff cca77198..HEAD -- crates/studio-core/src/status.rs crates/studio-core/src/discovery.rs` is empty).
- **Capabilities (FR-008 to FR-010).** Unknown names are dropped and unknown keys rejected. `CapabilitySet` has no
  label field. No function takes the label.

Boundary probes of my own, run in a disposable worktree and not committed. All behaved as the contract says:

- patch `tools.foo.customLocation`: under `device` it is `unknown-tool`; under `application` it is `invalid-scope`
  (ownership by pattern);
- other patch cases: `projectId: 5` under `project` is `invalid-scope` at `/projectId`. `projectId` under
  `application` is `invalid-scope`. An unknown `reset` entry beats a wrong-typed `set` value (`unknown-field`
  first). A string `schemaVersion` is `malformed-patch`. `tools..customLocation` is `unknown-field`;
- snapshot: a string `schemaVersion` is `invalid-value` at `/schemaVersion`, and `project: {}` is `invalid-value` at
  `/project`;
- an unknown key above U+FFFF against one at U+E000 is reported at the U+E000 key;
- results that are `malformed-answer`:
  - `device: {}` under the dashboard set;
  - an added empty `projectId`;
  - an apply success with `value: null`;
  - an FR-024 code from readToolInventory, or `cancelled` from testTool;
  - a testTool answer paired with a BrowseRequest;
  - a browse value with an extra key;
  - a failure outcome with an extra key;
- results that pass through: an FR-024 code from apply; an accepted UNC browse location.

The weaker rule I found is in how the canonical form is checked, not in how it is written (R1-01). The writer as
written is correct on inspection.

D5 purity: `grep -rnE 'std::process|std::fs|std::net|std::env|tokio|hyper' crates/studio-core/src/settings/` and
`grep -rnE 'unimplemented!|todo!|\.unwrap\(\)|\.expect\(|panic!' crates/studio-core/src/settings/` both exit 1 (no
match). No change to `Cargo.toml`, `Cargo.lock`, `crates/studio-core/Cargo.toml` or `contracts/`.

**Tasks.** T008 to T017 are ticked and their work is present. The only tasks.md change is the ten checkboxes. No
file outside `crates/studio-core/**` and the phase's review evidence changed.

**rust-host lens.** The module is pure library code with no host, binding, supervision or spawn site. The red
tests live in `tests/`. Error paths return `DecodeError` and never panic (see the grep above). Nothing reads Spec
Kitty or Spec Kit state.

## Test quality

- **Red.** `red-phase.log` (red commit `2452c4e6`, tests only): all 16 new tests fail, each by panicking in an
  `unimplemented!` scaffold body (`health.rs:9`, `capabilities.rs:93`, `tools.rs:238` and `tools.rs:270`). That is
  missing behaviour, not a setup error. Every pre-existing target passes in the same run.
- **No weakening.** `git diff 2452c4e6..HEAD -- crates/studio-core/tests` is empty.
- **Scaffold** `d6da93a9`: signatures and `unimplemented!` bodies, plus trivial constructors and accessors
  (`DecodeError::new`, `CapabilitySet::contains/iter/len`). It contains no test file. `tdd-check.json` shows that the
  final tests fail against it (exit 1) and do not compile on base (exit 2, unresolved items).
- **Assertions.** No assertion-free, conditional, skipped or ignored test. The harness is strict, and
  `harness_accepts_a_conforming_fixture_and_rejects_each_broken_rule` checks that it refuses each broken format rule.
  Both D13 controls run on every run and check the file name and pointer.
  `fixture_set_holds_the_minimum_list_and_every_availability` guards against an empty directory walk and covers
  FR-004. The dashboard test checks both the input and the decoded value (FR-020, SC-004).
- **Health.** The literal per-row tests cover each FR-016 row. The 25-combination test uses an expected table that
  restates the spec, with wildcards only for `#[non_exhaustive]`.
- **Acceptance scenarios on the Rust side.** These are covered by fixtures through the harness:
  - US1: 1 to 3, plus the controls;
  - US2: 3 and 4;
  - US3: 1 to 6, together with `settings_health.rs`;
  - US4: 1 to 4;
  - US5: the `result:*` validator cases.

  US1 scenario 4 (offline) is shown in the evidence and by my own runs. The shell scenarios of US2 and US5 belong to
  phase 4.
- **Gap.** The canonical writer has no test that can fail (R1-01, mutation evidence above).

## Checks run

Candidate `05ce7bf47a612403dc01739d51383070ec0dd4af` (HEAD; the source tree is identical to `e03a17c4`, and later
commits add only review evidence):

| Command | Candidate | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 2` (re-run: the recorded `tdd-check.json` head was `7bee3e5a`, not HEAD) | 05ce7bf4 | `pass`, red exit 1, scaffold exit 1, base exit 2, head exit 0, no problems |
| `cargo fmt --all --check` | 05ce7bf4 | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | 05ce7bf4 | exit 0 |
| `cargo test -p studio-core --frozen` | 05ce7bf4 | exit 0; settings_parity 7 passed, settings_health 9 passed, every other target ok |
| `cargo test --workspace --frozen` (shared target dir) | 05ce7bf4 | exit 101: `studio-stub --test binary`, `mission-status.routes.json: No such file`. This is the stale-binary cause the evidence describes; the phase changes no `crates/studio-stub` file |
| `cargo test --workspace --frozen` with a fresh `CARGO_TARGET_DIR` in the session scratchpad | 05ce7bf4 | exit 0, every target ok |
| `npm run hygiene` | 05ce7bf4 | exit 0, 0 findings, sync-check in sync |
| D5 purity and panic greps over `crates/studio-core/src/settings/` | 05ce7bf4 | no match (exit 1) |
| `architecture-check.sh phase-status 2` | 05ce7bf4 | exit 0, ready, 0 blocking |
| Mutation probes of the canonical writer (whitespace; reverse key order), disposable worktree | 05ce7bf4 plus mutation | `settings_parity` still 7 passed with each mutation (evidence for R1-01) |

Not run: CI itself; any TypeScript check (no TypeScript input changes in this phase).

## Earlier findings

None: this is round 1 of phase 2.
