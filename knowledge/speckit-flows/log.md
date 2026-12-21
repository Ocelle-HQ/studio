# Spec Kit flow diary

Newest date first. One fact per entry, with its evidence (feature, phase, round, commit or run link) and a
`Candidate:` when there is a fix to make. Written by the retrospective of `/ocelle-land`; run metrics come from
`summary.sh`, never by hand.

## 2026-12-21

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
