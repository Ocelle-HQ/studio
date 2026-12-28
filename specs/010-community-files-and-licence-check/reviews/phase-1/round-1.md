---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 6fc4e8162b2d3f19fde0160c510c538dbee20638
head: 80686423f2ab889ca5e88e48650c38fb936a35f4
tdd_check: fail
lenses: [security, docs-hygiene, ci-perf]
---

# Phase 1 review, round 1

Candidate: `8068642`. Its code is the same as the implementation commit `f0e3bcf`:
`git diff f0e3bcf 8068642 -- . ':!specs'` is empty. After it come only the verification record (`3583a3d`) and the
tdd-check outputs. Architect Andy does not apply: `architecture-check.sh required` prints `{"applicable":false}`.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | `reviews/phase-1/tdd-check.json` | `tdd-check.sh 1`, rerun by this review at `8068642`, gives `status: fail` with the problem "tests fail at HEAD (exit 1)". `check-head.log` shows that only `cargo-pins.test.mjs`, `rust-toolchain.test.mjs` and `operator-id.test.mjs` fail. I checked the cause myself. At base `6fc4e81` without packages, each of the three fails with 1 test. With `yaml` available, each has 0 failures. `node scripts/check-hygiene.mjs` without packages prints `hygiene: fail closed: Cannot find package 'yaml'` on stderr, so the spawned child gives these tests empty stdout. `hygiene.test.mjs` is SKIPPED (`needs npm install: yaml`) in every check log, so tdd-check does not see the T005 cases. The implementer's two claims hold. Even so, the skill makes every tdd-check problem blocking. This is the missing mission 014 / studio#63 tooling. | Land mission 014 (studio#63), merge it, and rerun `tdd-check.sh 1` until it gives `pass`. The other way out is an operator decision at the phase gate that accepts this gap in writing. |
| R1-02 | blocking | `scripts/hygiene/licence.mjs:161`, `:174`, `:98`, `:100`, `:102`, `:119`, `:122`, `:217`; `scripts/hygiene/licence.test.mjs:206-211` | Several error paths of the rule have no test, and a mutation shows that the suite cannot fail on them. I ran each mutation in a disposable worktree, never committed, and `licence.test.mjs` stayed at 0 failures every time. (a) `:161`: if a `Cargo.toml` with neither `[package]` nor `[workspace.package]` returns `[]` instead of "license is missing", such a manifest passes and the suite stays green. (b) `:174`: if dotted `license.workspace = <not true>` is treated as inheritance, `license.workspace = false` passes and the suite stays green. (c) Removing any of the fail-closed branches the implementer added beyond research R1 also leaves the suite green: the escaped key in a header (`:100`) or a key (`:122`), the unparsed table header (`:98`), the `[[package]]` / `[[workspace.package]]` array (`:102`), the unparsed line in a licence scope (`:119`) and the unreadable file (`:217`). (d) The new message "license is inherited, and the workspace licence is not Apache-2.0" (`:180`) is checked only by file name (`licence.test.mjs:206-211`), never by its text. Skill step 4 requires a test for each error path. This class is governance-security, and the rule is a gate. | Add assertions to `licence.test.mjs` for each path above: a `Cargo.toml` with no licence table, dotted `license.workspace = false`, an escaped header and an escaped key, an unparsed header, `[[package]]` and `[[workspace.package]]`, an unparsed line in `[package]` and at the top level, and the exact inherited-licence message. Use the existing `only(...)` / no-`SECRET-TEXT` pattern. A test-only fix is not a behaviour fix, but a `fix-1` red commit is needed if any of these paths changes behaviour. |
| R1-03 | note | `specs/010-community-files-and-licence-check/data-model.md:7-11` | The data model lists the `licence-field` messages. The implementation adds two that are not listed: `license.workspace is not true` (`licence.mjs:174`) and `license is inherited, and the workspace licence is not Apache-2.0` (`:180`). Both are one line, carry no manifest text and are stricter, not weaker. So the security property of R1 holds, but the documented message set is out of date. | Add both messages to `data-model.md` (or fold them into existing ones) in a later phase or a fix round. |
| R1-04 | note | `docs/hygiene.md:44` | The `licence-field` row sits in the "Content rules (`scripts/hygiene/rules.mjs`, `scanText`)" table, but it is a configuration rule (`configFindings`, `licence.mjs`). The row's fail-closed list also leaves out what the implementation actually rejects: an escaped key, an unparsed line or header, `[[package]]`, a `package.json` that is not JSON, an unreadable file, and a `Cargo.toml` with no licence table ("license is missing"). T012 asked for the row in "the Rules table", so the placement follows the task. | State in the row that it is a configuration rule, and complete the fail-closed list. |
| R1-05 | note | `scripts/check-hygiene.mjs:291` | `print()` writes `f.file` without escaping. In my probe, a path that contains a newline (`x\n::error::y/package.json`) gives a two-line FINDING whose second line starts `::error::`. This is not new: every rule shares the issue, and research R1's one-line guarantee covers the message, not the path. It is outside this phase. | Optional, in a later hygiene change: escape the path the way `showValue` escapes the value. |
| R1-06 | note | `gates/plants/hygiene/plant.json`, `reviews/phase-1/evidence.md` | Flagged deviations, judged acceptable. The descriptor already had 23 entries on main (not the planned 18), and the licence plant is appended as entry 24 (index 23). The positional assertions stay as they were and pass (`node --test scripts/hygiene/`, 237/237). The verification record is in its own commit `3583a3d` (only `evidence.md` and the T013 tick), with no code change. T001 is ticked even though its done-condition (mission 014 on main, base green) did not hold. Its `Done:` line records the operator decision of 2026-12-27, which is the operator's call at the gate. | None. |

