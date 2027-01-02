---
scope: landing
round: 1
reviewer: reviewer-renata
verdict: approved
base: 999b549969f2bc2a4f95586a709af2c874ffb5a5
head: 828bbb96092c0eeaa6bfe9a062446d9a1a420287
tdd_check: pass
lenses: [security, ci-perf, docs-hygiene]
---

# Landing review, round 1

The change under review is the integrated diff `origin/main...HEAD`. `origin/main` is 999b5499 and HEAD is 828bbb96.
999b5499 is also the merge base, because c11b64a2 merged it into the branch. The class is `governance-security`, and
the lenses come from `review-plan.mjs current`: security, ci-perf and docs-hygiene. No stack lens applies, because the
diff touches no path under `packages/`, `apps/`, `crates/`, `contracts/`, `vendor/`, `gates/` or `.github/`.

The substantive change is the story runner: `story-test.sh`, `story-suites.mjs`, the new `story-browser.mjs` and
`story-bound.mjs`, `missing-deps.mjs`, `story-missing-hook.mjs` and the story extension's `common.sh` and
`tdd-check.sh`, plus their synced `.specify/` copies. It also adds tests and fixtures under `tooling/speckit/test`,
two `package.json` script lists, the spec 014 amendments, `docs/ci.md` and `docs/development-workflow.md`. The rest is
the triage record, the run summary and the mission's spec, plan, tasks and review evidence.

