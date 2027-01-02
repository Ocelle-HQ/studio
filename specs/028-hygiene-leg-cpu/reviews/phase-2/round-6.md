---
phase: 2
round: 6
reviewer: reviewer-renata
verdict: approved
base: ef8cd2bff9d181b7c18efed65e04dce87b36b0ca
head: be7b6bba8c6bbb60f8229e9d471f1dfa9d0fef11
tdd_check: exempt
lenses: [security, ci-perf]
architecture_receipt: architecture-5.json
architecture_digest: sha256:3d6f78e47a4c6dbc8bd280ceedc8e55447178b0a8ea3d9428fe2186ca73c86ee
---

# Phase 2 review, round 6

Lenses: `review-plan.mjs phase 2` still returns `lenses: [security]` and lists `ci-perf` under `dropped_areas`. This
round applies both `security` and `ci-perf`, as rounds 1 to 5 did. The basis is the operator's decision in
`approvals.md`: gate `sc-002`, choice `target-thirty-seconds`, committed in ef8cd2bf, which says "ci-perf lens in
phase 2 + landing". That decision overrides the dropped area.

Operator records applied:

- `approvals.md` gate `sc-007-machine`, choice `accept` (6ca361cf). It accepts the substitute machine for SC-007 and
  FR-015. It also adopts ARCH-001 option (i): commits that only add records do not move the final head. The last
  code change is 85cc09f7. `git diff --name-only a3578197 HEAD -- . ':(exclude)specs/028-hygiene-leg-cpu'` is empty.
  So the final head stays a3578197, and HEAD be7b6bba has the same code.
- `reviews/phase-2/architecture-4-decision.md` (95e8d6a7): ARCH-006 is overruled. This round accepts the change to
  the four `scripts/hygiene/equivalence*` files as an operator-approved deviation from the T029 change set. It does
  not raise that deviation again.
