# Phase 2, round 4 fixes

Tested candidate: 85cc09f7 (`fix(028-hygiene-leg-cpu): clear SonarCloud gating issues without behaviour change`).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R4-01 | fixed | none: no behaviour change (see below) | scripts/hygiene/equivalence-fixtures.mjs:306 to :313 (comparator at :309 to :313); scripts/hygiene/equivalence.mjs:30, :32, :94; tooling/speckit/test/lib/architecture-gates-fixtures.mjs:23, :66 to :70, :111; tooling/speckit/test/lib/tdd-check-fixtures.mjs:15, :74, :75 (85cc09f7) |
| ARCH-004 | deferred: covered by the T030 recording at the new final head | n/a | specs/028-hygiene-leg-cpu/evidence/leg.json (not edited in this step) |
| ARCH-005 | note, no change | n/a | n/a |
| R4-02 | note, no change | n/a | n/a |
| R4-03 | note, no change | n/a | n/a |

## R4-01, issue by issue

| Rule | Where | How it was resolved |
|---|---|---|
| S2871 | scripts/hygiene/equivalence-fixtures.mjs:306 | Code fix. `.sort()` becomes `.sort(byCodeUnit)`. The new `byCodeUnit` (same file, :309 to :313, with its doc comment) returns -1, 1 or 0 from `<` and `>` on strings, which compare UTF-16 code units. That is the order plain `.sort()` uses on strings, so the order stays byte-identical. It does not use `localeCompare`. |
| S3403 | tooling/speckit/test/lib/architecture-gates-fixtures.mjs:68 | Code fix. `lensFile` takes `opts = {}` and computes `const reviewer = opts.reviewer === undefined ? 'architect-andy' : opts.reviewer;`. A destructuring default replaces only `undefined`, so this is the same rule written out. An explicit `reviewer: null` (architecture-gates.test.mjs:43) still leaves `reviewer` null and skips the field. The `reviewer !== null` check is unchanged. |
| S4790 | scripts/hygiene/equivalence.mjs:94 | NOSONAR marker. `gitBlob` computes a git blob object id, which is SHA-1 by definition. It is not a security use. |
| S4036 | scripts/hygiene/equivalence.mjs:30, :32; tooling/speckit/test/lib/architecture-gates-fixtures.mjs:23, :111 (was :109); tooling/speckit/test/lib/tdd-check-fixtures.mjs:15, :74, :75 | NOSONAR markers. These lines spawn `git` and `bash` from PATH in tooling and test code. The marker uses the same wording as the existing ones at scripts/hygiene/fixture-repo.mjs:14 and scripts/hygiene/equivalence.mjs:69, :88. |

### Every NOSONAR marker added in this round

| File | Line | Rule | Reason (as written) |
|---|---|---|---|
| scripts/hygiene/equivalence.mjs | 30 | S4036 | PATH trusted as for node |
| scripts/hygiene/equivalence.mjs | 32 | S4036 | PATH trusted as for node |
| scripts/hygiene/equivalence.mjs | 94 | S4790 | git blob object id is SHA-1 by definition; not a security use |
| tooling/speckit/test/lib/architecture-gates-fixtures.mjs | 23 | S4036 | PATH trusted as for node; test-only |
| tooling/speckit/test/lib/architecture-gates-fixtures.mjs | 111 | S4036 | PATH trusted as for node; test-only |
| tooling/speckit/test/lib/tdd-check-fixtures.mjs | 15 | S4036 | PATH trusted as for node; test-only |
| tooling/speckit/test/lib/tdd-check-fixtures.mjs | 74 | S4036 | PATH trusted as for node; test-only |
| tooling/speckit/test/lib/tdd-check-fixtures.mjs | 75 | S4036 | PATH trusted as for node; test-only |

No Sonar configuration, `ci.yml`, rule, plant, hygiene exception or supply-chain exception changed. No SonarCloud state
was changed. Whether the quality gate is `OK` can only be seen after the operator pushes and SonarCloud analyses the
new head.

## Behaviour

The fix changes no behaviour, so it has no `fix-4` red entry. The comparator gives the same order as the default sort.
The reviewer default is the same rule written out, including for an explicit null. The markers are comments. No test
can fail at the old code and pass at the new one, so a red commit is impossible. No assertion, test name or test body
changed (R4-02's S2699 tests were not touched).

## Checks at 85cc09f7

| Command | Result |
|---|---|
| `node scripts/check-hygiene.mjs` | 0 findings, exit 0, the same as before the change |
| `pnpm lint` | exit 0 |
| `node --test scripts/hygiene/equivalence-fixtures.test.mjs scripts/hygiene/equivalence.test.mjs` | 18 tests, 18 pass |
| `pnpm test:scripts` | 1617 tests, 1617 pass, 0 fail, 0 skipped, exit 0 |
| `node scripts/test-inventory.mjs compare --expected specs/028-hygiene-leg-cpu/evidence/test-inventory-phase-1.txt` | identical, 1617 tests, exit 0 |
| `node scripts/hygiene/equivalence.mjs compare --baseline 31f51699 --evidence <evidence>` | 175 cases compared, 0 differences, exit 0. The rewritten evidence file was the same as the committed one except for `head`, and the sections that were added by the control run and the diff check. It was restored to the committed version, not committed. |
| `node scripts/hygiene/equivalence.mjs compare --baseline 31f51699 --control private-host` | exit 1, control detected (11 differences, first at `plant:10:[private-host] plant-hygiene-host.txt`, mode default), the same first difference as the committed evidence |

## Not done in this step

- ARCH-004 is deferred to the T030 recording. This code fix moves the final head to 85cc09f7, so recording `ci[]` and
  `sc003` for 2619ef86 now would describe a superseded head again. T030 is recorded once CI and SonarCloud have run at
  the new head: two `Gate: proof (hygiene)` runs, the `local[]` final-head CPU, `ci[]` and `sc003`. That recording
  covers ARCH-004. `evidence/leg.json` and `tasks.md` were not edited.
