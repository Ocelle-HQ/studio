---
phase: 2
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: ef8cd2bff9d181b7c18efed65e04dce87b36b0ca
head: cff729248a0419684ea5662f20ed965d964ca14b
tdd_check: exempt
lenses: [security, ci-perf]
architecture_receipt: architecture-1.json
architecture_digest: sha256:c2032d967458cd1d063e602d096c2ae32fdab9ac74273be0115e66b4201eb104
---

# Phase 2 review, round 1

Lenses: `review-plan.mjs phase 2` returns `lenses: [security]` and lists `ci-perf` under `dropped_areas`. The
operator's decision in `approvals.md` (gate `sc-002`, choice `target-thirty-seconds`, committed in ef8cd2bf) says
"ci-perf lens in phase 2 + landing". The orchestrator relayed that decision, so this round applies both `security`
and `ci-perf`.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | contract-fidelity | ci-perf | specs/028-hygiene-leg-cpu/evidence/leg.json:435, :494; spec.md:273, :320; tasks.md:25, :214 | SC-007 and FR-015 say the SC-007 figures MUST be taken "on the same machine as the phase 1 measurement". tasks.md:25 and T028 say the same thing ("on the machine of T018 and T021"). The measurement in `sc007` was taken on a different CPU model: "Intel(R) Xeon(R) Processor @ 2.10GHz", where T018 and T021 ran on "@ 2.30GHz". The implementer disclosed this in `notes_phase_2` and `sc007.note`. Andy's ARCH-002 left the decision to the reviewer. On the substance, the comparison is internally sound: both heads ran alternating, in one session, on one machine (plan D11), and every ratio is at most 0.995 (test:scripts wall 0.776, leg time 0.886, leg CPU 0.995). Still, the spec's MUST is not met as written, and no operator acceptance of the substitute machine is on record (`approvals.md` has none). I cannot get the T018/T021 machine here, so under the escalation rule this gap blocks until the operator rules on it. | One of these two. (a) The operator records in writing, through `record-gate.sh`, that a same-session, alternating, two-head comparison on one other machine satisfies SC-007 and FR-015 for this mission. (b) Repeat the T028 runs on the T018/T021 machine model. No code change is needed. |
| R1-02 | note | other | ci-perf | specs/028-hygiene-leg-cpu/tasks.md:226 | T030 is not ticked. It is designed to run last, after the phase's review commits, because it needs the orchestrator's relay of the two CI runs at the final head. Its local part is recorded (leg.json `final-head`, 576a4a73). I do not count it against this round. It is open work for the landing review. | Complete T030 after review (two CI runs, `sc003`, `ci[]`) and tick it before landing. |
| ARCH-001 | note | other | architecture | specs/028-hygiene-leg-cpu/evidence/leg.json:282-285 | (Andy, receipt 1) The leg.json final-head floor input is already outside its own validity condition, and later review commits will move the final head again. 25b3041f, cff72924 and this round's commit change files other than `evidence/leg.json` after 190aa1f4. The code is unchanged since 23989444. | (Andy) At T030, record the final-head local leg CPU at the head the CI runs use. Or have the planner state in tasks.md or leg.json that commits touching only `reviews/` and `evidence/` do not move the final head, and cite the last code commit. Re-measure if a fix round changes code. |
| ARCH-002 | note | other | architecture | specs/028-hygiene-leg-cpu/evidence/leg.json:494 | (Andy, receipt 1) SC-007 was measured on a different machine model from T018 and T021, which tasks.md T028 asks for. | (Andy) Reviewer Renata judges whether the disclosed deviation is acceptable. Judged in R1-01: blocking until the operator accepts it. |

Architecture receipt 1: 0 blocking, 0 operator_required, no overruled or remediate ids (`architecture-check.sh
phase-status 2` exit 0, ready true). There is no ARCH blocker to carry.

## Contract fidelity

- **Scope (FR-001, FR-002, SC-006, T029 diff check).** Every file in `git diff --name-only ef8cd2bf..HEAD` is
  `package.json`, one of the six split test files, one of the two new helper modules under
  `tooling/speckit/test/lib/`, or a record under `specs/028-hygiene-leg-cpu/`. Nothing changes under `scripts/`,
  `gates/` or `.github/`, and `pnpm-lock.yaml` is untouched. The `package.json` diff only adds the four new files to
  `test:scripts`, once each, after the file they split from. `test:story-flow`, `test:scripts:dormant`, the
  `node --test` flags and the hygiene `ciCommand` are unchanged (FR-013).
- **FR-014.** No directory suite changes, so these all stay where they were: the `plant-hygiene-node-test` anchor,
  the two `crate-names.mjs` anchor lines in `scripts/hygiene/hygiene.test.mjs`, `crate-names.test.mjs`, and every test
  that relies on a path-scoped exemption. No `EXCLUDED`, `ALLOW_LIST` or `RULE_EXCEPTIONS` entry names
  `tooling/speckit/test/`.
