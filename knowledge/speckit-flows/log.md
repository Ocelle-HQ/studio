# Spec Kit flow diary

Newest date first. One fact per entry, with its evidence (feature, phase, round, commit or run link) and a
`Candidate:` when there is a fix to make. Written by the retrospective of `/ocelle-land`; run metrics come from
`summary.sh`, never by hand.

## 2026-12-23

- `red.sh` refuses to record a red commit that also touches a test entry point: adding a new test file needs its
  `void import(...)` line in the directory's `index.js` (or `entry-points.test.mjs` fails), and `index.js` is outside
  `test_pathspec`, so the commit counts as not tests-only. The red evidence was taken from the reviewer's
  reproduction and accepted by the operator. Evidence: 003-security-age-exceptions phase 2, red commit 044706d
  (`red.sh 2 fix-5`: red true, recorded false), review round 6 R6-02 (9bc3c68), acceptance f977a5c. Candidate: let
  `red.sh` treat an `index.js` whose change is only `void import('./*.test.mjs')` lines as test wiring.
- The `tdd-check.sh` scaffold lane becomes unusable red evidence (exit 2) when a later green commit adds an export
  that the final tests import: here `lockfileClosure`, added in green 361e742, is missing from scaffold e41c9fc.
  Evidence: 003-security-age-exceptions phase 2 `check-final-tests-on-scaffold.log` (00bde13), review round 6
  R6-03, acceptance f977a5c. Candidate: have the scaffold step stub every export the final tests import, or let
  `tdd-check.sh` fall back to the red commits when the scaffold cannot load them.
- The #63 worktree gap also hid this op's own tests: in the `red.sh` and `tdd-check.sh` worktrees, test files that
  import `yaml` are skipped, so two fix rounds' red runs were red only through unrelated `yaml` failures and the
  right-reason red had to be run by hand in the installed checkout. Evidence: 003-security-age-exceptions phase 2
  `red-fix-4.log` and `red-fix-4-checkout.log` (a754fc4), `red-fix-5-checkout.log` (3f0d999), review round 5
  R5-N1. Candidate: #63 / mission 014.
- A pull request with a merge conflict gets no `pull_request` CI run, and a review round read only SonarCloud's
  checks as current: two pushed candidates had no Gate jobs at all until `main` was merged again. Evidence: PR #92,
  review round 7 R7-01 (07bce60); conflict in `package.json` from #129, resolved by merge 4f17c09; run 51080259725
  green. Candidate: before each review round, check that the candidate merges cleanly with `main` and has a CI run
  for its head SHA.

## 2026-12-22

- The #63 worktree gap recurred: in the `tdd-check.sh` worktree the spawn-based hygiene tests (cargo-pins #9,
  operator-id #6, rust-toolchain #5) fail with empty output because `check-hygiene.mjs` cannot load `yaml`. It cost a
  fix round and a second review round that could not clear it before the operator accepted the phase. Evidence:
  op-015-test-entry-point-guard phase 1, review rounds 4b95032 and 8b3e6a3, fix 0d6d5be, acceptance ca874d6;
  cargo-pins #9 also fails at base c62825c. Candidate: #63; until then, take a failure that reproduces at the
  phase base straight to the phase gate instead of a fix round.
- `op-new.sh` still numbers a new op from `ops/` alone, so op 015 (triage 015) was created by hand and
  `.specify/feature.json` pointed at it manually. Evidence: op-015-test-entry-point-guard setup e54c3ac. Candidate:
  #61.
- The op-setup procedure copies the triage record's `decided_by` into `op.md`'s `accountable`, which writes the
  operator id into a record a lane must keep free of it. op 015 wrote a pointer to the triage record instead.
  Evidence: `ops/015-test-entry-point-guard/op.md` at e54c3ac. Candidate: have the procedure write a pointer to the
  triage record's `decided_by` instead of its value.
- `redact-sandbox-paths.sh --verify A..B` proves that each commit only redacts, so it exits 1 on regenerated
  tdd-check logs and new review files that hold no sandbox path. Evidence: op-015-test-entry-point-guard,
  `--verify 36ff4da..HEAD` in review round 2 (8b3e6a3); `pnpm hygiene` 0 findings on 425e862. Candidate: a scan-only
  mode that reports paths without requiring a redaction-only diff.
- The operator moved a triage at its gate from a governance-security mission to bounded-op, so the triage step ran
  twice. Evidence: triage/015-test-entry-point-guard.md, d6e3107 (mission), ee1f854 (op), approved at 926780b.

- A constitution edit cannot run through the story flow: `scope-check.sh` denies `.specify/memory/constitution.md`
  to the implementer, and `studio-story` goes from implement straight to `tdd-check`, so the phase was run by hand
  with an orchestrator commit between them. Evidence: 021-constitution-ii-spec-kit-reader,
  `reviews/plan/round-1/refute.md` (PLAN-CORRECTNESS-1-002, operator option b), constitution commit 3883a52.
  Candidate: an optional orchestrator-commit step in `studio-story` between implement and `tdd-check`.
