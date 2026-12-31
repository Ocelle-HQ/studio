---
phase: 1
round: 2
reviewer: reviewer-renata
verdict: changes_requested
base: 6fc4e8162b2d3f19fde0160c510c538dbee20638
head: af76e461f572a20eeda3498e8b9b6726adeb9b8c
tdd_check: fail
lenses: [security, docs-hygiene, ci-perf]
---

# Phase 1 review, round 2

Candidate: `af76e46`. Its code is the same as the tested fix candidate `8f964f7`. After `8f964f7` come only the fix
note and evidence (`5a1e582`) and the tdd-check outputs (`af76e46`). Since round 1 (`8068642`), the only changes
outside `specs/` are 87 added lines in `scripts/hygiene/licence.test.mjs` and the `docs/hygiene.md` row move.
`scripts/hygiene/licence.mjs` is unchanged. Architect Andy does not apply: `architecture-check.sh required` prints
`{"applicable":false}`.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2-01 | blocking | `reviews/phase-1/tdd-check.json` | I reran `tdd-check.sh 1` because the recorded `head` was `5a1e582`. At `af76e46` it gives `status: fail` with "tests fail at HEAD (exit 1)". In `check-head.log`, only `cargo-pins.test.mjs` (`:454`), `operator-id.test.mjs` (`:1040`) and `rust-toolchain.test.mjs` (`:1309`) fail, one test each. `hygiene.test.mjs` is SKIPPED (`needs npm install: yaml`, `:16`). Cargo is green. With packages installed, `node --test scripts/hygiene/` passes 249/249 at the same candidate. So the cause is still the missing studio#63 / mission 014 tooling, as the implementer says. Skill step 3 still makes every tdd-check problem blocking. This carries R1-01 forward. | Land mission 014 (studio#63) and rerun `tdd-check.sh 1` until it gives `pass`. The other way out is the operator's written acceptance of this gap at the phase gate. |
| R2-02 | blocking | `scripts/hygiene/licence.mjs:91`, `:131`; `scripts/hygiene/licence.test.mjs:207-209`, `:218-222` | Two fail-closed branches of the Cargo.toml reader that round 1 did not list can be removed with all 44 tests still green. I applied each mutation alone to a disposable copy, never committed. (a) `:91` (the multi-line string guard). The existing `"""` and `'''` cases check only `/^cannot read the licence safely: \S/`. Without the guard they still fail closed, through "an unparsed line". The guard does change the outcome for other input. Take this valid TOML: `[package]` / `name = "a"` / `version = "0.1.0"` / `description = """ x` / `license = "Apache-2.0"` / `a = """`. Python's `tomllib` parses it as a package with **no** `license` key, because the licence line sits inside the description. The rule reports `cannot read the licence safely: a multi-line string`. With `:91` removed, the rule returns `[]` and the manifest passes. So `:91` is load-bearing, and no test can catch its removal. (b) `:131` (a second `license` key in `[workspace.package]`). With it removed, `license = "MIT"` followed by `license = "Apache-2.0"` in the root `[workspace.package]` passes, because the last value wins. TOML rejects duplicate keys, so Cargo would not accept this file, but the gate's own fail-closed branch has no test. The `[package]` twin (`:126`) is covered by `:211`. This is the same class of gap as R1-02. Skill step 4 requires a test for each error path, and this change class is governance-security. | Assert the exact construct message `cannot read the licence safely: a multi-line string` for the `"""` and `'''` cases. Also add a case whose multi-line string hides the only `license` line, like the manifest above, so that removing `:91` lets it pass. Add a case with two `license` keys in `[workspace.package]`, the non-Apache value first, and assert `cannot read the licence safely: a second license key in one table`. Use the existing `exact(...)` / no-`SECRET-TEXT` pattern. These are tests of existing behaviour, so no `fix-2` red commit is needed if `licence.mjs` does not change. |
| R2-03 | note | `scripts/hygiene/licence.mjs:81` | The `path[2] !== 'metadata'` clause (a `license` key under `[workspace.package.metadata]` is ignored) has no test. Removing it leaves the suite green. It errs only on the strict side (removing it would turn a valid manifest into a fail-closed finding), so it does not weaken the gate. | Optional: add a passing case for `[workspace.package.metadata]` holding `license`. |
| R2-04 | note | `reviews/phase-1/mutation-fix-1.log` | The fix-1 mutation claim holds, with one detail. The round-1 suite let 9 of the 10 mutations through, not all 10: `:177` already broke one round-1 test. `round-1-fixes.md` and `evidence.md` say this correctly. | None. |

## Contract fidelity

- `licence.mjs` is unchanged since round 1, so the round-1 fidelity analysis still holds (FR-001 scope, package.json,
  Cargo.toml workspace and inheritance, message escaping, FR-002 plant, FR-003, US1 scenarios 1-7).
