---
phase: 5
round: 3
reviewer: reviewer-renata
verdict: changes_requested
base: 96e0a02a7329acd47a77723e25d2562fc8ec07ae
head: 9bc137f86461adecb1d0ef61da58aaeca2748e8e
tdd_check: fail
lenses: [security, docs-hygiene, rust-host]
---

# Phase 5 review, round 3

This round reviews the fix for OP-01, the blocking finding of the operator's landing round 2 (SonarCloud S2871). OP-01
is resolved. Commit `b48fe2a` changes only `tooling/speckit/bin/review-plan.mjs:259`. The fix adds an explicit
code-unit compare and changes no behaviour. I found no blocking finding in the code.

The verdict is still `changes_requested` because the automatic red/green check is `fail`. The skill makes each
tdd-check problem a blocking finding, and `verdict.sh:47` rejects an approval with `tdd_check: fail`. Both problems
are environmental, and the operator has accepted both in writing:

- `approvals.md:12` (`tdd-gap-phases-2-8 accept`) covers the three hygiene tests that fail because the check worktree
  has no `yaml`.
- `approvals.md:13` (`tdd-gap-merge-artifact-landing accept`) covers the base lane exiting 2 on landing fixes.

The implementer has nothing to change. The operator decides at the escalation gate.

The candidate is `9bc137f`. Its code is the code of `1319b49`. `23a3b84` is a merge that only changes
`reviews/phase-3/operator-accepted.md` (`git diff --stat 1319b49 23a3b84`: that one file). `9bc137f` only adds the
phase 5 check evidence: `git diff --stat 23a3b84 9bc137f`, excluding `reviews/phase-5/`, is empty.

The lenses come from `node tooling/speckit/bin/review-plan.mjs phase 5` (exit 0): `[security, docs-hygiene,
rust-host]`, class `governance-security`, `dropped_areas: []`. Since round 1 the lens list has gained `rust-host`.
The `main` merges on this branch bring `Cargo.toml` into `git diff <base>..HEAD`, so the stack lens now applies. The
phase's own commits change no Rust file.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R3-01 | blocking | red-first | security | specs/001-stack-specialist-implementers/reviews/phase-5/tdd-check.json | The recorded `head` was `23a3b84`, not HEAD, so I re-ran `tdd-check.sh 5` on `9bc137f`. It gives `status: fail` with two problems. Problem 1: "tests fail at HEAD (exit 1)". The only failures in `check-head.log` are `cargo-pins.test.mjs` test 9 (line 454), `operator-id.test.mjs` test 6 (line 766) and `rust-toolchain.test.mjs` test 5 (line 1035). These are the three hygiene tests from round 1 and phases 1-4. Each fails because the check worktree has no `yaml` (`hygiene.test.mjs` and the other `yaml` suites are skipped as "needs npm install: yaml", lines 14-16). In the main checkout `npm run test:scripts` passes 905/905. Problem 2: "final tests on base: unusable red evidence (exit 2)". In `check-final-tests-on-base.log`, test files that came in through the `main` merges import modules that do not exist at base, for example `scripts/supply-chain/check.mjs` (lines 1519, 1552-1666). The red commit `ccaa559` still exits 1, and `cargo test` passes in the check worktree (line 5696 of `check-head.log`). The operator has accepted the first gap (`approvals.md:12`, `tdd-gap-phases-2-8`) and the second (`approvals.md:13`, `tdd-gap-merge-artifact-landing`). | No code change. The operator decides at the escalation gate whether the recorded acceptances cover this round. The environment fix is mission 014 phase 1 (#63). |
| R3-02 | note | other | security | tooling/speckit/bin/review-plan.mjs:259 | I could not check here whether SonarCloud's quality gate on PR #96 now passes. OP-01's required change is in the source, and eslint on the file is clean. | None for this phase. Confirm the SonarCloud gate on the PR at landing. |

## Contract fidelity

