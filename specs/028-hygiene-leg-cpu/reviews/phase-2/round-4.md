---
phase: 2
round: 4
reviewer: reviewer-renata
verdict: changes_requested
base: ef8cd2bff9d181b7c18efed65e04dce87b36b0ca
head: bb0394d292f28015a11b62e53d3c7397a31ba45f
tdd_check: exempt
lenses: [security, ci-perf]
architecture_receipt: architecture-3.json
architecture_digest: sha256:c0d53c2f612de236acb9c808176d1b4b68f7f2e1614ff1c4c214151f13ae5f27
---

# Phase 2 review, round 4

Lenses: `review-plan.mjs phase 2` still returns `lenses: [security]` and lists `ci-perf` under `dropped_areas`. The
operator's decision in `approvals.md` (gate `sc-002`, choice `target-thirty-seconds`, committed in ef8cd2bf) says
"ci-perf lens in phase 2 + landing". That decision overrides the dropped area, so this round applies both `security`
and `ci-perf`, as rounds 1 to 3 did.

Operator ruling applied: `approvals.md` gate `sc-007-machine`, choice `accept` (committed in 6ca361cf). It accepts the
substitute machine for SC-007 and FR-015, and it adopts ARCH-001 option (i): commits that only add records do not move
the final head. Under it, the final head is 2619ef86: f800fc28, 9d546f4e and bb0394d2 touch only
`specs/028-hygiene-leg-cpu/`. The ruling does not cover a code change. Any code fix for R4-01 moves the final head
again.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| ARCH-004 | blocking | other | architecture | specs/028-hygiene-leg-cpu/evidence/leg.json `ci[]`, `sc003` | (Andy, receipt 3) T030's `ci[]` and `sc003` still describe the superseded final head 50c7be7c after the code fix moved the final head to 2619ef86. | (Andy) In one records-only commit to `evidence/leg.json`, add `ci[]` entries for run 52822193990 attempts 1 (job 163510481133) and 2 (job 163515526313) at 2619ef86, with the fields `data-model.md` requires. Keep the 50c7be7c entries as marked history, or as the data model allows. Recompute `sc003` from them and the 813.626 local final-head CPU: floor = max(longest clean run 258.554, 813.626 / 4 = 203.407) = 258.554. Both runs are within 300 s. |
| R4-01 | blocking | security | security | tooling/speckit/test/lib/architecture-gates-fixtures.mjs:23, :68, :109; tooling/speckit/test/lib/tdd-check-fixtures.mjs:15, :74, :75; scripts/hygiene/equivalence-fixtures.mjs:306; scripts/hygiene/equivalence.mjs:30, :32, :94 | The SonarCloud quality gate fails on PR #193 for the candidate's code. Landing requires it to pass. I checked this myself with read-only calls. The `SonarCloud Code Analysis` check run on 2619ef86 concludes `failure` ("Quality Gate failed"), and so does the one on the PR head bb0394d2. SonarCloud `api/qualitygates/project_status` for `pullRequest=193` returns `ERROR` with `new_reliability_rating` 4 and `new_security_rating` 4, against a limit of 1. Maintainability, duplication and hotspots are OK. `api/issues/search` lists the gating issues the orchestrator relayed. **Introduced by phase 2** (the new helper modules of the move): S3403 at architecture-gates-fixtures.mjs:68, and S4036 at architecture-gates-fixtures.mjs:23 and :109 and at tdd-check-fixtures.mjs:15, :74 and :75. **Introduced by phase 1** and part of the same PR: S2871 at equivalence-fixtures.mjs:306, S4790 at equivalence.mjs:94, and S4036 at equivalence.mjs:30 and :32. On the merits, none is a real defect. (a) S3403 is a false positive. A default parameter replaces only `undefined`, and architecture-gates.test.mjs:43 passes `reviewer: null` explicitly, so `reviewer !== null` can be false. (b) S4790: the SHA-1 builds the git blob object id (`gitBlob`) and is not a security use. (c) S2871: plain `.sort()` on path strings is deterministic code-unit order. (d) S4036: these are test and tooling spawns of `git` and `bash` from PATH. The repository's existing practice is a justified `// NOSONAR S4036` marker (for example equivalence.mjs:88 and :89). Even so, a failing check is a blocking finding. This is the same situation as R3-01: the check is red at the candidate, and clearing it changes code. | A fix round that brings the PR #193 SonarCloud quality gate to `OK` without changing behaviour. For each issue, either change the code so the analyser accepts it or add a marker that gives the reason, following the repository's `// NOSONAR <rule>: <reason>` practice. For S2871, use an explicit code-unit comparator that keeps today's order. Do not use `localeCompare`, which would change the order and make it depend on the locale. For S3403, write the check so that it still treats an explicit `null` as "no reviewer". Each issue may instead be marked in SonarCloud, but that changes SonarCloud state and is the operator's call. Do not weaken the quality gate. Show `pnpm lint`, `npm run hygiene`, `pnpm test:scripts` and the inventory compare green at the fix commit. A code change moves the final head, so T030 (two `Gate: proof (hygiene)` runs, the `local[]` final-head CPU, `ci[]`, `sc003`) must then be recorded at the new final head. That also absorbs ARCH-004. |
| ARCH-005 | note | other | architecture | specs/028-hygiene-leg-cpu/tasks.md:217 | (Andy, receipt 3) `pnpm lint` is still missing from the phase gate list (T029), so a red eslint gate could again reach CI unnoticed. | (Andy) The planner or orchestrator adds `pnpm lint` to the phase checks in its own step. This is not blocking: `pnpm lint` and CI `Gate: eslint` are green at 2619ef86. |
| R4-02 | note | test-quality | security | tooling/speckit/test/architecture-gates.test.mjs:29 to :393 (13 tests); scripts/hygiene/equivalence-fixtures.mjs:290, :468, :487, :607, :612; scripts/test-inventory.mjs:104 | SonarCloud also lists code smells that do not fail the gate (maintainability rating 1): S2699 "no assertion" on 13 tests, S8786 regex backtracking, and S2310. The S2699 tests assert inside shared helpers, and the moved tests kept their bodies unchanged (the inventory compare is identical). I do not count them as weakened tests. | None needed for this phase. They may be handled together with R4-01 if that is convenient, but a fix must not change any test body (FR-012, no-behaviour exemption). |
| R4-03 | note | other | ci-perf | specs/028-hygiene-leg-cpu/evidence/leg.json `ci[]` (to be recorded) | At 2619ef86 the CI hygiene legs are 231.021 s and 260.951 s. Both meet SC-003 (300 s). Attempt 2 is 30 s slower than the 50c7be7c attempt 1 (260.384 s), and its margin is about 39 s. | None. Record both attempts as they are when T030 is redone. |

