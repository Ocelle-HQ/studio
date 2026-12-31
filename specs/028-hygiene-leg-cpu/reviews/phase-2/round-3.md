---
phase: 2
round: 3
reviewer: reviewer-renata
verdict: changes_requested
base: ef8cd2bff9d181b7c18efed65e04dce87b36b0ca
head: db44b95a07da4778a3de177f1742187b08f9d939
tdd_check: exempt
lenses: [security, ci-perf]
architecture_receipt: architecture-2.json
architecture_digest: sha256:234ac40fa5c7d6047b35d67951693a82df16741b167976bcc430935d96b54f37
---

# Phase 2 review, round 3

Lenses: `review-plan.mjs phase 2` still returns `lenses: [security]` and lists `ci-perf` under `dropped_areas`. The
operator's decision in `approvals.md` (gate `sc-002`, choice `target-thirty-seconds`, committed in ef8cd2bf) says
"ci-perf lens in phase 2 + landing". That decision overrides the dropped area, so this round applies both `security`
and `ci-perf`, as rounds 1 and 2 did.

Operator ruling applied: `approvals.md` gate `sc-007-machine`, choice `accept` (committed in 6ca361cf). It accepts the
substitute machine for SC-007 and FR-015, and it adopts ARCH-001 option (i): commits that only add records do not move
the final head. Under that ruling, 50c7be7c (round 2's commit, records only) is a valid final head for T030. The ruling
does not cover a commit that changes code, so it does not settle ARCH-003 or R3-01.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| ARCH-003 | blocking | other | architecture | scripts/hygiene/equivalence.mjs:303; scripts/hygiene/equivalence-fixtures.test.mjs:52; scripts/hygiene/equivalence.test.mjs:112 | (Andy, receipt 2) The mission's candidate fails the required CI eslint gate, so the final head recorded for T030 cannot merge. | (Andy) Fix the three assignments test-first in a fix round (for example, declare without the unused initial value) and confirm `pnpm lint` exits 0. A code change moves the final head, so then redo T030 at the new final head: two CI runs of `Gate: proof (hygiene)`, the `local[]` final-head leg CPU, `ci[]` and `sc003`. Add `pnpm lint` to the phase checks. |
| R3-01 | blocking | other | ci-perf | scripts/hygiene/equivalence.mjs:303; scripts/hygiene/equivalence-fixtures.test.mjs:52; scripts/hygiene/equivalence.test.mjs:112; specs/028-hygiene-leg-cpu/evidence/leg.json `ci[]` | I reproduced the failure myself. `pnpm lint` (`eslint . --max-warnings 0`) exits 1 at the candidate with 3 `no-useless-assignment` errors in these three files. Read-only `gh run view 52775110649` for attempts 1 and 2 at 50c7be7c shows `Gate: eslint` (jobs 163349530516, 163354896702) and `Gate: proof (eslint)` concluding `failure`. `Gate: all` (jobs 163354493303, 163356842000), the one required check (`docs/ci.md:46`, `:565`), concludes `failure` in both attempts. The jobs T030 records (`Gate: proof (hygiene)`) did succeed. But the workflow runs whose timings SC-003 rests on are red at the required check. The files came from phase 1 (e245a3e4) and were already in phase 2's base, so phase 2's own diff did not introduce them. Still, a failing check blocks the candidate, and fixing them changes code, which moves T030's final head. This duplicates ARCH-003, from my own evidence. | Same remedy as ARCH-003: a fix round that makes `pnpm lint` exit 0, then re-record T030 (two `Gate: proof (hygiene)` runs, local final-head CPU, `ci[]`, `sc003`) at the new final head. Ideally `Gate: all` should conclude `success` in those runs. |
| R3-02 | note | scope | ci-perf | specs/028-hygiene-leg-cpu/tasks.md:236; specs/028-hygiene-leg-cpu/evidence/leg.json:285 | T030 says "The recording commit changes only `evidence/leg.json`". 6f4a6f39 also ticks T030 in `tasks.md` and rewrites the `final-head` session text (R2-02). Both are record-only changes, so under the `sc-007-machine` ruling they do not move the final head. Andy noted the same. | None needed. When T030 is redone, keep the recording commit records-only. |

Architecture receipt 2 (`architecture-2.json`, receipt head 0af79295): `architecture-check.sh phase-status 2` judges
HEAD db44b95a and prints JSON with `ready: false`, `blocking: 1`, `operator_required: 0`, no overruled ids,
no remediate ids in its list, and the digest bound above (exit 2, a blocking receipt, not exit 4). ARCH-003 is the
receipt's blocking finding, with route `remediate`, and the operator has not overruled it. It is copied above
unchanged.

## Contract fidelity

- **Change since round 2.** `git diff 95a4108e..HEAD` touches only files under `specs/028-hygiene-leg-cpu/`: round 2,
  `tdd-check.json` (twice, `head` only), `evidence/leg.json` (T030), the T030 tick in `tasks.md` and
  `reviews/phase-2/architecture-2.json`. `git diff --stat 23989444 HEAD -- . ':!specs'` is empty: no code, test,
  `package.json` or workflow changed since the split. My round 1 findings on scope (FR-001, FR-002, SC-006), FR-013,
  FR-014 and FR-012 / SC-005 still hold for this code.
- **T030 / plan D11 / FR-016 / SC-003.** `ci[]` holds two completed `success` runs of `Gate: proof (hygiene)` at
  50c7be7c (run 52775110649, attempt 1 job 163349530984, attempt 2 re-run job 163354824476). That matches what the job
  data from `gh run view` shows: head SHA, job ids, conclusions and start and end times. Both legs are within 300 s
  (260.384 s, 168.150 s), so SC-003 is met on its own terms. My recomputation of the arithmetic matches:
  - 397.149 − 260.384 = 136.765;
  - 311.234 − 168.150 = 143.084;
  - floor = max(257.989, 719.8 / 4 = 179.95) = 257.989. The `local[]` `final-head` entry has `cpu_s` 719.8.

  The `final-head` session text now cites the `sc-007-machine` ruling, which resolves R2-02. The record is complete
  for the head it names, but that head fails the required eslint gate (R3-01, ARCH-003). Once the fix changes code,
  T030 must be measured again.
- **Security lens.** No secret, pin, workflow, permission, trigger, exemption or allow-list entry changed since round
  2. The new `leg.json` fields hold public CI run, job and PR identifiers and timings only, with no credential. On
  "what may merge": the candidate cannot merge, because `Gate: all` is red (R3-01). That is the right outcome, and no
  phase 2 change weakens it.
- **ci-perf lens.**
  - Required checks are unchanged: 1617 tests, none skipped, and the inventory compare is identical.
  - Skipped or missing gates never count as success: `Gate: all` fails where `Gate: eslint` fails, as `docs/ci.md`
    requires.
  - Sum versus wall time in CI: attempt 1 has run sum 984.4 s against leg 260.4 s, and attempt 2 has 599.9 s against
    168.2 s, both at jobs 4. These are consistent with the local floor.
  - The red required check is the blocker (R3-01).

## Test quality

The TDD exemption, kind `no-behaviour`, is still justified for phase 2's own change. The phase adds, changes and
removes no test body, assertion or behaviour, and the inventory compare is identical at 1617 tests. The committed
`tdd-check.json` had head 6f4a6f39, not HEAD. I re-ran `tdd-check.sh 2` at db44b95a and got `status: exempt`,
`problems: []`. The regenerated record changes only the `head` field and is committed with this round. There is no
scaffold commit.

The fix for R3-01 / ARCH-003 changes `scripts/hygiene/` code that phase 1 introduced. If it changes no behaviour (it
only removes dead initial values), the fix round should say so explicitly. If it does change behaviour, it needs a
`fix-3` red entry.

## Checks run

All checks ran at candidate db44b95a07da4778a3de177f1742187b08f9d939. The only difference in the working tree was the
regenerated `reviews/phase-2/tdd-check.json`.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 2` | exempt, no problems, exit 0 |
| `tooling/speckit/bin/architecture-check.sh phase-status 2` | exit 2, `ready: false`, 1 blocking (ARCH-003), digest as bound |
| `pnpm lint` | **fail**, exit 1: 3 `no-useless-assignment` errors (equivalence.mjs:303, equivalence-fixtures.test.mjs:52, equivalence.test.mjs:112) |
| `node tooling/speckit/bin/sync-check.mjs` | in sync, exit 0 |
| `npm run hygiene` | 0 findings, exit 0 |
| `node scripts/test-inventory.mjs compare --expected specs/028-hygiene-leg-cpu/evidence/test-inventory-phase-1.txt` | identical, 1617 tests, exit 0 |
| `pnpm test:scripts` | 1617 tests, 1617 pass, 0 fail, 0 skipped, exit 0, real 129.5 s |
| `gh run view 52775110649 --attempt 1` / `--attempt 2` (read-only) | head 50c7be7c. `Gate: proof (hygiene)` success in both attempts. `Gate: eslint`, `Gate: proof (eslint)` and `Gate: all` failure in both attempts. Run conclusion failure. |

Not run:
- The local hygiene leg (`gate-proof.mjs leg`). No code has changed since round 2, which ran it, and T030 has to be
  measured again after the fix anyway.
- The per-file `node --test` timings. No code has changed since rounds 1 and 2.
- `pnpm test:terminology`, `gate-proof.mjs coverage`. No change since round 2 touches what they check.

## Earlier findings

Round 2 had no blocking findings.

| Round 2 ID | Status | Evidence |
|---|---|---|
| R2-01 (note) | done, but must be redone | 6f4a6f39 records T030 and ticks it. A code fix for R3-01 / ARCH-003 moves the final head and reopens T030. |
| R2-02 (note) | resolved | leg.json:285 now cites the `sc-007-machine` ruling and ARCH-001 option (i). |
