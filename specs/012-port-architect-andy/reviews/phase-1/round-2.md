---
phase: 1
round: 2
reviewer: reviewer-renata
verdict: changes_requested
base: 31f397d268e63b4d833804a8dbe194a9de9eaf94
head: 8eb145dd40fb4785f6f0cfbbc3d6cc7f52c5931b
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 1 review, round 2

Phase 1 (User Story 1, receipt validator) of `specs/012-port-architect-andy`, class `governance-security`, lenses
`security` and `docs-hygiene` from `review-plan.mjs current`. Change under review: `31f397d..8eb145d`. Since round 1,
these commits were added: red `b318715`, fix `9e40f08`, fix note `6b8ea62` and the orchestrator's red/green check
`8eb145d`.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2-01 | blocking | tooling/speckit/bin/architecture-evidence.mjs:384-395 | The R1-01 fix compares a merge with its first parent only (`--diff-merges=first-parent`). That makes the merge check one-sided: a merge that keeps its first parent's receipt and drops the second parent's committed receipt shows no diff, so no check sees it. I reproduced this in disposable fixture repositories (not committed). (A) `main` commits receipt 1 with a blocking finding, alone; `execution-status` exits 2. A branch made from before that commit adds a clean receipt 1, also alone. That branch runs `git merge -s ours main`, and `main` fast-forwards to it. `execution-status` then exits 0 with `ready:true, blocking:0`. (B) The same, with an operator-routed finding (exit 4 before), where the merge conflict is resolved with `git checkout --ours`. The result is exit 0, `ready:true`. Both commits that add the path pass the added-alone check, and no `M` or `D` commit is listed. A committed receipt is therefore replaced through a merge, which FR-007 and plan D3 forbid (a receipt "changed or deleted by a later commit"). Under the security lens, this changes whether a blocking finding stops the gate. The same mechanism applies to a decision record path. | Judge a merge against every parent (`--diff-merges=separate`, or `-m`). Then the probe merge shows `M` against its second parent and is refused. Also, or instead, refuse a receipt or decision record path that has more than one adding commit. Commit red tests first (a `fix-2` red entry): the two probes above, plus the same probe for a decision record. |
| R2-02 | blocking | specs/012-port-architect-andy/reviews/phase-1/tdd-check.json | `tdd-check.sh 1` still reports `status: fail`, "tests fail at HEAD (exit 1)". I reran it at the candidate. The only failures are `scripts/hygiene/cargo-pins.test.mjs` #9 and `scripts/hygiene/rust-toolchain.test.mjs` #5, which need the npm package `yaml`. The tdd-check worktree cannot see that package (issue #63). They fail on the phase base too (`final_tests_on_base_exit: 1`), and they pass in the main checkout as part of `npm run test:scripts` (359/359). The phase did not cause them, but no written operator acceptance of the gap is recorded (R1-02 was deferred to the operator). | The operator accepts the gap in writing for this phase, or the tdd-check worktree is made able to run these suites, so that the check passes. |
| R2-03 | note | tooling/speckit/bin/architecture-evidence.mjs:391-395 | Here the fix is stricter than the flow needs. A receipt committed alone on a side branch and then brought in by a `--no-ff` merge is refused ("was added by merge commit"), because the merge adds it relative to its first parent. I probed this in a disposable fixture. The flow merges `origin/main` into the feature branch (plan.md:258), so the feature's own receipts are always on the first-parent side, and this case does not come up in the flow. Round 1 accepted refusing any merge that touches these paths, so this is not blocking. | None required. If R2-01 is fixed with `separate`, keep this refusal or state it in contracts/cli.md. |
| R2-04 | note | specs/012-port-architect-andy/tasks.md:78 | To resolve R1-03, the implementer reworded approved task T005 and moved its `tdd-check.sh` step to the orchestrator. Round 1 offered this option. tasks.md is gate-approved (approvals.md, tasks row), and its digest is the execution stage's `input_digest` (seam 2). Any later execution pin therefore binds the edited text. | None for this phase. The operator should know at the phase gate that the approved tasks.md changed. |
| R2-05 | note | npm run hygiene | Unchanged from R1-06: exit 1, with the same 4 `private-repo-ref` findings in approvals.md:7-9 and triage line 13. All four are from before the phase and are accepted by plan.md:61 and D11. None is new. | None for this phase. The operator should confirm the accepted gap before approval. |

## Contract fidelity

