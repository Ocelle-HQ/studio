---
phase: 2
round: 2
reviewer: reviewer-renata
verdict: approved
base: ef8cd2bff9d181b7c18efed65e04dce87b36b0ca
head: 95a4108ec6ed9b34b03838d0287bce9c218874db
tdd_check: exempt
lenses: [security, ci-perf]
architecture_receipt: architecture-1.json
architecture_digest: sha256:c2032d967458cd1d063e602d096c2ae32fdab9ac74273be0115e66b4201eb104
---

# Phase 2 review, round 2

Lenses: `review-plan.mjs phase 2` still returns `lenses: [security]` and lists `ci-perf` under `dropped_areas`. The
operator's decision in `approvals.md` (gate `sc-002`, choice `target-thirty-seconds`, committed in ef8cd2bf) says
"ci-perf lens in phase 2 + landing". The orchestrator relayed that decision again for this round, so this round
applies both `security` and `ci-perf`, as round 1 did.

Operator decision since round 1: `approvals.md` gate `sc-007-machine`, choice `accept` (committed in 6ca361cf, recorded
against d4e987fc). It accepts the same-session, alternating comparison on the "@ 2.10GHz" Xeon as meeting SC-007 and
FR-015 (R1-01). It also adopts ARCH-001 option (i): commits that only add records do not move the final head.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R2-01 | note | other | ci-perf | specs/028-hygiene-leg-cpu/tasks.md:226 | T030 is still not ticked. Like round 1 (R1-02), I do not count it against the phase: it is meant to run after the review commits, using the CI runs at the final head. It stays open work for the landing review. | Complete T030 (two CI runs, `sc003`, `ci[]`) and tick it before landing. |
| R2-02 | note | other | ci-perf | specs/028-hygiene-leg-cpu/evidence/leg.json:285 | The `final-head` session text says the figure is "Valid only while this commit stays the last phase 2 commit that changes anything but evidence/leg.json". The operator's `sc-007-machine` ruling (ARCH-001 (i)) is broader: commits that only add records keep the final head. The ruling decides it. No file outside `specs/` has changed since 23989444 (`git diff --stat 23989444..HEAD -- . ':!specs'` is empty), so the local floor figure still describes the same code. The text in leg.json is narrower than the ruling. | Optional: at T030, align the leg.json wording with the ruling, or cite the ruling. |

Architecture receipt 1 still applies. `architecture-check.sh phase-status 2` judges head 95a4108e: exit 0, ready true,
0 blocking, 0 operator_required, no overruled or remediate ids, and the digest bound above. There is no ARCH blocker to
carry. Andy's two notes are settled: ARCH-001 by the operator's option (i), and ARCH-002 by the same gate row (see
Earlier findings).

## Contract fidelity

- **Change since round 1.** `git diff cff72924..HEAD` touches only `approvals.md` (one gate row),
  `reviews/phase-2/round-1.md` and `reviews/phase-2/tdd-check.json` (the `head` field). No file outside `specs/`
  changes. My round 1 findings on code and contracts still hold for this candidate: scope (FR-001, FR-002, SC-006),
  FR-013, FR-014, and FR-012 / SC-005 (block-by-block identity of the 29 + 46 moved tests). A re-scan of the six split
  files and the two `lib/` helper modules finds no `skip`, `only`, `todo` or `describe`.
- **Gate row form.** The `sc-007-machine` row has the same form as the rows `record-gate.sh` writes (timestamp, gate,
  choice, `human:` actor, recorded SHA, text). It names R1-01 and the substitute machine explicitly, which meets
  option (a) of R1-01's required change.
- **SC-007 / FR-015.** The figures (test:scripts wall 0.776, leg time 0.886, leg CPU 0.995, all ≤ 1.05) now rest on a
  machine the operator accepted in writing.