## Contract fidelity

- **FR-001 scope** (`licence.mjs:198`): the rule keeps the last path segment from `{package.json, Cargo.toml,
  package.yaml, package.json5}` and excludes only `startsWith('vendor/ocelle/')`, with `VENDOR_DIR` imported from
  `scripts/vendor/integrity.mjs`. The file list comes from `listFiles` (`git ls-files -co --exclude-standard -z`,
  `check-hygiene.mjs:48-51`), so untracked files are checked and ignored files are not. Probes:
  `a/vendor/ocelle/package.json` and `vendor/ocelle-other/package.json` are checked.
- **package.json** (`:40-52`): only the exact string `Apache-2.0` passes. The rule reads the own `license` property, so
  `__proto__` cannot smuggle a licence in. Duplicate keys use the last value, as npm does. Non-JSON (including a BOM)
  fails closed and does not echo the text.
- **Cargo.toml** (`:90-185`): research R1's workspace, member, inheritance (both forms) and `license-file` rules are
  implemented. I probed 28 boundary cases in a disposable script, and each gave the expected result. Among them: a quoted
  `"license"` key, a quoted duplicate `["package"]` header, `license . workspace = true`, `{ workspace = "true" }`,
  `{ workspace = true, x = 1 }`, a top-level `workspace = { package = { license = ... } }`,
  `[workspace.package.license]`, inheritance with no root `[workspace.package]` or with no licence in it, a root crate
  inheriting from its own `[workspace.package]`, CRLF, a multi-line array, `[package.metadata]` licence ignored, a
  TOML `\u` escape in the value (rejected, so fail-safe), and `[[package]]`. None of my cases makes a non-Apache
  manifest that Cargo accepts pass the rule.
- **Message** (`:24-29`): `JSON.stringify`, then every character outside `\x20-\x7e` becomes `\uXXXX`, cut at 40 with
  `...`. The message always starts `license is`, so it cannot start a workflow command. The fail-closed messages name
  the construct only.
- **TOML helpers** (`cargo-pins.mjs`): only `export` keywords were added (T007), with no behaviour change.
  `cargo-pins.test.mjs` passes with packages.
- **FR-002 plant**: an `edits` overlay on `packages/mission-shell/package.json`, pattern
  `[licence-field] packages/mission-shell/package.json`. The proof leg catches it (Checks run).
- **FR-003**: the tests write manifests into `mkdtemp` repositories only, and no manifest name is committed.
- **US1 scenarios**: 1 (current tree) `licence.test.mjs` "current tree shape" plus `pnpm hygiene` 0 findings;
  2 MIT, missing, non-string; 3 member, workspace, both inheritance forms, `license-file`; 4 `vendor/ocelle/`,
  `node_modules/`, `vendor/other/`, `packages/x/vendor/`; 5 fixtures and plants, tracked and untracked; 6 proof leg;
  7 `gates/dormant.json` does not list `hygiene` (checked). Every scenario has a test or a check.

## Test quality

- Red `cb0d3df` changes test files only (`red.sh`: `tests_only: true`, `red: true`). In `red-phase.log` and in my rerun,
  `licence.test.mjs` fails 32/32 on assertions (the scaffold returns `[]`), with no `ERR_MODULE_NOT_FOUND`, and
  `entry-points.test.mjs` fails on the missing `index.js` import. The other three failures are the unrelated studio#63
  files (R1-01), so the red does not rest on them alone.