- **R1-01 fix (D3, D11, FR-007, FR-008).** `history()` now uses `git log --full-history --diff-merges=first-parent`
  and records each commit's parents. A merge commit whose first-parent diff adds, changes or deletes a receipt or a
  decision record is refused, with a message that names the merge commit (lines 391-395). All three round-1 bypasses
  are closed: a receipt changed in a merge, a receipt added in a merge with another file, and a decision record
  added in a merge. Tests 52-56 cover them, and a merge of `origin/main` that does not touch these paths still passes
  (test 57). The rule is still one-sided, because a merge is never compared with its other parents. See R2-01.
- **R1-04 hardening.** The redaction script now runs with `bash` from fixed system locations (line 236), and the
  validator refuses to run when none is found (line 348). This matches the git lookup.
- **Docs-hygiene.** The provenance header defines "the source" once (source file and feature at `53196e3f`) and no
  longer uses a bare "161's" (R1-07). The new comments in `history()` say what they do and cite the round. I found
  no absolute machine paths in the changed files or the phase-1 evidence. The tdd-check logs use `<tmp>`.
- No other mechanism changed since round 1. The round-1 assessment of the modes, exit codes, applicability,
  freshness and decision records still holds.

## Test quality

- The six merge tests were added in red commit `b318715` (`fix-1` in `red-commits`). In `red-fix-1.log`, tests 52-56
  fail on their assertions: either the exit code is 0 where a refusal is expected, or the message does not match
  `/merge commit/`. None of them fails with `ERR_MODULE_NOT_FOUND` or `SyntaxError`. The guard test 57 passes, as it
  should.
- `git diff b318715..HEAD -- tooling/speckit/test/` is empty, and `git diff 83204db..b318715` only adds tests. No
  test was weakened, skipped or loosened.
- Each new test asserts a specific exit code and a message regex. The decision-record merge test also asserts that
  the operator id does not leak. There is no `skip`, `only` or conditional assertion.
- Gap: no test covers a merge that drops a parent's committed receipt (R2-01). The fix for R2-01 needs those tests.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `STORY_TEST_SUITES=node .specify/extensions/story/scripts/tdd-check.sh 1` (rerun, because the committed `tdd-check.json` was for `6b8ea62`, not HEAD) | 8eb145dd40fb4785f6f0cfbbc3d6cc7f52c5931b | `fail`: tests fail at HEAD (exit 1). Only `cargo-pins.test.mjs` #9 and `rust-toolchain.test.mjs` #5 fail (R2-02). The red commits `phase` and `fix-1` both exit 1. Base and scaffold exit 1. |
| `node --test tooling/speckit/test/architecture-evidence.test.mjs` | 8eb145dd40fb4785f6f0cfbbc3d6cc7f52c5931b | pass, 64/64 |
| `npm run test:scripts` | 8eb145dd40fb4785f6f0cfbbc3d6cc7f52c5931b | pass, 359/359 |
| `npx eslint --max-warnings 0` on the validator and its test file | 8eb145dd40fb4785f6f0cfbbc3d6cc7f52c5931b | pass |
| `npm run hygiene` | 8eb145dd40fb4785f6f0cfbbc3d6cc7f52c5931b | fail, exit 1, 4 accepted `private-repo-ref` findings (R2-05) |
| Merge-boundary probes of `architecture-evidence.mjs` in a disposable worktree and fixture repositories: merge `-s ours` dropping a blocking receipt, conflict resolved with `--ours` dropping an operator-routed receipt, a legitimate side-branch receipt merged with `--no-ff` | 8eb145dd40fb4785f6f0cfbbc3d6cc7f52c5931b | 2 bypasses, exit 0 `ready:true` (R2-01). 1 strict refusal (R2-03). The probes were not committed, and the worktree was removed. |
| Sandbox path grep over the changed files and the phase-1 evidence | 8eb145dd40fb4785f6f0cfbbc3d6cc7f52c5931b | none found |
| Rust checks (`cargo fmt`, `clippy`, `test`) | n/a | not run: this phase changes no Rust |

## Earlier findings

- **R1-01: partly resolved.** The three reproduced bypasses are closed and red-tested (`fix-1`, tests 52-56). The
  first-parent-only comparison leaves the dropped-parent bypass in R2-01 open.
- **R1-02: not resolved.** It is deferred to the operator, and no written acceptance is recorded yet. It carries
  forward as R2-02.
- **R1-03: resolved.** T005 is ticked (tasks.md:78), and the work it names is present: `package.json`
  `test:scripts` lists the file, and both runs are green. The `tdd-check.sh` step was moved to the orchestrator,
  which is one of the options round 1 offered. See note R2-04.