- **SC-002 (operator target 30 s, median of 5).** The evidence in `evidence/phase-2-after.json` is unchanged: the
  slowest file is `tdd-check-counted-exit.test.mjs`, median 22.710 s. My 3 runs per file at the candidate are
  informational only, not a 5-run median. The medians are:
  - `tdd-check-counted-exit` 24.25 s (25.71 / 24.25 / 23.97)
  - `tdd-check` 23.65 s
  - `architecture-gates` 19.89 s
  - `tdd-check-selection` 18.20 s
  - `architecture-gates-scope-fold` 14.87 s
  - `architecture-gates-units` 14.81 s

  All 18 runs exited 0 and all were under 30 s.
- **Security lens.** Nothing changed since round 1 that could affect what may merge. No secret, pin, workflow,
  trigger, exemption or allow-list entry changed. The spawn guard still scans `tooling/speckit/test/lib/*.mjs`
  (`story-test-exit.test.mjs:220`). The new approvals row holds no secret or credential.
- **ci-perf lens.** Required checks are unchanged: 1617 tests, none skipped, and the inventory compare is identical.
  The pooled hygiene leg still proves the gate, `plant-hygiene-node-test` included (stage 2 `pnpm test:scripts`, exit 1
  as planted). Leg 198.2 s wall, run sum 609.0 s over 31 runs, jobs 4. That is in line with the recorded `final-head`
  figure (197.1 s) and with round 1 (207.7 s).

## Test quality

The TDD exemption, kind `no-behaviour`, is still justified: phase 2 adds, changes or removes no test body, assertion or
behaviour, so no red commit was possible. The committed `tdd-check.json` had head 6ca361cf, not HEAD. I re-ran
`tdd-check.sh 2` at 95a4108e and got `status: exempt`, `problems: []`. The regenerated record (only the `head` field
changes) is committed with this round. There is no scaffold commit, and no fix round changed tests, so no `fix-1` red
entry was needed.

## Checks run

All checks ran at candidate 95a4108ec6ed9b34b03838d0287bce9c218874db. The only difference in the working tree was the
regenerated `reviews/phase-2/tdd-check.json`. I moved it aside for the leg run, so the leg ran on a clean tree, and
restored it afterwards.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 2` | exempt, no problems, exit 0 |
| `tooling/speckit/bin/architecture-check.sh phase-status 2` | exit 0, ready, 0 blocking, digest as bound |
| `node tooling/speckit/bin/sync-check.mjs` | in sync, exit 0 |
| `npm run hygiene` | 0 findings, exit 0 |
| `node scripts/test-inventory.mjs compare --expected specs/028-hygiene-leg-cpu/evidence/test-inventory-phase-1.txt` | identical, 1617 tests, exit 0 |
| `pnpm test:terminology` | 13 pass, 0 fail, exit 0 |
| `node scripts/gate-proof.mjs coverage` | coverage ok, exit 0 |
| `pnpm test:scripts` | 1617 tests, 1617 pass, 0 fail, 0 skipped, exit 0, real 103.1 s |
| `node --test` of each of the six split files alone, 3 rounds | 18 runs, all exit 0, times above |
| `node scripts/gate-proof.mjs leg --gate hygiene --jobs 4`, clean main checkout | proven (clean 0, planted 1), 31 runs, leg 198.2 s, run sum 609.0 s, exit 0 |

Not run:
- A user+sys CPU measurement of the leg. I did not wrap it in a CPU timer this round. The SC-007 CPU ratio rests on
  `evidence/leg.json`, which round 1 reviewed and the operator accepted.
- CI runs. T030 is not due yet (R2-01).

## Earlier findings

| Round 1 ID | Status | Evidence |
|---|---|---|
| R1-01 (blocking) | resolved | Option (a): `approvals.md` gate `sc-007-machine` / `accept`, committed in 6ca361cf, accepts the same-session alternating comparison on the "@ 2.10GHz" Xeon for SC-007 and FR-015. This was a record-only fix with no behaviour change, so no red test applies. |
| R1-02 (note) | carried | T030 is still open. See R2-01. |
| ARCH-001 (note) | settled | The operator adopted option (i) in the same gate row. No code changed since 23989444. See R2-02 for the leg.json wording. |
| ARCH-002 (note) | settled | Decided by the operator in the same gate row, as R1-01. |