- **FR-012 / SC-005: tests unchanged.** I compared the bodies myself, independently of the inventory tool. I wrote a
  scratch extractor (outside the repository, not committed) that takes every top-level `test(...)` block from the two
  base files and from the six HEAD files.
  - `tdd-check`: 29 top-level blocks at base, 3 + 13 + 13 = 29 at HEAD.
  - `architecture-gates`: 46 at base, 29 + 10 + 7 = 46 at HEAD.
  - Every block is byte-identical by name. None is missing, extra or duplicated.
  - The three loop-generated tests (`tdd-check.test.mjs` base :129, :139, :432) are inside the non-test residue. A
    sorted-line comparison of that residue (base versus HEAD files plus the lib modules) differs only in import lines,
    `export` prefixes, `after(...)` cleanup per file, file header comments, and the two root paths.
  - The root paths are one directory deeper and resolve to the same targets. `lib/tdd-check-fixtures.mjs:11` changes
    `'../../..'` to `'../../../..'`, giving the repository root. `lib/architecture-gates-fixtures.mjs` changes
    `speckit = resolve(here, '../..')`, giving `tooling/speckit`.
  - No `describe`, `skip`, `only` or `todo` was added. The inventory tool's compare also reports identical, 1617 tests
    (see Checks).
- **Deletion control (FR-012).** `evidence/test-inventory-control.txt` records exit 1 that names the deleted test
  (expected 1617, actual 1616).
- **SC-002 (operator target 30 s, median of 5).** `evidence/phase-2-after.json` gives the slowest entry as
  `tdd-check-counted-exit.test.mjs` at 22.710 s (5 runs, range 20.706 to 24.577). My own 3 runs at the candidate on a
  4-CPU "@ 2.10GHz" machine are informational only, not a 5-run median:
  - `tdd-check-counted-exit` 25.05 / 25.13 / 26.09 s (median 25.13)
  - `tdd-check` median 24.06 s
  - `architecture-gates` median 20.73 s
  - `tdd-check-selection` median 18.53 s
  - `architecture-gates-scope-fold` median 14.98 s
  - `architecture-gates-units` median 14.38 s

  All six are under 30 s and every run exited 0.
- **SC-007.** The figures pass at ratio ≤ 1.05. On the machine, see R1-01.
- **Security lens.**
  - The moved helpers keep their explicit child environments: `storyEnv(...)` in `lib/tdd-check-fixtures.mjs:15, :74,
    :75`, and the module `env` in `lib/architecture-gates-fixtures.mjs:23, :62, :89, :109, :130`.
  - The spawn guard still scans the new modules: `story-test-exit.test.mjs:220` lists `tooling/speckit/test/lib/*.mjs`.
  - No exemption, allow-list entry, secret, pin, workflow or trigger changes. No merge gate's code changes.
  - The shared `temps` array is module state of the helper. Each test file registers its own `after` cleanup and runs
    in its own process under `node --test`, so no fixture outlives its file.
- **ci-perf lens.**
  - Required checks are unchanged: no test is dropped, skipped or made conditional. The test count is the same, and
    every new file is run exactly once (sync-check and `story-test-lists.test.mjs` pass).
  - The local pooled leg still proves all 30 plants, `plant-hygiene-node-test` included, which now runs stage 2
    `pnpm test:scripts` with the split files.
  - Run-duration sum versus wall: `test:scripts` CPU rises slightly (info ratio 1.017). This is the extra process start
    for four more files. Wall time drops 22 %.

## Test quality

The TDD exemption, kind `no-behaviour`, is justified. The phase adds, changes and removes no test body or assertion,
and no behaviour changes, so no red commit was possible. Every test passes before and after the move, and both the
inventory comparison and my block-by-block comparison prove the tests are the same. `tdd-check.json`, re-run at the
candidate cff72924, gives `status: exempt`, `problems: []`. The committed record had head 576a4a73, so I regenerated it
and it is committed with this round. There is no scaffold commit.

## Checks run

All checks ran at candidate cff729248a0419684ea5662f20ed965d964ca14b. The only difference in the working tree was the
regenerated `reviews/phase-2/tdd-check.json`, which changes the `head` field only.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 2` | exempt, no problems, exit 0 |
| `tooling/speckit/bin/architecture-check.sh phase-status 2` | exit 0, ready, 0 blocking |
| `node tooling/speckit/bin/sync-check.mjs` | in sync, exit 0 |
| `npm run hygiene` | 0 findings, exit 0 |
| `pnpm test:scripts` | 1617 tests, 1617 pass, 0 fail, 0 skipped, exit 0, real 95.4 s |
| `node scripts/test-inventory.mjs compare --expected specs/028-hygiene-leg-cpu/evidence/test-inventory-phase-1.txt` | identical, 1617 tests, exit 0 |
| `pnpm test:terminology` | 13 pass, 0 fail, exit 0 |
| `node scripts/gate-proof.mjs coverage` | coverage ok, exit 0 |
| `node --test` of each of the six split files alone, 3 rounds | all exit 0, times above |
| `node scripts/gate-proof.mjs leg --gate hygiene --jobs 4`, clean main checkout | proven (clean 0, planted 1), 31 runs, leg 207.7 s, run sum 642.1 s, user+sys 756.7 s, exit 0 |

For the leg, I parked `tdd-check.json` while it ran and restored it afterwards. An earlier attempt in a scratch
worktree with no installed dependencies exited 2 on every run. That was an environment fault of my own setup, not a
result, and I discarded it.

Not run: `entry-points.test.mjs` and `story-test-lists.test.mjs` on their own (both are part of the `test:scripts`
run above, which passed). I made no CI runs (T030 is not due, see R1-02).

## Earlier findings

None. This is round 1.