- **OP-01 (S2871):** `review-plan.mjs:259` now sorts with `(a, b) => (a < b ? -1 : a > b ? 1 : 0)`. With no compare
  function, `Array.prototype.sort` orders strings by UTF-16 code units, and the relational `<`/`>` on two strings
  also compares code units, so the order is the same. The paths are strings (a `Set` of tasks paths and
  `git diff --name-only` lines), and `0` on equality cannot occur after the `Set` dedup. I checked the equivalence
  with my own inputs in a scratch script (nothing written to the repository). 20,000 random arrays mixed ASCII
  upper/lower case, `_`, `/`, `.`, digits, the empty string, Latin-1 letters, an astral emoji, `\uFFFF` and a lone
  high surrogate. The default sort and the new compare gave the same order on all of them. The operator required no
  behaviour change; this commit meets that.
- **Scope:** the phase 5 change since round 2 is `b48fe2a` (one line) plus the fix note `1319b49`. The other commits
  since `d6925ee` are phase 1 and phase 3 landing fixes, recorded in those phases' rounds, and the merge `23a3b84`
  of the phase 3 acceptance record. `sync-check` reports the installed copies in sync. `review-plan.mjs` has no
  rendered copy.
- **FR-012 / FR-013 / US4:** unchanged since round 1, which mapped them; `review-plan.mjs phase 5` still exits 0 with
  the lenses computed from the class, approved areas and stack paths.
- **Constitution:** VII: the fix note, the commit and the refreshed evidence hold no home, temporary or sandbox path.
  I grepped every `.log` and `.json` in `reviews/phase-5/` for `/home/`, `/tmp/` and `/root/` and found none. The
  logs show `<tmp>`. VIII: the fix changes no behaviour, so no test can fail first. The fix note says so, and
  `red-commits` correctly has no `fix-2` entry. X: `b48fe2a` and `1319b49` are signed off and have conventional
  subjects.
- **Lenses:** *security*: the compare function adds no input, I/O or shell use; the path set is still built only from
  the validated `base.sha` and fixed git arguments. *docs-hygiene*: `round-2-fixes.md` is plain and accurate. It
  names the tested candidate and the test count, and it states the reason for the skipped red test. *rust-host*: the
  phase's commits touch no Rust file or host. The workspace Rust checks pass on the candidate (below).

## Test quality

- No test was added or changed for this fix. `git diff ccaa559..HEAD -- tooling/speckit/test/review-plan.test.mjs
  tooling/speckit/test/verdict.test.mjs` is empty, so the phase's tests are unchanged since their red commit. The
  changes under `tooling/speckit/test/` since round 2 (`phase-paths.test.mjs`, `sync-check.test.mjs`) belong to the
  phase 1 and phase 3 rounds.
- The existing `review-plan` cases assert the exact `paths` arrays (`deepEqual`). A compare function that changed
  the order would fail them, and they pass (30/30).
- No `scaffold.sha`; none needed.

## Checks run

| Command | Candidate SHA | Result |
|---------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 5` | 9bc137f | `fail`: the same 3 `yaml` hygiene tests at HEAD; base lane exit 2 from main-merge tests (R3-01) |
| `npm run test:scripts` | 9bc137f | pass, 905/905 |
| `node --test tooling/speckit/test/review-plan.test.mjs tooling/speckit/test/review-plan-phase.test.mjs tooling/speckit/test/verdict.test.mjs` | 9bc137f | pass, 30/30 |
| `npm run hygiene` | 9bc137f | pass, 0 findings |
| `node tooling/speckit/bin/sync-check.mjs` | 9bc137f | pass, in sync |
| `npx eslint tooling/speckit/bin/review-plan.mjs` | 9bc137f | pass, clean |
| `node tooling/speckit/bin/review-plan.mjs phase 5` | 9bc137f | exit 0, lenses `[security, docs-hygiene, rust-host]` |
| `cargo fmt --all --check` | 9bc137f | pass |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | 9bc137f | pass |
| `cargo test --workspace --frozen` | 9bc137f | pass, all test binaries ok. The first run failed 3 `kitty-stub` `openapi` tests: `target/debug/kitty-stub` had been built inside a since-deleted tdd-check worktree, and its compiled-in `contracts/fixtures` path pointed there. After a rebuild (touching `main.rs`, no content change) every test passed |
| SonarCloud quality gate (PR #96) | - | not run: needs the remote analysis; see R3-02 |

## Earlier findings

- **OP-01 (round 2, blocking): resolved.** `b48fe2a` adds the explicit code-unit compare at
  `tooling/speckit/bin/review-plan.mjs:259`, exactly as required. It changes no behaviour (see Contract fidelity), so
  no `fix-2` red test is due.
