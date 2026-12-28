---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: b3515a1e3206ed09e64fe3e76d57b61f98547bdb
head: 235661fabde7ac75fbf1c3244cd8c13301fedb99
tdd_check: fail
lenses: [security, ci-perf]
architecture_receipt: architecture-1.json
architecture_digest: sha256:329c64b7186af4fb25df6fd0a000af37d1470e49dc27a76d74ee512f1c0236dd
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | specs/026-gate-row-review-freshness/reviews/phase-1/tdd-check.json | `tdd-check.sh 1`, re-run by this review at the candidate 235661f, reports `status: fail`, `head_exit: 1`, problem "tests fail at HEAD (exit 1)". check-head.log:454, :766 and :1035 hold the only three failures: `scripts/hygiene/cargo-pins.test.mjs` test 9, `operator-id.test.mjs` test 6 and `rust-toolchain.test.mjs` test 5. All three are end-to-end runs of `check-hygiene.mjs` in tdd-check's detached worktree, which has no `node_modules` (story-test skips the suites that import `yaml` directly, check-head.log:1-17, but not these). They fail the same way in check-final-tests-on-base.log, so they predate this phase. Run in place at 235661f they pass (41 of 41), as does `pnpm test:scripts` (802 of 802). The failure comes from the environment, not this change. Still, the red/green evidence for this candidate is `fail`, and this review cannot turn it into a pass. | Settle the TDD evidence without weakening it. Either fix the worktree environment (or story-test's skip detection) in a separately scoped change and re-run `tdd-check.sh 1` to `pass`, or have the operator accept this environment-only gap in writing at the escalation gate (`accept.sh 1`). This phase's code needs no change. |
| ARCH-001 | note | specs/026-gate-row-review-freshness/reviews/phase-1/tdd-check.json | (Andy, note, route remediate) The phase's tdd-check.json records status fail (head_exit 1). The cause is three hygiene end-to-end tests that fail in tdd-check's detached worktree, not this change, but units.sh will report the phase until the TDD evidence is settled. | (Andy) Settle the TDD evidence through the tdd-check flow (report environment-only failures as T013 says, or fix the worktree environment and re-run tdd-check.sh 1); no architecture change needed. |
| R1-02 | note | tooling/speckit/extensions/story/scripts/common.sh:149-151; tooling/speckit/bin/architecture-evidence.mjs:204-205 | The note rule counts only bytes outside 0x80-0xBF, so it accepts notes that `record-gate.sh` can never write. My probe P1 appended a note of 1200 bytes of 0x80, and both implementations answered `same`. `record-gate.sh:37` counts those as 1200 characters in both the C and UTF-8 locales and refuses them. This follows spec Terms and data-model.md `Gate row.note` word for word, but the claim in plan D3 and FR-004 that the rule is "no wider" does not hold for invalid UTF-8. The extra width is bounded: no `|`, no C0 or DEL, at most 1200 bytes, confined to the note cell. It cannot hide a code change. A C1 CSI (U+009B, probe P2) is accepted too, but `record-gate.sh` also writes that, and FR-004 as amended excludes only C0 and DEL. | None for this phase. The operator may tighten the spec Terms later if wanted. |
| R1-03 | note | spec.md (Terms, Gate-only change) | Analysis I1 is still open: the spec's definition of a gate-only change does not name mode 100644. The implementation (common.sh:128, architecture-evidence.mjs:187), data-model.md condition 1 and T11 do. The implementation is narrower than the spec text, so it fails safe. | None for this phase (a spec amendment, outside the review role). |
| R1-04 | note | tooling/speckit/test/architecture-gates.test.mjs:747-758 | The second E3 case asserts only `ok: false` and a non-zero exit, not which problem `units.sh` reports. It can still fail, but naming the "did not check the reviewed code" problem would make it stricter. | Optional. |

## Contract fidelity

