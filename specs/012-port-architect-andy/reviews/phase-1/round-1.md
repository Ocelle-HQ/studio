---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 31f397d268e63b4d833804a8dbe194a9de9eaf94
head: e0209423bdba40fde58aba4539efe000ab9e1c1b
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 1 review, round 1

Phase 1 (User Story 1, receipt validator) of `specs/012-port-architect-andy`, class `governance-security`, lenses
`security` and `docs-hygiene` from `review-plan.mjs current`. Change under review: `31f397d..e020942`.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | tooling/speckit/bin/architecture-evidence.mjs:377-396 | The history checks do not see merge commits. `git log --diff-filter=A/M/D` without `-m` or `--diff-merges` shows no diff for a merge, so a receipt or decision record that a merge commit adds, changes or deletes is never checked. I reproduced three bypasses in disposable fixture repositories (not committed). (1) A committed execution receipt with a blocking finding (`execution-status` exit 2) is rewritten clean inside a `--no-ff` merge commit; `execution-status` then exits 0 with `ready:true`. (2) A merge commit adds a receipt together with another file and is accepted. (3) A merge commit adds `architecture-1-decision.md` together with another file, under the subject `Merge branch side` and a forged `human:` row. It overrules an operator-routed blocking finding (exit 4 before, exit 0 after, `overruled:["ARCH-001"]`). FR-007 ("not added in a commit by itself, or was changed or deleted by a later commit"), FR-008 (the decision record is "created only by record-gate.sh and committed alone") and plan D3 and D11 are therefore enforced only for non-merge commits. The flow merges `origin/main` at landing (contracts/cli.md, callers), so merges are an expected path. Under the security lens this changes what may merge. | Make the A, M and D history checks cover merge commits, for example `git log --diff-merges=separate` (or `-m`) and judging each merge against its first parent, or refusing any merge commit that touches these paths. Commit red tests first (a `fix-1` red entry): a receipt changed in a merge, a receipt added in a merge with another file, a decision record added in a merge (wrong subject, other files). |
| R1-02 | blocking | specs/012-port-architect-andy/reviews/phase-1/tdd-check.json | `tdd-check.sh 1` reports `status: fail`, "tests fail at HEAD (exit 1)", at the candidate (rerun by me at e020942, see Checks run). The failing tests are `scripts/hygiene/cargo-pins.test.mjs` #9 and `scripts/hygiene/rust-toolchain.test.mjs` #5. Both fail in the tdd-check worktree because it has no `node_modules` (issue #63). The same tests pass in the main checkout (27/27). They also fail on the phase base (`final_tests_on_base_exit: 1`), so this phase did not cause them. However, the review procedure makes a `fail` status blocking, and I found no written operator acceptance of this gap: spec.md:391 and research R-8 expect skips, not failures. | The operator accepts the gap in writing for this phase, or the tdd-check worktree is made able to run (or skip) these package-dependent suites so that the check passes at the candidate. |
| R1-03 | blocking | specs/012-port-architect-andy/tasks.md:78 | T005 is not ticked. Its first two parts are done: `package.json` `test:scripts` lists the new test file, and `npm run test:scripts` and the file itself are green at the candidate. Its last step (`tdd-check.sh 1`) writes outside the implement role, and its result is R1-02. The procedure requires every task of the phase to be ticked with its work present. | Resolve the role conflict of T005's tdd-check step (operator decision, or move that step out of the implement task), then tick T005 once its work is complete. |
| R1-04 | note | tooling/speckit/bin/architecture-evidence.mjs:346 | The redactor runs as `spawnSync('bash', …)` and is looked up on `PATH`. git, by contrast, runs from a fixed system path (line 234) on purpose. Whoever controls `PATH` could fake the redaction check. The plan asks for a fixed path only for git, so this is a consistency and hardening note. | Consider resolving `bash` from a fixed system path, as for git. |
| R1-05 | note | tooling/speckit/bin/architecture-evidence.mjs:119 | A `checked` or `not-applicable` topic may name a `finding` id that the receipt does not contain. The probe was accepted with exit 0. An execution receipt that carries a `base` field is also accepted (lines 93-95 check only `phase`). Neither case is an FR-007 refusal case, but both are looser than the data model's shape. | Optionally refuse a dangling topic `finding` reference and a `base` on an execution receipt. |
| R1-06 | note | npm run hygiene | `npm run hygiene` exits 1 with 4 `private-repo-ref` findings: approvals.md:7-9 and the triage record line 13. All four are operator-id rows in this feature's flow records, all from before the phase base. Plan.md:61 (constitution VII row) and D11 (plan.md:406) accept exactly these findings until triage 011 is on main. Landing requires exit 0. The phase did not add any finding. | None for this phase. Before any approval, the operator should confirm that this accepted gap covers the check, because an approval needs every check that ran to pass. |
| R1-07 | note | tooling/speckit/bin/architecture-evidence.mjs:19-23 | Comments say "161's execution-contract.json marker" and "161's design-evidence.mjs". 161 is the source repository's feature number, and a reader of this public repository cannot resolve it. (docs-hygiene: plain, accurate wording.) | Say "the source feature 161 at 53196e3f" once, or name the source path. |