Architecture receipt 3 (`architecture-3.json`, receipt head 9d546f4e): `architecture-check.sh phase-status 2` judges
HEAD bb0394d2. It prints JSON with `ready: false`, `blocking: 1`, `operator_required: 0`, `overruled: []`,
`remediate: []` and the digest bound above, and exits 2: a blocking receipt, not exit 4. ARCH-004 is the receipt's
blocking finding (route `remediate`, not overruled) and is copied above unchanged. ARCH-005 is its note.

## Contract fidelity

- **Change since round 3.** `git diff 8c3e0a26..HEAD` outside `specs/` is the three one-line edits of e08269f1:
  - `scripts/hygiene/equivalence.mjs:303`: `let names = [];` becomes `let names;`;
  - `scripts/hygiene/equivalence-fixtures.test.mjs:52` and `scripts/hygiene/equivalence.test.mjs:112`:
    `let name = '';` becomes `let name;`.

  In each case the `try` assigns the variable and the `catch` assigns the same value the old initializer held, before
  the first read. Every path reads the same value as before. The fix note's "no behaviour change, no red entry" claim
  holds, and no `fix-3` red entry is needed. No `eslint-disable`, rule change or allow list was added.
  `package.json` and the workflows are unchanged.
- **T030 / plan D11 / FR-016 / SC-003.** The `local[]` final-head entry at 2619ef86 code exists (9d546f4e, cpu_s
  813.626). It marks the 190aa1f4 entry `superseded_by` 2619ef86. But `ci[]` holds only run 52775110649 at 50c7be7c,
  and `sc003` still names 50c7be7c and takes its floor from the superseded 719.8 s entry. The record contradicts itself
  while T030 stays ticked (ARCH-004). I checked the CI evidence that is needed for the new head:
  - `gh run view 52822193990` (read-only): headSha 2619ef86, both attempts `success`;
  - job logs through the read-only jobs API: `gate-proof: hygiene proven (clean 0, planted 1, 231021 ms)` for job
    163510481133 and `... 260951 ms` for job 163515526313. These match the relay.