- **D1 / FR-006 / FR-012.** The rule lives only in `story_same_code` plus `story_gate_rows_only` (common.sh:107-154) and in `sameArchitectureContent` plus the non-exported `gateRowsOnly` (architecture-evidence.mjs:162-208). `units.sh:82` now passes `"$rhead" "$thead"`, reference first. The verdict.sh call sites and `receiptCurrent` keep their order. The only production caller of the node function passes `gitBytes(root)` (architecture-evidence.mjs:365), and `gitBytes` uses the same fixed `GIT` location as `gitIn`.
- **D2 steps 1-8.** Both sides take the same steps in the same order: commit checks, the widened diff, the approvals-only diff, `ls-tree --full-tree` mode `100644 blob` at both ends, A empty or ending in LF, B longer with A as a byte prefix (`cmp -s -n` / `Buffer.compare`), the suffix ending in LF with no NUL, the object format `sha1`→40 / `sha256`→64 with anything else refused, then per-line grammar. Every error path exits non-zero (bash subshell) or returns false (node try/catch). Without `gitBytes`, node fails closed (T14).
- **D3 grammar.** I compared the two regexes token by token against plan D3 and record-gate.sh:34-37, 104-105. They match: time bounds, gate `[a-z0-9]+(-[a-z0-9]+)*` of at most 40 bytes and not `architecture`, choice `[a-z]+(-[a-z]+)*` of at most 24 bytes, operator `[A-Za-z0-9._-]{1,64}`, HEAD lower-case hex of exactly H, note `[^|CTL]+` of at most 1200 bytes with at most 200 lead bytes. Bash runs under `export LC_ALL=C` in the subshell, and node uses latin1, so both count bytes. Bash's class starts at 0x01 and NUL is refused by the `tr` check (Andy's execution ARCH-001).
- **D5.** The function body is a subshell with an `EXIT` trap and no `RETURN` trap. T15 checks that the caller continues with no leftover trap or temp files.
- **D10 / FR-011.** scope-check.sh:23-24 adds `*/approvals.md` to `operator`, which covers planner and implement, and to every other role's denied list. The new test covers every role in `ROLES`.
- **D6 / FR-010.** The comment above `story_same_code`, the node doc comment, the provenance line and docs/development-workflow.md:86-87 and :155-158 describe the rule and name the counterpart.
- **FR-008.** Both install copies are byte-identical (`cmp`), and `sync-check.mjs` exits 0.
- **Boundary probes** (my own, in a disposable worktree of 235661f, not committed, both implementations each time). P1 note of 1200 bytes of 0x80: same/same (R1-02). P2 C1 CSI in note: same/same. P3 gate row appended to another feature's approvals.md: different/different. P4 approvals.md moved under reviews/: different/different. P5 `Approvals.md` case variant: different/different. P6 approvals.md replaced by a directory: different/different. P7 note of backslashes, quotes, `$(...)`, backticks, `%s`: same/same, with no evaluation. P8 note of 200 bytes of 0xFF: same/same. P9 201 bytes of 0xFF: different/different. P10 a gate row plus a new `.gitattributes`: different/different. P11 empty A, then one gate row: same/same (as the spec allows). P12 empty A, then header plus row: different/different. Bash and node agreed on every probe, and every answer except P1's width matched the spec.
- **Security lens.** The change narrows a merge gate, and this mission's triage has operator approval for that (Q1, Q2 and four fork decisions). The guard holds: any byte outside appended, well-formed gate rows in the feature's own approvals.md is stale. The single-writer premise is enforced for delegated roles. There are no secrets, no workflow, permission or pin changes, and no new dependency. Fixtures use `example.invalid` and a fixture operator id set in the child environment only. The evidence logs hold no sandbox paths (grep for home and temp prefixes: 0 hits).
- **ci-perf lens.** No new job or workflow step. CI runs `pnpm test:scripts` (ci.yml:71), and the new suite is listed in it. The new sync-check test keeps every tracked `tooling/speckit/test/*.test.mjs` in that list, so a suite cannot drop out of CI silently. The new suite runs in 6.4 s wall (87 tests, two fixture repositories). The common path adds one single-path `git diff`. No skipped gate counts as a pass in the new code. The existing skip in tdd-check's worktree is the cause of R1-01, and this review reports it as a failure rather than a pass.
- **Tasks.** T001-T013 are ticked, and the work is present in the files each task names. No file outside the plan's list changed, apart from the phase's review evidence.

## Test quality

- The red commit f9b1885 holds test files only (4 files under `tooling/speckit/test/`). `git diff f9b1885..HEAD -- tooling/speckit/test` is empty, so no test was weakened, skipped or loosened after red.
- red-phase.log fails for the right reasons only: S1-S7 and the S5 boundaries (`bash: 1, node: false` where `0, true` was expected), E1 and both E2 cases ("code changed after review round 1"), the receipt CLI case ("stale architecture receipt"), the approvals scope test (exit 0 where 1 was expected) and the test-list check. Apart from the three environmental hygiene failures, this is exactly the set T005 predicts. All T cases, the E3 counter-cases and the stale-receipt case pass on red, as planned.
- Every test asserts observable exit codes or JSON for both implementations through `both()` (deepEqual of `{bash, node}`). There are no conditional assertions, `skip` or `only`, or assertions on mocks. T16 breaks the object-format answer in both node readers and through a `git` wrapper for bash, which resolves analysis I3.
- Coverage: US1 scenarios 1-5 (S1-S4, S7, E1, E2 with and without fold, receipt CLI), US2 scenarios 1-9 (T1-T13, T8's 44 sub-cases, the scope test), US3 (every case runs both implementations), and the edge cases (T12, T16, S4, the CR LF and trailing-space sub-cases).
- No scaffold commit (`scaffold.sha` absent).

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (re-run because the recorded head 8f1182f was not HEAD) | 235661f | fail: head_exit 1, three environmental hygiene end-to-end failures that also fail on base (R1-01). Red commit exit 1, final tests on base exit 1 |
| `node --test tooling/speckit/test/same-content.test.mjs` | 235661f | pass, 87/87, 6.4 s |
| `node --test tooling/speckit/test/architecture-gates.test.mjs tooling/speckit/test/architecture-evidence.test.mjs tooling/speckit/test/sync-check.test.mjs` | 235661f | pass, 158/158 |
| `node tooling/speckit/bin/sync-check.mjs` | 235661f | pass, exit 0 |
| `cmp` of both common.sh and units.sh install copies | 235661f | identical |
| `npm run hygiene` | 235661f | pass, 0 findings |
| `pnpm test:scripts` | 235661f | pass, 802/802, 45 s |
| `node --test` of the three failing hygiene suites in place | 235661f | pass, 41/41 |
| `tooling/speckit/bin/architecture-check.sh phase-status 1` | 235661f | exit 0, ready, 0 blocking, digest bound above |
| Boundary probes P1-P12 (disposable worktree) | 235661f | as listed under Contract fidelity |
| Full CI workflow | — | not run (not available here) |

Environment: node v22.24.0 (`.nvmrc` pins 22.22.2), sha1 repository.

## Earlier findings

None: this is the first round.
