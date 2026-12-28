---
phase: 2
round: 6
reviewer: reviewer-renata
verdict: changes_requested
base: acc72f090be32c13260db51564d9a69f3ebc16ca
head: 3f06a44990bd2cc9d9a56ada7480472dcf158a91
tdd_check: fail
lenses: [security, docs-hygiene, rust-host, lit]
---

# Phase 2 review, round 6

This round reviews the fix for round 5:
- fix commit `ef9886f`, which changes `docs/development-workflow.md`, `tooling/speckit/bin/route-implementer.mjs` and
  `tooling/speckit/test/studio-story-workflow.test.mjs`;
- fix note `6e5d125` (`round-5-fixes.md`);
- evidence commit `3f06a44`;
- the merge of `origin/main` at `b73181f`, which came before the fix.

The candidate is `3f06a44`. Its code is the code of `ef9886f`, because `6e5d125` and `3f06a44` change only files
under `reviews/phase-2/`.

R5-02 and R5-03 are resolved as the fix note says. The verdict is still `changes_requested`, for two reasons:
- R6-01: the red/green check is still `fail`. Its two problems are the same environmental gaps the operator accepted
  in writing.
- R6-02: `npx eslint .` fails on the candidate. Both errors are in phase 1's and phase 5's code, and the operator has
  scheduled them for their own rounds.

Phase 2's own code has no open finding.

The lenses come from `node tooling/speckit/bin/review-plan.mjs phase 2` (exit 0): class `governance-security`, areas
`security` and `docs-hygiene`, and `stack_lenses: [rust-host, lit]`.
- `lit` is new this round. It comes only from the main merge, which bumps `svelte` in `apps/storybook/package.json`
  and `markdown-it` in `packages/mission-ui/package.json`. Phase 2 has no Lit or Svelte code, so nothing for this lens
  to judge.
- `rust-host` comes from `Cargo.toml`, `Cargo.lock` and `crates/kitty-core/src/contract.rs`. Their changes since round
  5 are main's dependency bumps (serde, hyper, sha2) and a known-answer digest test, all brought in by the merge.

`tooling/speckit/bin/architecture-check.sh required` prints `{"applicable":false}`, so this round binds no Architect
Andy receipt. Phase 2 predates routing records, so it has no `route.json`. That is expected, and it is not a finding.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R6-01 | blocking | red-first | security | specs/001-stack-specialist-implementers/reviews/phase-2/tdd-check.json | The committed file's `head` was `6e5d125`, not HEAD, so I re-ran `tdd-check.sh 2` on `3f06a44`. It returns `status: fail` with the same two problems as round 5. (1) "final tests on base: unusable red evidence (exit 2)": the base lane fails on main-merge tests, for example `check-final-tests-on-base.log:348-531`, the eight locked-fetch exception tests that phase 2's base does not have. (2) "tests fail at HEAD (exit 1)": the only failures in `check-head.log` are the three hygiene tests at lines 454, 766 and 1035. They fail the same way at red `449b32d` (`check-red-fix-4.log`, the same lines). All three pass in `npm run test:scripts` on the candidate (921/921). Every red commit (`phase`, `fix-1`, `fix-4`) still exits 1 on assertions. Approvals rows `tdd-gap-phases-2-8` and `tdd-gap-merge-artifact-landing` accept exactly these gaps. | None in the code. Under the review rules a `fail` cannot be approved. Whether those two acceptances cover this round is the operator's call at the escalation gate. |
| R6-02 | blocking | other | security | tooling/speckit/test/phase-paths.test.mjs:267; tooling/speckit/test/verdict.test.mjs:72 | `npx eslint .` with `@eslint/js` 10.0.1 (from main, through merge `b73181f`) fails on the candidate. There are 2 `no-useless-assignment` errors, `let config = null` and `let out = null`. `git blame` puts them in `6a1c66d` (phase 1 red, an ancestor of this phase's base) and `ccaa559` (phase 5 red). Neither line is phase 2's code. ESLint on every other JS/MJS file changed since base passes. | None in phase 2. The operator has put both sites in their own rounds (phase 1 and phase 5). This finding clears when those rounds land. |
| R6-03 | note | test-quality | security | tooling/speckit/extensions/story/scripts/route.sh:25 | Carried from R5-04: the post-commit `in_head` guard has no test. It is defence in depth, and the round 5 analysis still holds. | Optional. |
| R6-04 | note | docs-hygiene | docs-hygiene | specs/001-stack-specialist-implementers/research.md:298 | Carried from R5-05: the planning-time wording "when the record was newly written" stays on purpose. The contract and now `docs/development-workflow.md` carry the current rule. | Optional: a one-line pointer to the contract. |

## Contract fidelity

**R5-02 (`docs/development-workflow.md:175-178`).** The new text says four things:
- HEAD decides, not the working tree;
- the record is committed whenever HEAD does not hold it, also after a refused commit;
- nothing is committed only when HEAD already holds it;
- the script never exits 0 unless HEAD holds the record.

This matches `route.sh:21-26`: the `in_head` check, then a pathspec commit, then the post-commit `in_head` guard. It
also matches `contracts/route-cli.md` § `route.sh`. The surrounding sentences are unchanged and still true: the record
is committed alone with `chore(phase-N): routing record`, and `--record` refuses an agent file that has uncommitted
changes. The new prose has no private references or sandbox paths.

**R5-03 (`route-implementer.mjs:138`, `:174`; `studio-story-workflow.test.mjs:73`).** Each `= null` initializer was
dropped. In all three places, every path either assigns the variable before it is read or refuses:
- the `try` assigns it;
- the `catch` sets it to `null`.

So behaviour is unchanged. `real` is still `null` on a stat or realpath error, and the feature and record confinement
checks at `:144` and `:180` read the same values. The commit touches only these three files and the docs file.

**Merge `b73181f`.** It merged with no conflicts. It brings main's own fixes (for example `ac0f419`, the same
`no-useless-assignment` cleanup in four other test files) and main's dependency bumps. Phase 2's mechanisms
(`route-implementer.mjs`, `route.sh`, `lib/profile-section.mjs`, `lib/phase-paths.mjs`) are byte-identical to round
5's candidate, apart from the two R5-03 lines. `sync-check` confirms the installed copies match.