## Contract fidelity

- **Modes and exit codes (contracts/cli.md).** All seven modes exist (lines 236-341), and their outputs have the
  contracted keys. Exit 3 is used only for the unbound stale partial phase round (line 323) and exit 4 only when the
  operator is required (line 338). Errors are printed as `architecture-evidence: <message>`. `architecture-check.sh`
  resolves the feature from `.specify/feature.json`, checks it against `^(specs|ops)/NNN-x$` and that it is inside
  the repository, and runs the validator beside it. It does not call `design-evidence.mjs` (T004).
- **Applicability (D1).** `ops/` is never applicable. A class without a boolean `architecture_review`, an unknown
  class, an unreadable `classes.json` and a malformed or duplicate `architecture_legacy` entry all exit 2. It fails
  closed (lines 166-196). Squad round records are never read.
- **Receipt checks (D3, FR-007).** Canonical JSON, the six topics, ARCH ids, an operator route that must be
  blocking, an unknown topic that must name a blocking finding, committed bytes, a gap-free series, the redaction
  check and the `human:` refusal are all present and tested. The history checks implement D3's rule for linear
  history only; merges escape (R1-01).
- **Freshness (D2).** Equality outside `<feature>/reviews` and `knowledge/speckit-flows/runs`. The landing base
  must be exactly equal (line 128). `phase-status` binds to the head of the latest round, or to HEAD when there is
  no round.
- **Decision records (D11).** Format, digest binding, blocking-only ids, choices and the operator cell are checked.
  The record applies to receipt K only, because only the latest receipt's record is read (line 329). The operator
  id is never printed. The added-alone and subject checks inherit R1-01.

## Test quality

- The test file was added in red commit `83204db`. `git diff 83204db..HEAD -- tooling/speckit/test/` is empty, so
  no test was weakened after the red commit.
- In the red run, 58 of 58 tests fail. They fail on assertions: the expected exit code, or the message regex
  against the scaffold's "not implemented". There are no `ERR_MODULE_NOT_FOUND` or `SyntaxError` failures in
  `red-phase.log` or `check-red-phase.log`.
- Scaffold `eaf6356` adds signatures only: exports that throw, a CLI that exits 2, and no test file. The final
  tests fail against it (`final_tests_on_scaffold_exit: 1`, 58 architecture failures).
- Every FR-007 case listed in T001 has its own test, each with a specific exit code and message regex. The
  applicability, currency, stale partial round, numbering, decision record, timing, landing and
  `architecture-check.sh` cases are present. There are no `skip`, `only` or conditional assertions. The operator id
  leak is asserted on both stdout and stderr.
- Gap: no test builds a merge commit, so R1-01 went unnoticed. The fix needs those red tests.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `STORY_TEST_SUITES=node .specify/extensions/story/scripts/tdd-check.sh 1` (rerun, because the committed `tdd-check.json` was for `af32f28`, not HEAD) | e0209423bdba40fde58aba4539efe000ab9e1c1b | `fail`: tests fail at HEAD (exit 1). Only `cargo-pins.test.mjs` #9 and `rust-toolchain.test.mjs` #5 fail in the worktree. All 58 architecture-evidence tests pass there. |
| `node --test tooling/speckit/test/architecture-evidence.test.mjs` | e0209423bdba40fde58aba4539efe000ab9e1c1b | pass, 58/58 |
| `npm run test:scripts` | e0209423bdba40fde58aba4539efe000ab9e1c1b | pass, 353/353 |
| `node --test scripts/hygiene/cargo-pins.test.mjs scripts/hygiene/rust-toolchain.test.mjs` (main checkout, `node_modules` present) | e0209423bdba40fde58aba4539efe000ab9e1c1b | pass, 27/27 |
| `npm run hygiene` | e0209423bdba40fde58aba4539efe000ab9e1c1b | fail, exit 1, 4 `private-repo-ref` findings, all accepted by plan.md:61 (R1-06). sync-check passes. |
| Boundary probes of `architecture-evidence.mjs` in disposable fixture repositories (merge commit history, dangling topic finding reference, execution `base`) | e0209423bdba40fde58aba4539efe000ab9e1c1b | 3 merge bypasses (R1-01), 2 loose shapes (R1-05). The probes were not committed. |
| Sandbox path grep over the changed files and the phase-1 evidence | e0209423bdba40fde58aba4539efe000ab9e1c1b | none found |
| Rust checks (`cargo fmt`, `clippy`, `test`) | n/a | not run: this phase changes no Rust |

## Earlier findings

None: this is round 1.
