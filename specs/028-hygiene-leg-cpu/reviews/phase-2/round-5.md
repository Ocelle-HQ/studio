---
phase: 2
round: 5
reviewer: reviewer-renata
verdict: changes_requested
base: ef8cd2bff9d181b7c18efed65e04dce87b36b0ca
head: 2d11a5fc74c38db78a47de1b2a17695f24983c72
tdd_check: exempt
lenses: [security, ci-perf]
architecture_receipt: architecture-4.json
architecture_digest: sha256:2a9aee5be9fe446a63b17e8eb3e453ae18046af76f1bee4bafdd58a24f3605bb
---

# Phase 2 review, round 5

Lenses: `review-plan.mjs phase 2` still returns `lenses: [security]` and lists `ci-perf` under `dropped_areas`. The
operator's decision in `approvals.md` (gate `sc-002`, choice `target-thirty-seconds`, committed in ef8cd2bf) says
"ci-perf lens in phase 2 + landing". That decision overrides the dropped area, so this round applies both `security`
and `ci-perf`, as rounds 1 to 4 did.

Operator records applied:

- `approvals.md` gate `sc-007-machine`, choice `accept` (6ca361cf). It accepts the substitute machine for SC-007 and
  FR-015, and it adopts ARCH-001 option (i): commits that only add records do not move the final head. The last code
  change is 85cc09f7. a3578197 and every commit after it touch only `specs/028-hygiene-leg-cpu/`
  (`git diff --name-only 85cc09f7 HEAD -- . ':(exclude)specs/028-hygiene-leg-cpu'` is empty). So the final head stays
  a3578197, and HEAD 2d11a5fc has the same code.
- `reviews/phase-2/architecture-4-decision.md` (95e8d6a7): ARCH-006 is overruled. The note reads "Review fixes
  e08269f1 and 85cc09f7 may touch phase 1 equivalence tooling; behaviour unchanged". This round accepts that change
  to `scripts/hygiene/` as an operator-approved deviation from the T029 change set. It does not re-raise it.
- HEAD 2d11a5fc reverts 1dc32589 to recover a stale partial architecture round. The orchestrator relayed that the
  operator chose a plain revert. The revert's own message says the `diff_check` record "is re-applied as the fix
  after review round 5". Because of the revert, the record at HEAD is the old one again (R5-01).

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R5-01 | blocking | contract-fidelity | security | specs/028-hygiene-leg-cpu/evidence/leg.json:547 to :637 (`diff_check`, `head` at :549, checks 1 and 4 at :552 and :594, `ok` at :637); specs/028-hygiene-leg-cpu/tasks.md:217 (T029, ticked) | T029's diff check no longer describes the phase. At HEAD, `diff_check` ends at 358a8e97 and says that all checks pass and `ok: true`. Since then, e08269f1 and 85cc09f7 have changed four files in `scripts/hygiene/`: `equivalence.mjs`, `equivalence-fixtures.mjs`, `equivalence.test.mjs` and `equivalence-fixtures.test.mjs`. I ran check 4's own command at HEAD (`git diff --name-only ef8cd2bf HEAD -- scripts/hygiene scripts/gate-proof scripts/supply-chain scripts/vendor`), and it lists those four files, so the check fails. Check 1 (the allowed change set) also fails: `equivalence.mjs` and `equivalence-fixtures.mjs` are not test files, not the `test:scripts` list, not an `index.js` and not a record. The operator accepted the deviation itself (ARCH-006 overruled). Even so, the committed record still reports a pass at a superseded head while T029 stays ticked. Andy's remedy for the accepted-deviation route requires the record to be re-recorded at the final head with the deviation named. The record was written in 1dc32589, and the revert at HEAD removed it. | In one records-only commit to `evidence/leg.json`, re-record `diff_check` from ef8cd2bf to the final head a3578197. Give checks 1 and 4 the result they really have (`fail`), and name the four files in their `notes`. Keep `ok` consistent with `checks[]` (data-model.md "Diff check"). Name the operator decision `reviews/phase-2/architecture-4-decision.md` (95e8d6a7) as the basis for accepting the deviation. Keep the 358a8e97 record as marked history. Do not edit any check to pass. This is the 1dc32589 content the revert says will be re-applied. Re-applying it as it was is enough if it still matches the tree. |
| R5-02 | note | other | ci-perf | PR #193 head 2d11a5fc, CI run 52848403185 | The CI run for the current PR head concluded `failure`. `Gate: all`, `Gate: hygiene`, `Gate: proof (hygiene)` and the other gate jobs all failed. The check-run annotation on `Gate: hygiene` (check run 163599619581) is "The job was not started because your account is locked due to a billing issue". The job started and completed within 2 s. This is an infrastructure failure. The candidate's code did not cause it: its code equals a3578197, and the CI run there is green in both attempts (see Checks run). | None for this phase. Landing still needs the required `Gate: all` to be green on the landing head once Actions runs jobs again. A failure because jobs did not start must not be counted as a pass. |

