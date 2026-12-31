# Phase 2 review round 1: fixes

Tested candidate: `5216e2ee8d24216f50989a2137a4d17d24a22400`.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed | none: test-quality finding (step 3 of the fix procedure). The writer is correct, as the review states, so a test of it passes at the phase head and `red.sh` cannot record it as red. It is shown instead by mutation (`fix-1-mutations.log`): mutations (a) `", "` between object members and (b) reverse key order each fail all 11 new tests. Two further mutations each fail the test they target: (c) keys sorted by UTF-16 code unit fails the astral-key test, and (d) integral numbers no longer written as integers fails the `schemaVersion: 1.0` test. `tdd-check` checks the final tests against the pre-phase code. | `crates/studio-core/tests/settings_canonical.rs` (commit `5216e2ee`) |
| R1-02 | deferred: note only; evidence.md is not touched in this fix. The base is `cca77198` (`base.sha`); `df372862` is the commit that recorded it. | none (docs) | `specs/030-tool-vocabulary/reviews/phase-2/evidence.md` |
| ARCH-010 | deferred: note addressed to phase 3. Phase 3 implements the five recorded choices and its evidence confirms each. | none (phase 3) | phase 3 |

## R1-01 detail

The new tests assert exact bytes from `studio_core::settings::canonical_string` and from `Canonical::canonical_string`
of decoded values. The expected strings are written as literals. The fixture strings were checked against an
independent writer: Python `json.dumps(sort_keys=True, separators=(",", ":"), ensure_ascii=False)` sorts keys by code
point.

- No whitespace, including empty objects and arrays.
- Keys sorted by code point at three nesting levels. The test includes upper case before lower case, and a prefix
  before its extension.
- A key above U+FFFF sorted after keys at U+E000 and U+FFFD, both at the top level and nested.
- `schemaVersion: 1.0` written as `1`, by the writer and by the decoded `capabilities-schema-version-float`.
- Arrays kept in order.
- One decoded fixture per document family, each pinned to a literal string: `desktop` (capabilities),
  `inventory-desktop`, `snapshot-desktop` (including the escaped Windows path), `patch-theme` (`reset: []` always
  written), and the value of `result-test-ok` through `validate_result`.

In the log, a `test result_test_ok_value_... ok` line is that test's own line, which the `^test result` filter also
matched. Cargo stops after the first failing test target, so a mutated run does not show `settings_parity`.

## Checks run on the candidate

| Command | Result |
|---|---|
| `cargo fmt --all --check` | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | exit 0 |
| `cargo test --workspace --frozen`, fresh `CARGO_TARGET_DIR` in the session scratchpad | exit 0, every target ok; `settings_canonical` 11 passed |
| Mutation probes (a) to (d) of `canonical.rs`, each restored after the run | see `fix-1-mutations.log` |
