---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: fb5a5b9648ce531264e1e442f647d7c50fd91b25
head: 70d36a7db20ff991e6b1dadf1ed623f45ba2adaf
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | tooling/speckit/bin/lib/phase-paths.mjs:58, :63, :66, :85 | The `..` refusal (FR-003, US1 s11, research R3, PLAN-SECURITY-1-006) can be bypassed by a trailing `..` segment. `stripTrailing` removes trailing `,.;:)` characters, dots included, before `normalisePath` sees the token. So a `..` segment at the end of a token is gone before the check. Reproduced against HEAD in a scratch script (nothing committed): `` `crates/..` `` gives `["crates/"]`, `` `crates/kitty-core/..` `` gives `["crates/kitty-core/"]` (the parent directory turns into the child), `` `specs/..` `` (the repository root) is dropped silently as a feature record, and the unbackticked `in crates/..` gives `["crates/"]`. `` `crates/x/.` `` also passes as `crates/x/`, although normalisation changes it. Research R3 gives the purpose of the refusal: it stops a `specs/..`-style token from being dropped as a feature record and a `crates/..` token from matching `crates/**`. The code enforces a weaker rule than FR-003, and the phase tests are green anyway. | Apply the `..` segment check, and the check that normalisation leaves the token unchanged, to the token as written, before or regardless of trailing-punctuation stripping. Alternatively, strip only punctuation that cannot be part of a `.` or `..` segment. Add red-first cases for `` `crates/..` ``, `` `specs/..` ``, `` `crates/x/.` `` and `in crates/..` to `tooling/speckit/test/phase-paths.test.mjs`. |
| R1-02 | blocking | specs/001-stack-specialist-implementers/reviews/phase-1/tdd-check.json | `tdd-check.json` reports `status: fail` with the problem "tests fail at HEAD (exit 1)". The failing tests are `scripts/hygiene/cargo-pins.test.mjs` (test 9), `scripts/hygiene/operator-id.test.mjs` (test 6) and `scripts/hygiene/rust-toolchain.test.mjs` (test 5), in `check-head.log`. They fail the same way at base (`check-final-tests-on-base.log`), and all three pass in the main checkout, where dependencies are installed (41/41). So the cause looks like the tdd-check worktree, which has no `yaml` install, and not this phase's change. Still, the automatic red/green check did not pass for this candidate, and the operator has not accepted the gap in writing. | Get a `pass` from `.specify/extensions/story/scripts/tdd-check.sh 1` on the next candidate: either the check environment gets the dependencies these tests need, or the operator accepts this pre-existing environmental failure in writing. No change to the phase's code is needed for this finding alone. |
| R1-03 | note | tooling/speckit/bin/lib/phase-paths.mjs:143 | The `loadRootFiles` read error puts the absolute file path into the message. Once the router and `review-plan.mjs` print it (later phases), a sandbox or home path can reach logs that become evidence. Those logs are redacted before commit, so this is not a leak today. | Consider naming the repository-relative path (`tooling/speckit/governance/root-files.json`) instead. |
| R1-04 | note | tooling/speckit/bin/lib/phase-paths.mjs:66 | Only the exact lowercase words `in` and `at` start an unbackticked token: `In crates/a.rs` and `(in crates/a.rs)` yield nothing. This matches the letter of FR-003 and research R3 and fails toward fewer paths, so `unmatched` or `mixed` routing goes to Ivan. | None required; for awareness when tasks are written. |
| R1-05 | note | tooling/speckit/bin/lib/phase-paths.mjs:117-123 | A named directory is matched by a single-segment pattern: `matchesPattern('crates/*', 'crates/')` is `true`, although `crates/` also stands for deeper contents that `crates/*` does not cover. Research R2 ("matches a pattern if the pattern matches the directory prefix") allows this reading, and no configured pattern uses a trailing single `*` today. | None required now; revisit if a specialist pattern ends in `/*`. |

## Contract fidelity

- **T001-T005** are ticked and present. The diff from base touches only the five planned files (`package.json`,
  `routing.json`, `root-files.json`, `lib/phase-paths.mjs`, `test/phase-paths.test.mjs`) and the phase's own records
  (`tasks.md` ticks, `reviews/phase-1/`). `route-implementer.mjs` is not changed, so the checkpoint "output
  unchanged" holds.
- **routing.json** (`contracts/routing-config.md`, data-model): exactly `{default: implementer-ivan, implementers:
  [implementer-ivan], specialists: []}`. This satisfies validity rules 1-7 of the contract. No reader exists yet
  (phase 2).