`tdd_check: pass` is the recorded status of all four phases' `reviews/phase-N/tdd-check.json`. I read those files and
did not run the check again. Their heads are 2a97e565, 9a10fc62, 618759d9 and 9a15c1d7, all before the restore and the
final merge. The landing skill re-proves them after the fold (step 7).

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| L1-01 | note | docs-hygiene | docs-hygiene | `knowledge/speckit-flows/runs/032-mission-ui-story-suite.md` | The run summary dates from d66ba4d6, before the landing. It gives 8 review rounds and 2 rounds each for phases 1, 2 and 4, with no operator acceptance. There are now 5, 4 and 3 rounds for phases 1, 2 and 4, a second red commit entry for phase 1 (`fix-3`), and operator acceptances of phases 1 and 2 (`reviews/phase-1/operator-accepted.md`, `reviews/phase-2/operator-accepted.md`). | Regenerate it with `summary.sh --commit` in landing § 3, as the skill already requires. |
| L1-02 | note | docs-hygiene | security | `reviews/plan/round-1/lens-architecture.json:33,107`, `reviews/plan/round-1/lens-security.json:32,36` | Plan-gate lens evidence quotes the container's default browser cache directory as an absolute path, 4 times in 2 files. Read literally, FR-004 says the cache location "MUST NOT be written as an absolute path into any committed file, log or result". These lines are reviewer probes, not runner output. It is not a home, user or temporary path, so constitution VII and the hygiene gate (0 findings) are not broken; spec 014 SPEC-3-02 treated the same path the same way. No tooling file, doc, runner log or result file in the diff names it (`git grep`). | None before the merge. If the operator reads FR-004 as covering review evidence, redact the 4 lines in a landing commit. The redactor does not match this path, so it would have to be done by hand. |
| L1-03 | note | checks | ci-perf | HEAD 828bbb96 | No CI has run on this candidate. Run 53213953436 (24/24, green) and the SonarCloud gate (OK) tested 9a10fc62. That commit does not hold the restored early merge (84e14baa), the final merge (c11b64a2) or the unused-import fix (828bbb96). The four checks below ran locally on HEAD and passed. | Before the handoff (landing § 4.3), match a green CI run and the SonarCloud gate to the pushed head. |
| L1-04 | note | process | ci-perf | `units.sh --require-all`; `architecture-check.sh phase-status 1..4` | At HEAD, `units.sh --require-all` gives "phase 4: code changed after review round 3", and every phase's architecture receipt reads stale. The cause is the merge: at c11b64a2 it already fails, while at e1dfae33 (pre-merge, checked in a disposable worktree) it gives `{"ok":true}`. The skill says `--require-all` judges the branch before `main` is merged, and the landing receipt (§ 4.2) covers the merged candidate. | None from this review. Produce the landing receipt with `landing-input` as planned. |
| L1-05 | note | process | ci-perf | `origin/main` | After the brief, `origin/main` moved from 999b5499 to bcfcbd2b (#249). That commit changes only `ops/019-sonar-generated-exclusions/approvals.md` and `reviews/landing.json`, so it does not overlap this diff. `landing-input` requires the candidate to contain the current `origin/main`. | Merge `origin/main` again before `landing-input`. No re-review is needed for that merge while it touches only those two files. |

There are no blocking findings, and nothing here needs an operator decision before the merge.

## Contract fidelity

- **Merge history.** 17658ebf merged an earlier `origin/main` (484ed629) during the landing. beacefdd reverted it, the
  phase fixes followed, and 84e14baa reverted the revert.
  - 84e14baa is the exact inverse of beacefdd: the diff of `beacefdd^..beacefdd` equals the reverse of `84e14baa`'s
    diff.
  - No file that beacefdd touched was changed by the fix commits between them (the path sets do not intersect), so the
    restore reapplied the early merge's resolution unchanged.
  - c11b64a2's tree (09329775) equals `git merge-tree --write-tree 84e14baa 999b5499`, so the final merge has no
    manual change.
  - This also resolves Andy's ARCH-002 note from phase-1 receipt 3 ("revert beacefdd, then merge").
- **Tree outside the feature equals `origin/main`.** Every path that differs between 999b5499 and HEAD was touched by at
  least one of the branch's own non-merge, non-revert commits. No path differs through the merges alone. Four paths were
  changed by both `main` (since the fork point d4d06504) and the branch:
  - `docs/ci.md`: main's change (the `manifest` row) is kept. The branch changes only the `test:story-flow` paragraph.
  - `package.json`: no token of main's script lists is missing. The branch adds `story-browser.test.mjs` and
    `story-bound.test.mjs` to `test:scripts` and `story-browser-real.test.mjs` to `test:story-flow`.
  - `story-test-lists.test.mjs`: every line the branch added is present at HEAD.
  - `tdd-check-counted-exit.test.mjs`: main (op 028) split `tdd-check.test.mjs`. All 21 tests the branch had added to
    the old file (by name, e1dfae33 against the phase-1 base) exist in HEAD's `tdd-check*.test.mjs`. Every added line
    is present except one import, which is placed differently. 828bbb96 then removes only the imports `resolve`,
    `json`, `red` and `status`, which became unused.
- **Boundaries.** FR-016 holds: nothing under `.github/`, `gates/`, `packages/` or `apps/` changes, and
  `gates/dormant.json` and `ci.yml` are untouched. FR-007 holds: the only `@spec-kitty` strings added are prose and the
  standing no-stand-in tests. FR-015 holds: `sync-check` is in sync.
- **Fail-closed behaviour (my own reading of the runner at HEAD, beside the phase rounds).**
  - Browser start (`story-browser.mjs`): fails as `no-browser` for a cache that is not set, is empty, or has no complete
    build pair. It fails as `launch-failed` for a broken provider chain, a `browsers.json` with no revision, a per-run
    directory that cannot be made, or any launch-check failure. The launch check kills its process group on timeout. A
    bad `--timeout-ms` is `NaN`, which fires at once, so it also fails. Only a successful launch check gives
    `started: true`.
  - Bound (`story-bound.mjs`): `--seconds` must be a positive whole number, and the runner caps it at 1..3600 before any
    suite runs, so `setTimeout` cannot overflow. Both a timeout and an interrupt end the tree and give exit 2. The
    runner reads the status file, not the exit code.
  - FR-017 (`deepWhy`/`moduleRed`): refuses a non-member, a package-root import, a subpath with `..`, `.`, an empty
    segment or a path form, and members that are `null` (HEAD manifests unreadable). It also refuses a member absent at
    base, a target outside the member directory (a string prefix test on `<dir>/`), a child process, a source-file
    importer, and a missing or non-red scaffold. `isRel` rejects `..` everywhere.
  - Outside `tdd-check`'s counted exit, `missing-deps.mjs`'s workspace-deep exemption only lets the test load. Its
    `ERR_MODULE_NOT_FOUND` still maps to 2 in red and HEAD runs, because only `tdd-check`'s base judge counts it.

## Security lens

- The browser binary comes from the caller's cache variable. That trust is stated in the plan and spec, and no
  download or install step exists.
- The launch-check child gets a cleaned environment: no `PLAYWRIGHT_*`, `PW_*`, `NODE_OPTIONS`, `NODE_PATH` or
  `DEBUG`.
- `ps` is taken from fixed locations only (OP-02). The known residual, round-5 R5-02 of phase 1 (`survivors` reads 0
  when no `ps` exists), stays a note.
- Everything the runner prints or records from the browser start goes through its redactor. The cache path appears in
  no committed tooling, doc or log, apart from L1-02.
- No secret, workflow, permission, dependency or lockfile is added.

## ci-perf lens

- `test:scripts` gains two fast files (the stubbed start and bound tests). The real-browser tests are in
  `test:story-flow`, which no CI job runs (`docs/ci.md`).
- The browser projects are selected only by their own package's tests while `BROWSER_SELECTS_SOURCE` is `false`
  (`story-suites.mjs:44`). A shared input never selects them.
- Each browser tool run is bounded (default 300 s).
- The measured cost lives in each phase's `measurements.md`. The phase rounds reviewed those files, and I did not
  re-measure.

## docs-hygiene lens

- Hygiene reports 0 findings.
- The spec 014 amendments mark FR-002, FR-005, FR-008, open question 1 and the appendix as superseded in part, with
  pointers to 032. `docs/ci.md` describes `test:story-flow` accurately.
- The evidence logs are large: the feature directory is 21 MB, the largest in `specs/`, just above 014 at 17 MB. That
  size comes from the evidence the red/green check writes, not from stray files.
- See L1-01 and L1-02.

## Test quality

- No added or changed test under `tooling/speckit/test` uses `skip`, `only` or `todo`.
- Landing-era test changes (dc904f17..e1dfae33) only add tests:
  - an assertion block on the node suite's result entry (`story-test-exit.test.mjs`, phase 2 OP-01);
  - the OP-02 `ps` test (`story-bound.test.mjs`);
  - two fixture-helper fixes that make defaults explicit (`stubs.mjs`).
  No assertion was removed or loosened. The merge moved 032's tdd-check tests intact (see Contract fidelity), and
  828bbb96 removes imports only.
- The FR-017 unit tests cover each error source once accepted and 12 refused cases. Together the refused cases use
  every source, including the `null`-members fail-closed case.
- The story-flow suite ran the 13 tests of `story-browser-real.test.mjs` against the cache in this container: real
  headless Chromium, with their `red.sh` and `tdd-check` flows. They passed rather than skipped.
- The red logs and per-phase red/green evidence were reviewed in the phase rounds, and all four phases'
  `tdd-check.json` give `pass`.

## Checks run

Every check below ran on 828bbb96092c0eeaa6bfe9a062446d9a1a420287, in a clean tree that was still clean afterwards.

| Command | Result |
|---|---|
| `npm run hygiene` (sync-check and `check-hygiene.mjs`) | exit 0; "in sync"; 0 findings |
| `npm run lint` (ESLint, `--max-warnings 0`) | exit 0 |
| `npm run test:scripts` | exit 0; 1902 tests, 1902 pass, 0 fail, 0 skipped |
| `npm run test:story-flow` (with the container's browser cache variable set) | exit 0; 83 tests, 83 pass, 0 fail, 0 skipped |
| `git merge-tree --write-tree c11b64a2^1 c11b64a2^2` | equals c11b64a2's tree |
| `.specify/extensions/story/scripts/verdict.sh 1..4` | each `"ok":true`, with phases 1 and 2 accepted by the operator on approved rounds |
| `units.sh --require-all` | fails at HEAD and at c11b64a2 on phase 4 (L1-04); `{"ok":true}` at e1dfae33 |
| `tdd-check.sh` | not run: the recorded `tdd-check.json` of each phase was read. The landing fold re-runs it (skill step 7). |
| CI and SonarCloud | not run by me. The orchestrator relayed run 53213953436 and the SonarCloud gate at 9a10fc62, not at this candidate (L1-03). |

## Earlier findings

This is the first landing round. Andy's ARCH-002 note (phase 1, receipt 3) asked the landing to revert beacefdd before
merging `origin/main`. 84e14baa and c11b64a2 did that, as verified above.