- I widened the mutation probe beyond R1-02 with 18 more single mutations on the candidate (scratch copy, not
  committed). The suite catches these: the repeated `[package]` and `[workspace.package]` guards (`:105`, `:109`), the
  `[package.license]` header (`:113`), the second `[package]` licence key (`:126`), the stray `license` key (`:134`),
  inheritance always OK for a member (`:181`), a root crate that ignores its own workspace licence (`:181`), any root
  workspace licence accepted (`:194`), a loosened inline-table check (`:150`), the vendor prefix replaced by
  `includes()` (`:202`), no escaping (`:26`), no cut (`:27`), a missing `[workspace.package]` licence accepted
  (`:164`) and the existence skip (`:212`). The survivors are `:91` and `:131` (R2-02) and `:81` (R2-03, strict side
  only). `Object.hasOwn` (`:46`) replaced by `in` also survives. That mutant is equivalent: `JSON.parse` turns a
  `"__proto__"` key into an own data property, so no JSON input can give the parsed object an inherited `license`.
- `data-model.md:8-13` now lists `license.workspace is not true` and the inherited-licence message, which match
  `licence.mjs:174` and `:182` word for word.
- `docs/hygiene.md:49-53` puts `licence-field` in its own table, which calls it a configuration rule (`configFindings`,
  `licence.mjs`). This matches `check-hygiene.mjs:185`/`:219`. The fail-closed list now names every `Unsafe` construct
  in `readCargo`, the non-JSON `package.json`, the unreadable file and the "no licence table" case.

## Test quality

- `git diff cb0d3df..HEAD -- '*.test.mjs'` contains only the 87 added lines of `licence.test.mjs` (`:258-344`).
  Nothing was deleted, loosened or skipped.
- The new cases assert exact messages through `exact(...)`, which also checks that `SECRET-TEXT` does not appear. They
  have no conditional assertions and no `skip` or `only`. Each `UNSAFE_EXACT` case puts the construct next to an
  otherwise passing manifest, so dropping the branch would make the file pass. My mutation runs confirmed that each of
  the ten R1-02 mutations turns at least one new case red.
- The unreadable-file case is a tracked manifest replaced by a directory. It asserts the `git ls-files` listing first,
  so it cannot pass vacuously.
- No `fix-1` red commit exists, and none is needed. `licence.mjs` did not change. The fix adds tests of existing
  behaviour, and the mutation log shows that each new test can fail.
- Gap: R2-02 (and R2-03, note).

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (rerun, since the recorded `head` was `5a1e582`) | `af76e46` | `fail`: "tests fail at HEAD (exit 1)". Only the three studio#63 files fail, `hygiene.test.mjs` is SKIPPED, cargo passes (R2-01) |
| `pnpm hygiene` (scratch worktree, `pnpm install --frozen-lockfile --offline`) | `af76e46` | pass: `hygiene: 0 finding(s)`, sync-check in sync, `check-hygiene.mjs` exit 0 |
| `node --test scripts/hygiene/licence.test.mjs` | `af76e46` | pass, 44/44 |
| `node --test scripts/hygiene/` (with packages) | `af76e46` | pass, 249/249 |
| `pnpm test:scripts` | `af76e46` | pass, 748/748 |
| `pnpm test:terminology` | `af76e46` | pass, 13/13 |
| `npx eslint --max-warnings 0 scripts/hygiene/licence.test.mjs scripts/hygiene/licence.mjs` | `af76e46` | pass, exit 0 |
| `node scripts/gate-proof.mjs local --only hygiene` | `af76e46` | pass: `gate-proof: hygiene ok (planted exit 1, 248102 ms)` |
| The implementer's mutation runner, pointed at the round-1 tests from `1a6dbb5` (outside the repo, not committed) | `af76e46` | reproduces `mutation-fix-1.log` exactly: the new suite is red for all 10 mutations, the round-1 suite for 1 of them (`:177`), and the unmutated suite gives 0/44 |
| 18 more mutations of my own (outside the repo, not committed) | `af76e46` | `:91` and `:131` survive (R2-02), `:81` survives (R2-03), `:46` survives but is equivalent. The other 14 are caught |
| A `tomllib` parse of the multi-line bypass manifest, and `checkLicences` on it with and without `:91` | `af76e46` | no `license` key in the parse; the real rule fails it closed; with `:91` removed it gives `[]` |
| `cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo test` | n/a | not run separately: the phase changes no Rust. Cargo runs inside tdd-check (`cargo: pass`, every `test result: ok`) |

## Earlier findings

- **R1-01** (tdd-check fail, studio#63): not resolved. It is deferred to the operator's gate, and story tooling and
  tests are untouched. The cause is unchanged (R2-01).
- **R1-02** (untested licence error paths): resolved for every path it listed. `:161`, `:174`, `:98`, `:100`, `:102`,
  `:119`, `:122` and `:217` each now have an exact-message test, and the `:180`/`:182` message is pinned by its text
  (`licence.test.mjs:286-304`). I verified each one by mutation. The wider probe in this round found two more
  untested fail-closed branches, which R2-02 records as a new finding.
- **R1-03** (note, data-model messages): resolved, `data-model.md:8-13`.
- **R1-04** (note, docs row placement and fail-closed list): resolved, `docs/hygiene.md:49-53`.
- **R1-05** (note, path escaping in `print()`): deferred. It is older than this phase, and the deferral is acceptable.
- **R1-06** (note): no change required.