- The revert 2d11a5fc is the operator's recovery choice (a), relayed by orchestrator session
  session_01PdRUzLLMTUsYhrGHpfXHck. ae797b4e re-applies the reverted record as a new commit, and history was not
  rewritten. `git diff 1dc32589 ae797b4e -- specs/028-hygiene-leg-cpu/evidence/leg.json` is empty.
  `git diff 1dc32589^ 2d11a5fc -- specs/028-hygiene-leg-cpu/evidence/leg.json` is also empty, so the revert restored
  the record exactly and the re-application matches 1dc32589 byte for byte.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R6-01 | note | contract-fidelity | security | specs/028-hygiene-leg-cpu/evidence/leg.json:637 (`diff_check.ok: false`, with `ok_basis` after it); specs/028-hygiene-leg-cpu/data-model.md:31 and :97 | `diff_check.ok` is `false`. It agrees with `checks[]`, as data-model.md:28 defines `ok`. But the validation at :31 and :97 ("must be `true`", "validation `ok == true`") is not met. The record states that this rule is waived only by the operator decision (95e8d6a7), and data-model.md is not amended. No script validates `diff_check` (Andy's receipt 5, enforcement topic; I found none either). So the honest `false` weakens no gate. | None for this phase. The landing review should read `diff_check.ok` together with `deviation.decision`, not as an unexplained failure. |
| R6-02 | note | other | ci-perf | CI run 52848403185 (head 2d11a5fc); CI run 52858816940 (head be7b6bba) | R5-02 is resolved for 2d11a5fc. Its re-run, attempt 2, concluded `success` with 24 of 24 jobs `success`, `Gate: all` among them. Its hygiene leg is 210660 ms (job 163610751080). The run for the current HEAD be7b6bba was still `in_progress` when I checked, so this round does not count it. HEAD changes only records, so under the sc-007-machine ruling the final head stays a3578197, and that head is green in both attempts. | None for this phase. Landing still needs `Gate: all` to be green on the landing head. |

Architecture receipt 5 (`architecture-5.json`, receipt head 3606ed30): I ran `architecture-check.sh phase-status 2`,
which judges HEAD be7b6bba. It printed `ready: true`, `blocking: 0`, `operator_required: 0`, `overruled: []`,
`remediate: []` and the digest bound above, and exited 0. The receipt has no findings, so there is no `ARCH` row to
copy.

## Contract fidelity

- **What changed since round 5** (`git diff --stat 2d11a5fc HEAD`):
  - `evidence/leg.json`, re-applied in ae797b4e;
  - `round-5.md`, `round-5-fixes.md` and `tdd-check.json`;
  - `architecture-5.json`.

  Nothing outside `specs/028-hygiene-leg-cpu/` changed. No code, test, configuration or `tasks.md` line changed.
- **R5-01 / T029 `diff_check`.** I checked the record against the tree:
  - `base` is ef8cd2bf and `head` is a35781972be33620c36026d21c9b9aea5d96c74a.
  - Check 1 is `fail`. `git diff --name-only ef8cd2bf a3578197` lists 13 paths outside the feature records. The
    notes list exactly those 13. They name `scripts/hygiene/equivalence.mjs` and `equivalence-fixtures.mjs` as
    outside the allowed set.
  - Check 2 (`package.json`) is `pass`. It agrees with round 5.
  - Check 3 is `pass`. `git diff --name-only ef8cd2bf a3578197 -- gates .github scripts/hygiene/rules.mjs
    scripts/check-hygiene.mjs pnpm-lock.yaml` is empty.
  - Check 4 is `fail`. Its command lists exactly the four `scripts/hygiene/equivalence*` files that the notes name.
  - Check 5 (inventory) is `pass`. My own compare at HEAD is identical, 1617 tests.
  - Check 7 is `pass`. No added line in `git diff ef8cd2bf a3578197 -- '*.test.mjs' tooling/speckit/test/lib`
    matches `.skip`, `.only`, `.todo` or a skip, only or todo option.
  - `ok` is `false`, consistent with `checks[]` (R6-01).
  - `deviation` names the four files, commits e08269f1 and 85cc09f7, and the decision record by path, commit,
    finding and choice. Its note matches `architecture-4-decision.md` word for word.
  - The 358a8e97 record is kept in `diff_check_history`, with `superseded_by` a3578197 and a history-only note.
  - No check was edited so that it passes.

  This is the change that R5-01 required.
- **T030 / SC-003.** `ci[]`, `sc003` and `local[]` have not changed since round 5, where I recomputed them. Today I
  re-read the CI job logs, and they still say 273494 ms (job 163550589503, attempt 1) and 171797 ms (job
  163555672950, attempt 2).
- **Tasks.** T023 to T030 under `## Phase 2:` are all ticked. Their work was verified in earlier rounds, and no
  task's work has changed since then.
- **Security lens.**
  - Since ef8cd2bf, nothing changed under `gates/` or `.github/`, and `rules.mjs`, `check-hygiene.mjs` and
    `pnpm-lock.yaml` are unchanged (check 3 above).
  - No secret, pin, workflow permission, trigger, Sonar configuration, eslint rule, hygiene exception or
    supply-chain exception changed in the phase.
  - The re-applied record and round-5-fixes.md contain no home, user or temporary path (grep, and
    `npm run hygiene` with 0 findings).
  - What may merge: SonarCloud Code Analysis reports "Quality Gate passed" at a3578197 and at 2d11a5fc, and the
    `SonarCloud` check run reports "No new alerts".
- **ci-perf lens.**
  - At the final head a3578197, run 52833982313 concluded `success` in both attempts, with 24 of 24 jobs `success`
    each time. `Gate: all` succeeded in both: job 163555231992 in attempt 1 and job 163557681555 in attempt 2.
  - No skipped or not-started gate is counted as success. The failed first attempt at 2d11a5fc, where the billing
    lock stopped the jobs from starting, is not counted. Only attempt 2 is.
  - Hygiene legs:

    | Run | Head | Leg (ms) |
    |---|---|---|
    | 52833982313, attempt 1 | a3578197 | 273494 |
    | 52833982313, attempt 2 | a3578197 | 171797 |
    | 52848403185, attempt 2 | 2d11a5fc | 210660 |

    All three are within the 300 s goal. 2d11a5fc has the same code as a3578197, so the third leg is extra evidence,
    not a replacement for `ci[]`.
  - Locally, `pnpm test:scripts` took 93 s of wall time here.

## Test quality

The TDD exemption, kind `no-behaviour`, is still justified:

- No test file has been added, removed, renamed or edited since round 5.
- `git diff --name-only 2d11a5fc HEAD -- '*.test.mjs' tooling scripts` is empty.
- The inventory compare is identical, 1617 tests.

The committed `tdd-check.json` had head 9eedb6df, not HEAD. So I re-ran `tdd-check.sh 2` at be7b6bba. It returned
`status: exempt` and `problems: []`. The regenerated record changes only `head`, and it is committed with this round.
There is no scaffold commit, and no `fix-5` red entry is needed, because R5-01 was a records-only fix.

## Checks run

All local checks ran at candidate be7b6bba8c6bbb60f8229e9d471f1dfa9d0fef11. Its code equals the final head a3578197.
The only difference in the working tree was the regenerated `reviews/phase-2/tdd-check.json`.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 2` | exempt, no problems, exit 0 |
| `tooling/speckit/bin/architecture-check.sh phase-status 2` | exit 0, `ready: true`, 0 blocking, digest as bound |
| `pnpm lint` | pass, exit 0 |
| `node tooling/speckit/bin/sync-check.mjs` | in sync, exit 0 |
| `npm run hygiene` | 0 findings, exit 0 |
| `pnpm test:terminology` | 0 fail, exit 0 |
| `node scripts/gate-proof.mjs coverage` | coverage ok, exit 0 |
| `node scripts/test-inventory.mjs compare --expected specs/028-hygiene-leg-cpu/evidence/test-inventory-phase-1.txt` | identical, 1617 tests, exit 0 |
| `pnpm test:scripts` | 1617 tests, 1617 pass, 0 fail, 0 skipped, exit 0, wall time 93 s |
| `git diff` checks 1, 3, 4 and 7 of `diff_check` (ef8cd2bf..a3578197) | as the record says (see Contract fidelity) |
| `gh run view 52833982313 --attempt 1` / `--attempt 2` (read-only) | head a3578197, both `success`, 24 of 24 jobs `success`, `Gate: all` `success` |
| `gh run view 52833982313 --attempt 1 --log --job 163550589503`, the job logs API for that job, and `--log --job 163555672950` (read-only) | 273494 ms and 171797 ms |
| `gh run view 52848403185` (read-only) | head 2d11a5fc, attempt 2, `success`, 24 of 24 jobs `success`; `Gate: hygiene`, `Gate: proof (hygiene)` and `Gate: all` `success`; leg 210660 ms (job 163610751080 log) |
| `gh api .../commits/{a3578197,2d11a5fc}/check-runs` (read-only GET) | `SonarCloud Code Analysis` "Quality Gate passed"; `SonarCloud` "No new alerts"; at 2d11a5fc `Gate: all` `success` |
| `gh run list --commit be7b6bba...` (read-only) | run 52858816940 `in_progress`, not counted (R6-02) |

Not run:

- `gh api .../pulls/193`, to read the PR head. The permission check refused it here. HEAD equals its upstream
  branch, which I checked with `git log @{u}..HEAD`, empty.
- The equivalence compares (`equivalence.mjs compare --baseline 31f51699`, with and without `--control
  private-host`). The code is unchanged since round 5, which ran both at the same code. No new result is claimed.
- The local hygiene leg (`gate-proof.mjs leg`) and the per-file `node --test` timings (SC-002). The code and the test
  files are unchanged since round 5. CI ran the hygiene proof three times at this code (see above).
- SonarCloud `api/issues/search`. Round 5 found 0 open bugs and 0 open vulnerabilities, and no code has changed
  since.

## Earlier findings

| Round 5 ID | Status | Evidence |
|---|---|---|
| R5-01 (blocking) | resolved | ae797b4e re-records `diff_check` from ef8cd2bf to a3578197. Checks 1 and 4 are `fail` and name the deviation's files, `ok` is false and agrees with `checks[]`, and the record names the decision 95e8d6a7. The 358a8e97 record is kept as history. I verified each check against git (Contract fidelity). The fix touches only records, so no red test is needed. |
| R5-02 (note) | resolved for 2d11a5fc | Re-run 52848403185, attempt 2, `success`, `Gate: all` `success`. Landing still needs a green `Gate: all` on the landing head (R6-02). |
| ARCH-005 (note, receipt 3) | still open, not blocking | `tasks.md:217` (T029) still does not list `pnpm lint`. It ran green here. |
