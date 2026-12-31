---
scope: landing
round: 1
reviewer: reviewer-renata
verdict: approved
base: fcf060a13b7f3a4babdea74f837c4deccc84f697
head: 74e702d3aaf45230f119284c0728b27426026276
tdd_check: fail
lenses: [security, ci-perf]
---

# Landing review, round 1

Change under review: the integrated diff `origin/main...HEAD`. `origin/main` is at fcf060a (#96), which is also the
merge base. HEAD 74e702d merges fcf060a into the branch. The merge resolved conflicts in `package.json`,
`tooling/speckit/bin/scope-check.sh` and `docs/development-workflow.md`. Class `governance-security`; lenses security
and ci-perf (`review-plan.mjs current`). This is a fresh second opinion on correctness and fail-closed behaviour,
contract compatibility, the two lenses and test quality.

The substantive change is `story_same_code` plus the new `story_gate_rows_only` in the story `common.sh` (both install
copies), the argument order in `units.sh:82`, `sameArchitectureContent` plus `gateRowsOnly` and a byte reader
`gitBytes` in `architecture-evidence.mjs`, the `*/approvals.md` operator rule in `scope-check.sh`, one entry in
`package.json` `test:scripts`, two doc paragraphs and the tests. The rest is spec, plan, review and flow records.

About `tdd_check: fail`. The committed `reviews/phase-1/tdd-check.json` (head 235661f) records `fail`. The cause is the
environment: three hygiene end-to-end tests fail in the detached worktree, which has no `node_modules`. That was phase
1 round 1, R1-01, and the operator accepted it in writing (`reviews/phase-1/operator-accepted.md`, 2026-12-28). I
re-ran `tdd-check.sh 1` at 74e702d in a disposable worktree (not committed). At HEAD the same three tests fail and
nothing else (3 `not ok`: cargo-pins 9, operator-id 6, rust-toolchain 5). The red lane fails only for the planned
reasons plus those three. The base lane now exits 2 ("unusable red evidence"). That second problem comes from the
merge, not from this PR: HEAD's test set now holds #96's suites, and on the pre-merge base b3515a1 they cannot load
or fail (`landing-record`, `profile-scorecard`, `sync-check` and others; see L1-01). This approval rests on the
operator's written acceptance, on that reproduction and on the evidence under Test quality. It does not rest on a
passing `tdd-check.sh`, because there is none.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| L1-01 | note | red-first | ci-perf | `.specify/extensions/story/scripts/tdd-check.sh` (run at 74e702d) | At the merged head, `tdd-check.sh 1` reports a second problem besides the accepted environment gap: "final tests on base: unusable red evidence (exit 2, expected assertion exit 1)". The final tests now include #96's suites, which do not exist on base b3515a1 and need #96's code there. So they fail as module errors (exit 2), not as assertions. Any re-run of `tdd-check.sh` on a candidate that contains main gives this, so the merged head can never produce a clean red/green result for this phase. `units.sh --require-all` still passes at HEAD, because it reads the committed `tdd-check.json` (head 235661f). That head is the same code as the round's head. | None for this PR. For the landing pass: `ocelle-land` §2 step 2 merges `main` only after the fold, and step 7 proves the fold with `tdd-check.sh N`. Run that proof on the folded pre-merge history. Expect, and record, this exit-2 result for any re-run on the merged candidate. Do not treat it as a regression. |
| L1-02 | note | scope | security | `specs/026-gate-row-review-freshness/reviews/landing/` | There is no `start.sha`. The merge 74e702d and this review commit were made before `landing-record.mjs start`, although `ocelle-land` says the landing record starts before any landing commit. If `start.sha` is written now, `landing-record.mjs write` puts the merge and this review into phase 1's bucket, not the landing bucket. | Orchestrator: settle the landing record order before the fold and `landing-record.mjs write`. That is the orchestrator's step, not a reviewer's. |
| L1-03 | note | contract-fidelity | security | `tooling/speckit/extensions/story/scripts/common.sh:149-151`; `tooling/speckit/bin/architecture-evidence.mjs:203-205` | This is phase 1 R1-02, still open and carried here so it is not lost. The note rule counts bytes outside 0x80-0xBF. So it accepts a note of up to 1200 continuation bytes, which `record-gate.sh:47` would refuse as more than 200 characters. That is wider than FR-004's "no wider" for invalid UTF-8. The width stays inside the note cell (no `|`, no C0 or DEL, at most 1200 bytes), so it cannot carry a change past the comparison. | Follow-up candidate only (a spec Terms tightening by the operator). |
| L1-04 | note | test-quality | security | `tooling/speckit/test/architecture-gates.test.mjs:795`, `:842-850` | The FR-011 test loops over a fixed `ROLES` list from before #96, without `squash` and `scorecard`. The merge gave `scorecard` `$approvals` in its denied list, and `squash` kept its exact `$fd/approvals.md` allowance (scope-check.sh:43, :57-58, :70). main's `scope-check.test.mjs:123-137` and `:169` cover both behaviours, so nothing goes untested. But a role added later does not join the FR-011 loop by itself. | Optional: derive the role list from `scope-check.sh` (its usage error lists them), or assert that `ROLES` plus the two orchestrator roles equals that list. |

There are no blocking findings.

## Contract fidelity

- **FR-001 and FR-002, two implementations (FR-005).** Both sides take the same steps in the same order. They check
  both commits. They diff with `$feature/approvals.md` excluded next to `reviews/` and the knowledge runs. If
  `approvals.md` did not change, the answer is the same content. Otherwise they need mode `100644 blob` at both ends
  (`ls-tree --full-tree`), A empty or ending in LF, B longer with A as a byte prefix, a suffix that ends in LF and
  holds no NUL, an object format of `sha1` (40) or `sha256` (64), and every suffix line matching the gate-row grammar
  with the length limits. I compared the bash and node regexes token by token against `record-gate.sh:44-47, :118`
  at HEAD. #96 changed `record-gate.sh` (the new `--approvals` mode) but not the feature row format or its limits, so
  the grammar still matches its producer.
- **FR-007, fail closed.** Bash: the first `git diff --quiet` returns 1 on any difference or error. The helper runs in
  a subshell, and every failing step `exit 1`s. Node: every git error lands in `catch` and returns false. A caller
  without `gitBytes` gets false. A bad SHA fails both (my probe "bad sha").
- **FR-006 and FR-012, consumers and order.** Only `story_same_code` and `sameArchitectureContent` changed. No consumer
  has its own exception. Call order at HEAD: `units.sh:82` passes (round head, tdd-check head), `verdict.sh:40`
  (round base, phase base), `verdict.sh:58` (round head, phase end), `receiptCurrent` (receipt head, candidate). Each
  passes the reference first. `architecture-evidence.mjs:365` is the only production caller of the node function,
  and it passes `gitBytes(root)`, which uses the same fixed `GIT` path as `gitIn`.
- **SC-001 on this branch itself.** In a disposable worktree at 8fd0c1a (the pre-merge head, whose last commit is the
  operator's feature-gate row after round 1), `verdict.sh 1` reports `fresh: true`, `units.sh --require-all` gives
  `ok: true`, and `architecture-check.sh phase-status 1` gives exit 0 (`ready: true`, digest
  `sha256:329c64b7…` as bound in round 1). I swapped in the pre-fix `common.sh`, `units.sh` and
  `architecture-evidence.mjs` from b3515a1 and re-ran in that worktree: `fresh: false`, and phase-status is refused
  as "stale architecture receipt". This is the #149 failure, reproduced and then fixed on real records.
- **FR-011, scope.** `approvals="*/approvals.md"` is in `operator`, which reaches `planner` and `implement`, and in the
  denied list of every other delegated role. `docs/governance/scorecard-approvals.md` does not match
  `*/approvals.md` (the glob needs `/approvals.md`), so the scorecard role's own gate record stays allowed. `squash`
  is the orchestrator's gated branch and keeps exactly `$fd/approvals.md`. The merge resolution of `scope-check.sh`
  keeps #96's `route_record`, `landing_record`, `squash` and `scorecard` entries, and this PR's `$approvals` on
  every delegated role. `package.json` holds the union of both test lists. The docs paragraph keeps #96's two-role
  sentence and adds the operator-record sentence.
- **FR-008.** Both `common.sh` copies and both `units.sh` copies are byte-identical, and `sync-check.mjs` exits 0.
- **Contract compatibility.** No Rust, OpenAPI, frontend or `contracts/` file changed. `sameArchitectureContent`
  gained an optional fifth parameter. Existing four-argument callers keep the old answer when `approvals.md` did not
  change, and get "different" when it did, which is the old behaviour. `receiptCurrent`'s signature is unchanged.
- **Phase-status at HEAD.** `architecture-check.sh phase-status 1` at 74e702d is refused as stale. That is expected,
  and it is not a defect: the merge brought #96's code into the candidate, and the landing architecture receipt
  (`ocelle-land` §4.2) is the step that judges the integrated candidate.
- **My own boundary probes** (a fixture repository in a scratch directory, both implementations each time, not
  committed): a feature row, a `fold-phase-2 more-rounds` row, a 64-character operator, a 200-byte ASCII note, a
  200-character UTF-8 note and gate rows plus `reviews/` and runs changes each gave same/same. A 65-character
  operator, a 41-byte gate, a digit in the choice, an upper-case HEAD, a tab in the note, a leading space, second
  60, a trailing hyphen in the gate, a 201-byte note, a CRLF row, the exec bit set on `approvals.md`, `approvals.md`
  replaced by a symlink, a gate row plus a `spec.md` edit, a gate row plus a new file in the feature directory, the
  reverse direction (B to A) and a non-existent SHA each gave different/different. A note holding `$(touch PWNED)`,
  backticks and `${IFS}` gave same/same, and nothing was evaluated (no file created). All 24 answers matched the
  spec, and the two implementations agreed on every one.

## Security lens

The change loosens a merge gate on purpose. The triage has operator approval for that (Q1, Q2), and so do the four
fork decisions in spec.md. The loosening is limited to well-formed gate rows appended to the feature's own
`approvals.md`. Every other byte change, in that file or anywhere outside `reviews/` and the knowledge runs, still
makes the evidence stale. The single-writer premise is enforced for every delegated role by `scope-check.sh`. A
role that plants a well-formed row would be rejected by the post-delegation check. There are no secrets, no
workflow, permission, trigger or pin changes, and no new dependency. `gitBytes` takes git from the same fixed system
locations as `gitIn` (no `PATH` lookup). The bash helper evaluates no row content (probe above). Fixtures use
`example.invalid`. `npm run hygiene` reports 0 findings, so there are no sandbox paths in the committed evidence.

## ci-perf lens

There is no new workflow or job. CI runs `pnpm test:scripts`, and the new suite is in that list at HEAD after the
merge. The branch's sync-check test (`sync-check.test.mjs:176-182`) fails if a tracked `tooling/speckit/test/*.test.mjs`
is missing from the list, so a suite cannot drop out of CI silently. That test passes at HEAD with #96's new suites.
The new suite takes 5.9 s wall time. The common path adds one single-path `git diff`, and the byte check runs only
when `approvals.md` changed. No skipped gate counts as success in the new code. The worktree skips in `story-test`
are reported as `fail` by `tdd-check`, never as a pass (L1-01, and the TDD paragraph above).

## Test quality

- The red commit f9b1885 holds test files only: `same-content.test.mjs` (new), `architecture-gates.test.mjs`,
  `architecture-evidence.test.mjs` and `sync-check.test.mjs`. `git diff f9b1885 74e702d` shows no change to
  `same-content.test.mjs`, `architecture-gates.test.mjs` or `architecture-evidence.test.mjs`. The `sync-check.test.mjs`
  diff since red is #96's merge only: wider imports and new tests. The branch's test-list check is unchanged
  (`git diff origin/main 74e702d -- tooling/speckit/test/sync-check.test.mjs` is exactly that one test). No test was
  weakened, skipped or loosened after red, and the new suite has no `skip`, `only` or `todo`.
- My red-lane re-run at 74e702d fails for the planned reasons: the receipt CLI case, E1, both E2 cases, the FR-011
  scope test, the same-content cases and the test-list check, plus the three accepted environment failures. This
  matches the committed `red-phase.log` and the phase 1 round 1 analysis.
- Every comparison case asserts the `{bash, node}` answer pair with `deepEqual`, so each case also checks that the
  two agree (US3). The end-to-end cases assert the exit codes and JSON of `units.sh`, `verdict.sh` and
  `phase-status`. US1 scenarios 1-5, US2 scenarios 1-9, US3 and the edge cases each have a test, as mapped in phase
  1 round 1. My probes above found no case where the tests and the implementation disagree with the spec.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `pnpm test:scripts` | 74e702d | pass, 1017/1017, 35 s |
| `npm run hygiene` (sync-check, then `check-hygiene.mjs`) | 74e702d | pass, sync-check in sync, 0 findings |
| `node --test tooling/speckit/test/*.test.mjs` | 74e702d | pass, 493/493 |
| `node --test tooling/speckit/test/same-content.test.mjs` | 74e702d | pass, 87/87, 5.9 s |
| `node tooling/speckit/bin/sync-check.mjs`; `cmp` of both `units.sh` copies | 74e702d | pass, exit 0; identical (`common.sh` copies: `diff` identical) |
| `.specify/extensions/story/scripts/units.sh --require-all`; `units.sh` | 74e702d | `{"ok":true,"phases":[1],"problems":[]}`; `[]` |
| `.specify/extensions/story/scripts/verdict.sh 1` | 74e702d | ok, round 1 `changes_requested` (operator-accepted), no problems |
| `tooling/speckit/bin/architecture-check.sh phase-status 1` | 74e702d | exit 2, stale receipt (expected after the merge; the landing receipt judges the integrated candidate) |
| `.specify/extensions/story/scripts/tdd-check.sh 1` (disposable worktree, not committed) | 74e702d | fail: head exit 1 (the three accepted environment failures only), red exit 1, base exit 2 (L1-01). 5 min |
| `verdict.sh 1`, `units.sh --require-all`, `architecture-check.sh phase-status 1` (disposable worktree) | 8fd0c1a | fresh true; ok; exit 0, ready |
| The same three with the pre-fix scripts from b3515a1 (disposable worktree) | 8fd0c1a | fresh false; phase-status refused as stale (the #149 failure) |
| Boundary probes, 24 cases, both implementations (scratch fixture) | 74e702d scripts | all as the spec says, bash and node agree |
| `cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo test` | — | not run: the change touches no Rust |
| CI and SonarCloud on the pushed head | — | not run: not available in this session. The operator's feature-gate row (`approvals.md`, 2026-12-28T01:24:11Z) makes the merge depend on CI and SonarCloud being green, and the orchestrator reads them on the pushed head |

Environment: sha1 repository; the scripts ran with the session's node and git.

## Earlier findings

There is no earlier landing round. Phase 1 round 1 had one blocking finding, R1-01 (the TDD evidence is `fail`
because of the worktree environment). The operator accepted that round in writing (`operator-accepted.md`). It is
still reproducible at HEAD, and the TDD paragraph and L1-01 cover it. ARCH-001 in that round was a note. R1-02 is
carried as L1-03. R1-03 (the spec does not name mode 100644) and R1-04 (one E3 case asserts only `ok: false`) are
still notes, and the implementation fails safe on both.