- **Security lens.**
  - No secret, pin, workflow, permission, trigger, exemption or allow-list entry changed since round 3.
  - The new `leg.json` entry holds timings and SHAs only. It contains no home or temporary path, and
    `npm run hygiene` reports 0 findings.
  - What may merge: the required GitHub check `Gate: all` is now green, but the SonarCloud quality gate that landing
    requires is red (R4-01), so the candidate cannot land yet. No phase 2 change weakens either gate.
- **ci-perf lens.**
  - Required checks are intact. `Gate: all` (jobs 163515355389, 163518488338) and `Gate: eslint`, `Gate: proof
    (eslint)` and `Gate: hygiene` are `success` in both attempts of run 52822193990. This resolves round 3's red
    required check.
  - No gate was skipped or counted as success while missing.
  - Locally, `pnpm test:scripts` takes about 154 s wall time and the inventory compare is unchanged.

## Test quality

The TDD exemption, kind `no-behaviour`, is still justified. Since round 3, no test was added, removed, renamed or
loosened. The two test-file edits only drop a dead initializer, and the inventory compare is identical at 1617 tests.
The committed `tdd-check.json` had head 2619ef86, not HEAD, so I re-ran `tdd-check.sh 2` at bb0394d2. It returned
`status: exempt` and `problems: []`. The regenerated record changes only `head` and is committed with this round.
There is no scaffold commit.

## Checks run

All checks ran at candidate bb0394d292f28015a11b62e53d3c7397a31ba45f. Its code equals 2619ef86: commits after it touch
only `specs/`. The only difference in the working tree was the regenerated `reviews/phase-2/tdd-check.json`.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 2` | exempt, no problems, exit 0 |
| `tooling/speckit/bin/architecture-check.sh phase-status 2` | exit 2, `ready: false`, 1 blocking (ARCH-004), digest as bound |
| `pnpm lint` (operator ruling, Andy's ARCH-003 remedy) | pass, exit 0 |
| `node tooling/speckit/bin/sync-check.mjs` | in sync, exit 0 |
| `npm run hygiene` | 0 findings, exit 0 |
| `node scripts/test-inventory.mjs compare --expected specs/028-hygiene-leg-cpu/evidence/test-inventory-phase-1.txt` | identical, 1617 tests, exit 0 |
| `pnpm test:scripts` | 1617 tests, 1617 pass, 0 fail, 0 skipped, exit 0, real 153.9 s |
| `gh run view 52822193990 --attempt 1` / `--attempt 2` (read-only) | head 2619ef86. Run `success`. `Gate: all`, `Gate: eslint`, `Gate: proof (eslint)`, `Gate: hygiene` and `Gate: proof (hygiene)` `success` in both attempts |
| `gh api .../actions/jobs/{163510481133,163515526313}/logs` (read-only GET) | hygiene proven, 231021 ms and 260951 ms |
| `gh api .../commits/{2619ef86,bb0394d2}/check-runs` (read-only GET) | `SonarCloud Code Analysis` **failure**, "Quality Gate failed" |
| SonarCloud `api/qualitygates/project_status` and `api/issues/search`, `pullRequest=193` (read-only GET) | **ERROR**: new_reliability_rating 4, new_security_rating 4 (limit 1). Issues as listed in R4-01 and R4-02 |

Not run:
- The local hygiene leg (`gate-proof.mjs leg`). CI ran the hygiene proof twice at the same code, and both runs are
  verified above. The implementer's local run at the same code is in 9d546f4e.
- The per-file `node --test` timings (SC-002). No test file was split or moved since rounds 1 and 2. The two test-file
  edits are one-line initializer changes.
- `pnpm test:terminology` and `gate-proof.mjs coverage`. No change since round 3 touches what they check.

## Earlier findings

| Round 3 ID | Status | Evidence |
|---|---|---|
| ARCH-003 (blocking) | resolved | e08269f1 edits the three flagged lines. `pnpm lint` exits 0 at bb0394d2. CI `Gate: eslint` and `Gate: all` are `success` at 2619ef86. Andy's receipt 3 records it as resolved. Its follow-up (redo T030 at the new head) remains open as ARCH-004. |
| R3-01 (blocking) | resolved, with a follow-up open | Same evidence as ARCH-003. The fix is behaviour-preserving (see Contract fidelity), so the missing `fix-3` red entry is justified. T030 has not yet been fully re-recorded at 2619ef86 (ARCH-004). |
| R3-02 (note) | n/a | No T030 recording commit for the new head exists yet. Keep it records-only when it is made. |
