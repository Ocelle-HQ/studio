---
phase: 1
round: 3
reviewer: reviewer-renata
verdict: changes_requested
base: 559be1a061b156e223acf216c5a8a2e43e46089a
head: 6c6f0f7dc76cc0320a921199a2efd0d6d3c5a1ef
tdd_check: pass
lenses: [security]
---

# Phase 1 review, round 3

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R3-01 | blocking | contract-fidelity | security | ops/019-sonar-generated-exclusions/evidence/sonarcloud.md:1-41; op.md acceptance 9; spec.md scenario 6 | I could not obtain the external evidence for op.md acceptance 9, and neither could the implementer. First, the evidence file says the pull request analysis cannot show the exclusion: it lists only changed files, and the hand-written control `bulk.ts` is also "not found" there. It records acceptance 9 as "pending, not passed", to be checked on main after the merge. Second, the facts it records (PR #239, analysed head `326fa3c6`, CI run `53168488239` with 24 of 24 jobs green, quality gate OK, main's pre-merge listing of the two `.generated.ts` files) are "as the orchestrator session relayed them" and were not re-checked. Third, my read-only `gh api` GET calls for PR #239 were denied by the permission system in this session, so I could not verify them either. The approved op.md and plan.md step 4 deferred this evidence only until the PR existed. Rounds 1 and 2 accepted that deferral as a note. The PR now exists, and the gap has moved to after the merge, which no operator approval covers. Under my procedure, evidence I cannot obtain blocks unless the operator has accepted the gap in writing. | Pick one. (a) The operator accepts in writing (a gate row in `approvals.md` via `tooling/speckit/bin/record-gate.sh`) that acceptance 9 is verified on main's analysis after the merge and reported on #237, and that the relayed PR facts stand as recorded. (b) A session allowed to read GitHub and SonarCloud verifies the recorded facts, and the evidence file says who checked them and on which head. No code change is needed. |
| R3-02 | note | other | security | evidence/sonarcloud.md:14-16 | The analysed head `326fa3c6` is the round-2 review commit. The code under review is the same from `125d3fb` through HEAD, because `git diff 125d3fb 6c6f0f7` outside `ops/019-sonar-generated-exclusions/` is empty. So a PR result on `326fa3c6` would apply to this candidate, if it were verified (R3-01). | None. |
| R3-03 | note | security | security | scripts/hygiene/sonar-exclusions.test.mjs:134 | Carried from R2-02. The guard pins only `sonar.exclusions`. Other scope keys (`sonar.coverage.exclusions`, `sonar.inclusions`) are not guarded. op.md scopes the pin this way, so this is for the operator (#183). | None for this op. |

## Contract fidelity

- Since the round-2 candidate `98c3f48`, the only changes are:
  - `evidence/sonarcloud.md`, which now records the PR evidence;
  - `tasks.md`, which ticks T005;
  - the round-2 review;
  - the round-3 tdd-check files (`tdd-check.json` and the four `check-*.log` files).

  `git diff --stat 98c3f48..HEAD` shows no change to `.sonarcloud.properties`, `scripts/hygiene/index.js` or `scripts/hygiene/sonar-exclusions.test.mjs`. Everything round 2 established about FR-001 to FR-005, the Java-properties reader and the boundary cases still holds for identical code.
- T005: ticked. The text the task asks for is present: the analysis link, and whether the three files appear. The file is honest that the absence proves nothing in a PR analysis, and that acceptance 9 is still pending. It does not claim a pass, as constitution VIII requires. The evidence behind it is unverified (R3-01).
- Tasks T001 to T005 are all ticked. Nothing outside the phase changed.
- Security lens: the new evidence holds no secrets and no machine paths (a grep for home, root and temporary paths over the evidence file and the logs finds nothing). The narrowing of the merge gate is the operator's decision (#237). The guard is unchanged since round 2.
- Architect Andy: `architecture-check.sh required` prints `{"applicable":false}`, so no receipt is bound.

## Test quality

No test changed since round 2. `git diff 98c3f48..HEAD` touches no test file, so round 2's findings stand:
- the red commits `ce2b997` (phase) and `a506853` (fix-1) add tests only and fail for the intended reasons;
- no test was weakened after either one;
- the assertions are unconditional.

The round-3 tdd-check logs agree:
- `check-red-phase.log`: fail counts 1, 1 and 4;
- `check-red-fix-1.log`: fail count 2;
- `check-final-tests-on-base.log`: fail counts 1, 1 and 4;
- `check-head.log`: 76 suites at `# fail 0` and none failing.

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `node --test scripts/hygiene/sonar-exclusions.test.mjs` | 6c6f0f7 | exit 0; 9 tests, 9 pass, 0 fail |
| `pnpm test:scripts` | 6c6f0f7 | exit 0; 1640 tests, 1640 pass, 0 fail |
| `pnpm hygiene` | 6c6f0f7 | exit 0; sync-check in sync, `hygiene: 0 finding(s)` |
| `pnpm contract:check` | 6c6f0f7 | exit 0; `contract gate: ok` |
| `pnpm manifest:check` | 6c6f0f7 | exit 0 |
| `.specify/extensions/story/scripts/tdd-check.sh 1` (committed `tdd-check.json`) | 7803b05 | status `pass`; red `phase` exit 1, red `fix-1` exit 1, final tests on base exit 1, `head_exit` 0, no problems; `tooling_tree` fd4f8b9 equals `HEAD:tooling/speckit/bin`. HEAD 6c6f0f7 only records this check (files under `reviews/phase-1/` only), so it is the same code. Not rerun by me. |
| `gh api` GET of PR #239 and CI run `53168488239` | — | not run: the permission system denied the calls in this session |
| SonarCloud analysis of PR #239 / main after the merge (acceptance 9) | — | not run: the PR analysis cannot show the exclusion, and main's analysis exists only after the merge (R3-01) |

## Earlier findings

Round 2 had no blocking finding.
- R2-01 (note, T005 open): T005 is now ticked, and the evidence is recorded. It is still unverified, and acceptance 9 is still pending (R3-01).
- R2-02 (note): unchanged, carried as R3-03.