Architecture receipt 4 (`architecture-4.json`, receipt head 0eeab996): `architecture-check.sh phase-status 2` judges
HEAD 2d11a5fc. It prints `ready: true`, `blocking: 0`, `operator_required: 0`, `overruled: ["ARCH-006"]`,
`remediate: []` and the digest bound above, and exits 0. The receipt's only finding is ARCH-006, which is overruled,
so no `ARCH` row is copied as blocking. R5-01 is not a re-judgement of ARCH-006. The overrule accepts the deviation,
and R5-01 asks only that the committed record tell the truth about it, as Andy's remedy for that route says.

## Contract fidelity

- **Change since round 4** (`git diff b1a00950..HEAD` outside `specs/`): only 85cc09f7 changes code, in four files.
  - `scripts/hygiene/equivalence-fixtures.mjs:306`: `.sort()` becomes `.sort(byCodeUnit)`. `byCodeUnit` (:309 to
    :313) returns -1, 1 or 0 from `<` and `>` on strings. That compares UTF-16 code units, which is the order plain
    `.sort()` uses for string elements. Equal elements return 0, and sort is stable, so the output is identical. It
    does not use `localeCompare`.
  - `tooling/speckit/test/lib/architecture-gates-fixtures.mjs:66 to :68`: `opts.reviewer === undefined ? default :
    opts.reviewer` is the destructuring-default rule. An explicit `null` (architecture-gates.test.mjs:43) stays null,
    and a `null` `opts` throws in both forms.
  - The rest are eight single-line `// NOSONAR <rule>: <reason>` comments on `git` or `bash` spawns (S4036) and on
    the git blob SHA-1 (S4790), in the repository's existing style.

  No behaviour changes, so the missing `fix-4` red entry is justified. No test file has changed since round 4
  (`git diff --name-only b1a00950 HEAD -- '*.test.mjs'` is empty).
- **T030 / plan D11 / FR-016 / SC-003** (bbf0924b, a79cfd8c):
  - `ci[]` holds exactly two entries at a3578197: run 52833982313, attempts 1 (job 163550589503, 273494 ms) and 2
    (job 163555672950, 171797 ms), both `completed`/`success`. The 50c7be7c runs are in `ci_history`, and the old
    `sc003` is in `sc003_history`, both marked `superseded_by` a3578197.
  - `local[]` has a `final-head` entry at a3578197 (measured at 5c7856e6, same code, cpu_s 719.975). The 2619ef86
    entry is marked superseded.
  - I recomputed `sc003`: 397.149 − 273.494 = 123.655 and 311.234 − 171.797 = 139.437. The floor is max(271.060,
    719.975 / 4 = 179.994) = 271.060. All values match. Both runs are within 300 s.
- **T029** `diff_check` is stale (R5-01). The other parts of T029 still hold at HEAD under the sc-007-machine ruling
  (gates below).
- **Security lens.**
  - No secret, pin, workflow, permission, trigger, Sonar configuration, eslint rule, hygiene exception, allow-list or
    supply-chain exception changed since round 4.
  - `git diff --name-only ef8cd2bf HEAD -- gates .github scripts/hygiene/rules.mjs scripts/check-hygiene.mjs
    pnpm-lock.yaml` is empty.
  - Each NOSONAR marker is limited to one line and one rule, and gives a reason. None hides a real defect.
  - `leg.json` holds no home, user or temporary path (grep and `npm run hygiene`, 0 findings).
  - What may merge:
    - at a3578197 the required `Gate: all` is green in both attempts;
    - the SonarCloud quality gate passes ("Quality Gate passed") at both a3578197 and the PR head 2d11a5fc;
    - SonarCloud lists 0 open bugs and 0 open vulnerabilities for PR #193.
  - No phase 2 change weakens a gate.
- **ci-perf lens.**
  - At a3578197 (run 52833982313), both attempts concluded `success` with 24 of 24 jobs `success`. `Gate: all`,
    `Gate: eslint`, `Gate: proof (eslint)`, `Gate: hygiene` and `Gate: proof (hygiene)` all succeeded.
  - No gate was skipped and counted as success.
  - The hygiene legs are 273.494 s and 171.797 s. Attempt 1 is 2.434 s above its floor, with about 26.5 s of margin
    under the 300 s goal. It is slower than the 2619ef86 attempts (231.0 s and 261.0 s, round 4 R4-03). The run sum
    (1011.6 s) and the single-run figures show this is runner variance: the code change between those heads consists
    of comments, a comparator and a default written out. Recorded as observed; no change needed.
  - Locally, `pnpm test:scripts` runs in 150.8 s wall time. The inventory compare is identical at 1617 tests.
  - The PR-head run failure is R5-02.

## Test quality

The TDD exemption, kind `no-behaviour`, is still justified:

- Since round 4, no test file was added, removed, renamed or edited.
- 85cc09f7 changes only two test helper modules, and neither change affects behaviour (see Contract fidelity).
- The inventory compare is identical at 1617 tests.