Every phase 2 task in `tasks.md` is still ticked (T006 to T019, 14 of 14).

## Test quality

- There is no red commit this round, and that is justified. R5-02 is prose only, and R5-03 removes dead initial
  assignments with no behaviour change, so no test could fail first.
- `git diff 449b32d..HEAD -- tooling/speckit/test` (since the last red commit) changes four files, one line each:
  - `studio-story-workflow.test.mjs:73` is R5-03;
  - `architecture-evidence.test.mjs`, `architecture-gates.test.mjs` and `review-plan.test.mjs` come from main
    (`ac0f419`, through the merge).

  Each change only turns `let x = null` into `let x`, and the `catch` still sets `null`. No assertion was changed,
  loosened, skipped or deleted. `studio-story-workflow.test.mjs:79` still asserts the exact registry version.
- The round 4 tests that phase 2's mechanisms rest on are unchanged, and they pass on the candidate: OP-01 re-run, the
  OP-02 and OP-03 timing tests, and the guard tables.
- There is no `scaffold.sha`.

## Checks run

| Check | Candidate | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 2` | `3f06a44` | `fail`: base lane exit 2, head exit 1 from the three environmental hygiene failures (R6-01). Red commits `phase`, `fix-1`, `fix-4` exit 1. |
| `npm run test:scripts` | `3f06a44` | pass: 921 tests, 921 pass, 0 fail, 0 skipped |
| `npm run hygiene` (sync-check + `check-hygiene.mjs`) | `3f06a44` | pass: copies in sync, 0 findings |
| `npx eslint .` (`@eslint/js` 10.0.1) | `3f06a44` | fail: 2 errors, at `phase-paths.test.mjs:267` and `verdict.test.mjs:72` (R6-02) |
| `npx eslint` on every `.mjs`/`.js` file changed since base, except those two files | `3f06a44` | pass |
| `cargo fmt --all --check` | `3f06a44`, clean detached worktree | pass |
| `cargo clippy --workspace --all-targets --offline -- -D warnings` | `3f06a44`, clean detached worktree | pass |
| `cargo test --workspace --offline` | `3f06a44`, clean detached worktree | pass: 241 passed, 0 failed, 1 ignored (`crates/kitty-core/tests/latency.rs:34`, the NFR-003 measurement, not a gate) |
| CI (`Gate: eslint`, SonarCloud) on the candidate's PR merge ref | `3f06a44` | not run: the candidate is not pushed, so no CI run exists for it. The local `npx eslint .` above uses the same `@eslint/js` 10.0.1 that CI's merge ref uses. |

## Earlier findings

| Round | ID | Resolved | Evidence |
|---|---|---|---|
| 5 | R5-01 | no (environmental, operator-accepted) | Carried as R6-01. The problems and failing tests are the same, and the approvals rows `tdd-gap-phases-2-8` and `tdd-gap-merge-artifact-landing` still cover them. The fix note disputes it and makes no code change, which is right. |
| 5 | R5-02 | yes | `docs/development-workflow.md:175-178` states the HEAD rule of `contracts/route-cli.md` § `route.sh` (see Contract fidelity). |
| 5 | R5-03 | yes, for phase 2's sites | `route-implementer.mjs:138`, `:174` and `studio-story-workflow.test.mjs:73` are now `let real;` and `let reg;`. ESLint 10 reports no error in them. The two remaining sites belong to phases 1 and 5 (R6-02). |

Round 2's R2-01 was accepted by the operator (`operator-accepted.md`, `accepted_round: 2`). It is the same
environmental gap as R6-01.
