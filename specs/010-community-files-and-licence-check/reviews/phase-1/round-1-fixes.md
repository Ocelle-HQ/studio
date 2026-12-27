# Phase 1, review round 1: fixes

Tested candidate: `8f964f7` (see `evidence.md`, "Review round 1 fixes").

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | deferred: left for the operator's gate. `hygiene.test.mjs` is SKIPPED and `cargo-pins`, `rust-toolchain` and `operator-id` cannot load `yaml` in the story worktree until mission 014 (studio#63) lands. Story tooling, story-config and the tests are unchanged: none was skipped, weakened or quarantined. The way out is mission 014 merged and `tdd-check.sh 1` rerun, or the operator's written acceptance at the phase gate. | none (not a code defect of this phase) | `reviews/phase-1/tdd-check.json` (not edited) |
| R1-02 | fixed: twelve cases check every named error path by its exact message, with the `only(...)`/no-`SECRET-TEXT` pattern. The paths are `:161` (no licence table), `:174` (dotted `license.workspace` not `true`), `:177` (other inline tables), `:182` (exact inherited-licence message), `:98`, `:100`, `:102` (both arrays), `:119` (in `[package]` and at the top level), `:122` and `:217`. This is new coverage of existing behaviour, and `licence.mjs` is unchanged. Each new case is red against a mutated `licence.mjs`, while the round-1 suite stayed green for all but `:177` | in the fix commit (test strengthening, step 3); mutation proof in `mutation-fix-1.log` | `scripts/hygiene/licence.test.mjs` (`8f964f7`) |
| R1-03 | fixed: `license.workspace is not true` and `license is inherited, and the workspace licence is not Apache-2.0` added to the message list (docs only, no red) | none | `specs/010-community-files-and-licence-check/data-model.md` (`8f964f7`) |
| R1-04 | fixed: the `licence-field` row moved out of the content-rule table into its own configuration-rule table, which names `configFindings`. Its fail-closed list now holds a non-JSON `package.json`, an unreadable file, an unparsed header or line, an escaped key, `[[package]]`/`[[workspace.package]]`, and a `Cargo.toml` with no licence table (docs only, no red) | none | `docs/hygiene.md` (`8f964f7`) |
| R1-05 | deferred: older than this phase, shared by every rule; left for a later hygiene change, as the review says | none | `scripts/check-hygiene.mjs:291` (unchanged) |
| R1-06 | no change required | none | n/a |