- `tdd-check.sh` still fails at HEAD on the three hygiene tests that spawn `check-hygiene.mjs` (cargo-pins,
  operator-id, rust-toolchain) because its worktree has no `yaml`; the phase was accepted by the operator.
  Evidence: 021-constitution-ii-spec-kit-reader `reviews/phase-1/check-head.log` and `tdd-check.json` (763793c),
  review round 1 R1-01 (3708278), acceptance 8809b48. Candidate: #63 / mission 014.
- `record-gate.sh` refuses a gate name with a space, so the phase gate suggested as "phase 1" was recorded as
  `phase-1`. Evidence: 021-constitution-ii-spec-kit-reader `approvals.md`, 1d491bb. Candidate: `/ocelle-run` names
  phase gates `phase-N`, or the script accepts spaces.
- The plan squad caught two weakenings before any code: the first scoping sentence put dev and test servers outside
  the 127.0.0.1 and Host/Origin rules, and documented `specify workflow run/resume --json` verbs execute project
  steps. Evidence: 021-constitution-ii-spec-kit-reader `reviews/plan/round-1/lens-rust-host.json`,
  `lens-security.json`, `refute.md` (PLAN-RUST-HOST-1-001, PLAN-SECURITY-1-001).
- A guard that pins kept sentences but not the whole principle passes an inserted sentence that weakens the rule.
  Evidence: 021-constitution-ii-spec-kit-reader `reviews/landing/round-1.md` (L1-01, c3bfe04). Candidate: the
  follow-up issue the operator asked for (pin principle II's full normalized text).

## 2026-12-21

- A gate record makes the approved phase review stale: `story_same_code` (`.specify/extensions/story/scripts/common.sh:105`)
  excludes `reviews/` and the knowledge `runs/` but not `approvals.md`, so the feature-gate row counts as a code
  change and `units.sh --require-all` fails at landing. Evidence: op-013-issue-25-upstream-research, round 2 fresh at
  5ff95f2, stale after the feature gate 97183c4; review round 3 (eccaf14) was run only to refresh it. Candidate:
  exclude the feature's `approvals.md` from the freshness diff.
- `op-new.sh` numbers a new op from `ops/` alone, so an op whose triage number is fixed (013) got 001 unless an empty
  `ops/012-*` directory was seeded for the run. Evidence: op-013-issue-25-upstream-research scaffold 445887a.
  Candidate: #61 (number the op from its triage record).
- An operator acceptance relayed by the orchestrator closes a blocking finding without any record the summary can
  see: the run summary says "Accepted by operator: 0" although R1-02 was closed by acceptance. Evidence:
  op-013-issue-25-upstream-research `reviews/phase-1/round-2.md` (R2-01), `round-3.md` (R3-02), run summary 5ff95f2.
  Candidate: a scripted record for an operator acceptance of a single finding.

- `tdd-check.sh` and `red.sh` run the tests in fresh worktrees without npm dependencies (`setup_command` runs only
  `cargo fetch`), so suites that import `yaml` are SKIPPED, and tests that spawn `check-hygiene.mjs` fail with empty
  output because `story-test.sh` treats "Cannot find package" as skipped only in the suite's own output, not a child
  process's. No phase that ships such tests can reach `pass`. Evidence: 011-hygiene-operator-id-exception phase 1,
  `reviews/phase-1/tdd-check.json` at 2f8edf3, review round 1 (R1-01, R1-02), operator acceptance 335f02b; the same
  cargo-pins and rust-toolchain failures at base b1fb604. Candidate: #63 / mission 014 (worktree install, child-output
  skip detection).
- A squad fix or an operator amendment that edits `spec.md` after the last allowed spec check makes that check stale,
  and the flow has no scripted way back: there is no spec acceptance, and `spec-status.sh` accepts a check beyond the
  cap without recording the exception. Evidence: 011-hygiene-operator-id-exception, `reviews/spec/check-3.md` stale
  after squad round 1 fixes (def3169) and amendment 1 (dfcf3a8); check 4 ran over the cap by operator exception,
  recorded only in the spec gate Note (8e4db85). Candidate: a spec re-check rule for post-cap spec edits, with the
  exception recorded by script.
- Lane sessions cannot open pull requests (GitHub writes are denied by the session rule from #64), but `/ocelle-land`
  step 3 and 4 assume the landing session opens and edits the PR. Evidence: 011-hygiene-operator-id-exception landing;
  the orchestrator opened draft PR #93 at 781d2da. Candidate: `/ocelle-land` states that the orchestrator opens and
  edits the PR from the lane's title, body and head.