The committed `tdd-check.json` had head 1dc32589, not HEAD, so I re-ran `tdd-check.sh 2` at 2d11a5fc. It returned
`status: exempt` and `problems: []`. The regenerated record changes only `head`, and it is committed with this round.
There is no scaffold commit.

## Checks run

All local checks ran at candidate 2d11a5fc74c38db78a47de1b2a17695f24983c72. Its code equals a3578197, because the
commits after a3578197 touch only `specs/028-hygiene-leg-cpu/`. The only difference in the working tree was the
regenerated `reviews/phase-2/tdd-check.json`. The equivalence compares ran in a clean disposable worktree at the same
SHA, with the dependencies linked in as an ignored `node_modules`. Nothing from that worktree was committed.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 2` | exempt, no problems, exit 0 |
| `tooling/speckit/bin/architecture-check.sh phase-status 2` | exit 0, `ready: true`, 0 blocking, `overruled: [ARCH-006]`, digest as bound |
| `pnpm lint` | pass, exit 0 |
| `node tooling/speckit/bin/sync-check.mjs` | in sync, exit 0 |
| `npm run hygiene` | 0 findings, exit 0 |
| `pnpm test:terminology` | pass, exit 0 |
| `node scripts/gate-proof.mjs coverage` | coverage ok, exit 0 |
| `node scripts/test-inventory.mjs compare --expected specs/028-hygiene-leg-cpu/evidence/test-inventory-phase-1.txt` | identical, 1617 tests, exit 0 |
| `pnpm test:scripts` | 1617 tests, 1617 pass, 0 fail, 0 skipped, exit 0, real 150.8 s |
| `node scripts/hygiene/equivalence.mjs compare --baseline 31f51699` (no `--evidence`, disposable worktree) | 175 cases compared, 0 differences, exit 0 |
| `node scripts/hygiene/equivalence.mjs compare --baseline 31f51699 --control private-host` (disposable worktree) | exit 1, control detected (11 differences, first at `plant:10:[private-host] plant-hygiene-host.txt`, mode default), the same first difference as the committed evidence and the round 4 fix note |
| `git diff --name-only ef8cd2bf HEAD -- scripts/hygiene scripts/gate-proof scripts/supply-chain scripts/vendor` | lists the four `scripts/hygiene/equivalence*` files (R5-01) |
| `gh run view 52833982313 --attempt 1` / `--attempt 2` (read-only) | head a3578197, both `completed`/`success`, 24 of 24 jobs `success`; `Gate: all` 163555231992 / 163557681555, `Gate: eslint`, `Gate: proof (eslint)`, `Gate: hygiene`, `Gate: proof (hygiene)` `success` |
| `gh api .../actions/jobs/{163550589503,163555672950}/logs` (read-only GET) | `gate-proof: hygiene proven (clean 0, planted 1, 273494 ms)` and `(..., 171797 ms)`, matching `ci[]` and the relay |
| `gh api .../commits/a3578197.../check-runs` (read-only GET) | `SonarCloud Code Analysis` success, "Quality Gate passed"; `SonarCloud` success |
| `gh api .../commits/2d11a5fc.../check-runs` and `.../check-runs/163599619581/annotations` (read-only GET) | SonarCloud quality gate passed; CI gate jobs `failure`, not started (billing lock), see R5-02 |
| SonarCloud `api/issues/search`, `pullRequest=193`, types BUG and VULNERABILITY, unresolved (read-only GET) | total 0. `api/qualitygates/project_status` with the project key I tried returned "not found", so the gate status comes from the check run above |

Not run:

- The local hygiene leg (`gate-proof.mjs leg`). CI ran the hygiene proof twice at the same code, and both runs are
  verified above. The implementer's local final-head run at the same code is in a79cfd8c.
- The per-file `node --test` timings (SC-002). No test file has been split, moved or edited since round 4.
- No new CI run. Actions does not start jobs because of the billing lock (R5-02).

## Earlier findings

| Round 4 ID | Status | Evidence |
|---|---|---|
| R4-01 (blocking) | resolved | 85cc09f7 (see Contract fidelity), with no change in behaviour. At a3578197 and at 2d11a5fc the `SonarCloud Code Analysis` check run is `success` with "Quality Gate passed". SonarCloud lists 0 open bugs and 0 open vulnerabilities for PR #193. At HEAD, `pnpm lint`, `npm run hygiene`, `pnpm test:scripts` and the inventory compare are green. No `fix-4` red entry is needed. |
| ARCH-004 (blocking) | resolved | bbf0924b records `ci[]` and `sc003` at the new final head a3578197, and a79cfd8c records the `local[]` final-head CPU. I recomputed the values, and they match (Contract fidelity). Andy's receipt 4 also records it as resolved. |
| ARCH-005 (note) | still open, not blocking | `tasks.md:217` (T029) still does not list `pnpm lint`. It ran green here and in CI (`Gate: eslint`). |
| R4-02 (note) | n/a | No test body changed (it was not touched). |
| R4-03 (note) | n/a | The 2619ef86 legs are kept as history in the `ci_history` note. The new final-head legs are recorded as they were measured. |