- My manual red run of `hygiene.test.mjs` at `cb0d3df`, in a scratch worktree with packages: 87 tests, 85 pass,
  2 fail. `not ok 68` is the missing licence pattern and `not ok 69` is `[ 'licence.test.mjs' ]` not imported. This
  matches `evidence.md`. These cases are SKIPPED by story-test.sh and not seen by red.sh or tdd-check.sh.
- `git diff cb0d3df..HEAD -- '*.test.mjs'` is empty, so no test was weakened after red.
- No `skip` or `only`, no conditional assertions, and every case asserts the finding list and the message. The
  `SECRET-TEXT` cases prove the file text is not echoed. The new pattern is built by `join` in `hygiene.test.mjs`, so
  no test title holds an expectFailPattern.
- Scaffold `9b6f0c3` adds only the `checkLicences` signature that returns `[]`, and no test. tdd-check shows the final
  tests failing against it (`final_tests_on_scaffold_exit: 1`) and against base (`1`).
- Gap: R1-02.

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (rerun, since the recorded `head` was `3583a3d`) | `8068642` | `fail`: "tests fail at HEAD (exit 1)", only the three studio#63 files fail, `hygiene.test.mjs` SKIPPED, cargo pass (R1-01) |
| `pnpm hygiene` (scratch worktree, `pnpm install --frozen-lockfile --offline`) | `8068642` | pass, `hygiene: 0 finding(s)`, sync-check in sync |
| `pnpm test:scripts` | `8068642` | pass, 736/736 |
| `pnpm test:terminology` | `8068642` | pass, 13/13 |
| `node --test scripts/hygiene/` | `8068642` | pass, 237/237 |
| `node --test scripts/hygiene/licence.test.mjs` | `8068642` | pass, 32/32 |
| `node scripts/gate-proof.mjs local --only hygiene` | `8068642` | pass, `gate-proof: hygiene ok (planted exit 1, 241437 ms)` |
| Quickstart phase 1 (`"license": "MIT"` in `packages/mission-shell/package.json`, `node scripts/check-hygiene.mjs`) | `8068642` | exit 1, `FINDING [licence-field] packages/mission-shell/package.json:5: license is "MIT", not Apache-2.0`; undone |
| `node --test scripts/hygiene/{cargo-pins,rust-toolchain,operator-id}.test.mjs` without / with packages | `6fc4e81` | 1/1/1 failures without, 0/0/0 with (confirms R1-01's cause) |
| `node --test scripts/hygiene/hygiene.test.mjs` (manual red) | `cb0d3df` | 2 failures, both the missing behaviour |
| Mutation runs on `licence.mjs` (disposable, not committed) | `8068642` | suite stayed green for every mutation in R1-02 |
| `tooling/speckit/bin/story-test.sh` in the scratch worktree with packages (informational only) | `8068642` | exit 1 from environment only: `scripts/contract/*.test.mjs` fail on the os-username rule for the sandbox account (`check.test.mjs` fails identically at base `6fc4e81`), and the `kitty-stub` openapi tests lack the generated routes file outside a `setup_command` worktree. tdd-check's own worktree gives `cargo: pass`. The phase touches neither area. Not a check of record. |
| `cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo test` | n/a | not run separately: the phase changes no Rust. Cargo runs inside tdd-check (`cargo: pass`). |

## Lenses

- **security**: the rule fails closed on every construct it cannot read, no message echoes manifest text, and the
  scope is a root prefix, not `includes()`. No dependency, workflow, permission or trigger changes. The gap is test
  depth on the hardening branches (R1-02). The path printing issue (R1-05) is older than this phase.
- **docs-hygiene**: `pnpm hygiene` gives 0 findings at `8068642`. The README `## Licence` sentence and the
  `Gate: hygiene` row are accurate. `docs/hygiene.md` places the row in the wrong table and lists the fail-closed
  cases only partly (R1-04). `evidence.md` uses repository-relative paths only.
- **ci-perf**: no new job and no new required check. `checkLicences` reads the nine manifests and parses the root
  `Cargo.toml` once (`licence.mjs:221`). The proof leg gains one plant, a single full hygiene command run, inside a
  241 s hygiene proof. A SKIPPED suite is not counted as success here: R1-01 keeps the tdd-check `fail` visible
  rather than treating SKIPPED as green.

## Earlier findings

None. This is round 1.