- **root-files.json**: holds exactly the five required names and no specialist entry. `loadRootFiles` enforces the
  contract's validity (exists and parses; `root_files` is an array of non-empty strings without `/`; the five names
  are present), and each refusal names the problem. It is the only reader.
- **Phase parser**: the regexes match `story_phase_table` in `.specify/extensions/story/scripts/common.sh` (heading
  `^## Phase [0-9]+:`, a section ends at `^## `, and task lines match `^[[:space:]]*- \[[ xX]\] T[0-9]+`).
- **FR-003 extraction**: backticked spans and words after `in`/`at`. Spaces, schemes, a leading `/` and a leading `~`
  are excluded. An unbackticked token needs a top-level directory taken from `git ls-tree HEAD` (`execFileSync`, no
  shell) or a root file. `specs/` and `ops/` are dropped after the refusal check. One deviation: the `..` and
  normalisation refusal does not hold for a trailing segment (R1-01). Interior `..`, a leading `..`, `./x`, `a//b`
  and `a/./b` are refused correctly, which I confirmed with my own cases.
- **Glob matcher** (research R2): `**` spans segments, `*` stays within one segment, regex metacharacters are
  escaped, and `!` exclusions work, including the case where exclusions alone match nothing. Named directories are
  matched through a NUL child sentinel. I probed the boundary with my own cases; see the notes R1-05 and R1-04.
- **Security lens**: no new dependency (Node built-ins only, as R2 requires), no workflow or permission change, no
  secret. The child process call runs `git` with fixed arguments. The one security-relevant gap is the refusal
  bypass in R1-01.
- **Docs-hygiene lens**: the new code, tests, JSON and committed logs contain no absolute home, user or temporary
  paths (the logs show `<repo>`/`<tmp>`), no private references, no personal data and no bare legacy issue numbers.
  The prose is plain and accurate. One note on a future log leak (R1-03).

## Test quality

- `tooling/speckit/test/phase-paths.test.mjs` has 16 tests, each with an assertion inside it. They load the module
  through the guarded `import(...).catch(() => null)` and then `assert.ok`. There are no `skip`/`only`, no
  conditional assertions, no mocks and no snapshots.
- Red (`6a1c66d`, `red-phase.log`): all 16 tests fail for the right reason. Tests 1-15 fail on the assertion
  "tooling/speckit/bin/lib/phase-paths.mjs loads" (the module does not exist yet), and test 16 fails on the
  `routing.json` deep-equal (the file does not exist yet).
- No test changed after the red commit: `git diff 6a1c66d..HEAD -- tooling/speckit/test` is empty.
- Coverage of T001 is complete as written: parsing, the extraction rules, normalisation, `..` refusal (interior and
  leading), `!` exclusions, root-files validity and the repository's real config files. The missing case is a
  trailing `..` or `.` segment, which is why R1-01 is green.
- No `scaffold.sha`; not applicable.

## Checks run

| Check | Candidate SHA | Result |
|-------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (re-run, because the recorded `head` was `68036e3`, not HEAD) | 70d36a7db20ff991e6b1dadf1ed623f45ba2adaf | fail: "tests fail at HEAD (exit 1)" (three pre-existing hygiene tests in the check worktree, R1-02); red commit exit 1; final tests on base exit 1; cargo pass |
| `node --test tooling/speckit/test/phase-paths.test.mjs` | 70d36a7db20ff991e6b1dadf1ed623f45ba2adaf | pass, 16/16 |
| `npm run test:scripts` | 70d36a7db20ff991e6b1dadf1ed623f45ba2adaf | pass, 313/313, 0 skipped |
| `node --test scripts/hygiene/cargo-pins.test.mjs scripts/hygiene/operator-id.test.mjs scripts/hygiene/rust-toolchain.test.mjs` (main checkout, dependencies installed) | 70d36a7db20ff991e6b1dadf1ed623f45ba2adaf | pass, 41/41 |
| `npm run hygiene` (sync-check and `check-hygiene.mjs`) | 70d36a7db20ff991e6b1dadf1ed623f45ba2adaf | pass, 0 findings |
| Boundary probe of `extractPaths`/`matchesPattern` with my own valid and invalid tokens (scratch script outside the repository, not committed) | 70d36a7db20ff991e6b1dadf1ed623f45ba2adaf | found the bypass in R1-01 |
| `cargo fmt --check`, `cargo clippy -- -D warnings` | - | not run: no Rust file changed in this phase (`cargo test` ran inside tdd-check: pass) |

## Earlier findings

None: this is round 1.
