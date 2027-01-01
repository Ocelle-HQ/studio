---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 559be1a061b156e223acf216c5a8a2e43e46089a
head: 9628b3cf341a4c5888e834c70e7cf98a9f281819
tdd_check: pass
lenses: [security]
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | security | security | scripts/hygiene/sonar-exclusions.test.mjs:60 | `readProperties` only recognises a key that ends at `=` or `:` and contains no escape (`/^\s*([^=:\s]+)\s*[=:]\s*(.*)$/`). The Java-properties format also ends a key at whitespace and drops backslash escapes inside it. So `sonar.exclusions **/src/**` and `sonar\.exclusions=**/src/**` both set a second `sonar.exclusions` key, and the last value wins. I checked this in a disposable worktree at HEAD: appending either line to `.sonarcloud.properties` leaves all 7 tests green (`# fail 0`). A Java-properties reader would then exclude every file under any `src/` directory from Sonar. The check is weaker than the rule it claims to enforce: op.md acceptance 1 ("exactly one `sonar.exclusions` key") and op.md "Exact value" ("a later widening fails the test", the #183 guard). The phase narrows what the merge gate analyses, so this guard is the security control. | Make the key detection follow the Java-properties rules: the key ends at the first unescaped `=`, `:` or whitespace, and backslash escapes in the key are undone before the comparison. Alternatively, add a test that fails when any non-comment logical line has an unescaped key of `sonar.exclusions` other than the pinned entry. Cover both forms (a whitespace separator and an escaped key) with test cases that are committed red first (a `fix-1` red commit) and fail on the current reader. |
| R1-02 | note | contract-fidelity | security | scripts/hygiene/sonar-exclusions.test.mjs:107-115 | This departs from plan.md, which asks for a static import of `ELEMENTS_FILE`. The test reads the `GENERATED_DIR` and `ELEMENTS_FILE` literals from the source of `scripts/typings.mjs` instead. The reason holds: `scripts/typings.mjs:22` imports `typescript`, which the hygiene job does not install. The test fails by name if those constants stop being literals, and evidence/test-scripts.md declares the deviation. Accepted. | None. |
| R1-03 | note | other | security | ops/019-sonar-generated-exclusions/tasks.md (T005); evidence/sonarcloud.md | T005 is unticked and op.md acceptance 9 (the SonarCloud analysis of the PR) is recorded as "not run: no pull request yet". The operator-approved op.md and plan.md (step 4) put off this external evidence until the PR exists, so it is not counted as a blocking gap in this round. It is not a pass. | Record the SonarCloud link and the result once the PR exists, and tick T005, before the op lands. |
| R1-04 | note | security | security | scripts/hygiene/sonar-exclusions.test.mjs:117-127 | The header-marker scan feeds the generated set, so a code file that carries a "generated" / "do not edit" header counts as generated. A hand-written file with such a header under a matched path would therefore leave Sonar without a failing test. op.md "Settled here" approved this design, so this is recorded for the operator's awareness and not as a defect. | None required. |

## Contract fidelity

- FR-001 / acceptance 1, 2: `.sonarcloud.properties:9-14` adds the comment and `.sonarcloud.properties:15` adds `sonar.exclusions=**/*.generated.ts,**/src/generated/**`. The comment names #237, coverage, `pnpm contract:check`, `pnpm manifest:check`, the test and #183. The value is exactly as planned. Tests 3 and 4 hold it, but the properties reader is weaker than the file format (R1-01).
- FR-002 / acceptance 7: `git diff 559be1a..HEAD -- .sonarcloud.properties` shows only added lines. The cpd line is unchanged, and test 2 checks that it appears exactly once.
- FR-003 / acceptance 3 to 6: the generated set comes from the declared outputs (`LAYOUT` imported, `ELEMENTS_FILE` read from the source, R1-02) and from the marker scan. It is never derived from the patterns (`generatedSet`, lines 123-127). I challenged the gate in a disposable worktree (never committed):
  - a widened value (`,**/*.ts`) fails tests 3 and 6;
  - a widening through `\` continuation fails test 3;
  - a second `sonar.exclusions:` entry fails tests 3, 4 and 6;
  - swapped order fails test 3;
  - a hand-written `packages/mission-ui/src/x.generated.ts` fails test 6;
  - a hand-written `docs/src/generated/y.md` fails test 6;
  - a whitespace-separated key or an escaped key passes every test, which is R1-01.
- The matcher (lines 70-84) follows the documented Sonar wildcard semantics. Test 1 covers `**`, `*`, `?` and literal `.`.
- FR-004: `scripts/hygiene/index.js:22` imports the new file, and `entry-points.test.mjs` and `hygiene.test.mjs` test 69 pass at HEAD.
- FR-005: the diff since base touches only `.sonarcloud.properties`, `scripts/hygiene/index.js`, `scripts/hygiene/sonar-exclusions.test.mjs` and `ops/019-sonar-generated-exclusions/`. No gate condition, threshold, profile, workflow or generator changed.
- Lenses: `review-plan.mjs phase 1` gives `security` only. It drops `ci-perf` because no phase path matches that area's paths. Security: no secrets, the test does no shell interpolation (`execFileSync('git', [...])`), it writes no files and embeds no paths, and the logs contain no machine paths. The narrowing of what the gate analyses is the operator's decision in #237. The guard that keeps it narrow has the gap in R1-01.
- Tasks: T001 to T004 are ticked and their work is present. T005 is open (R1-03).

## Test quality

- Red commit `ce2b997` adds only the test file. In `red-phase.log`, tests 3, 4, 5 and 7 fail for the intended reasons ("has no sonar.exclusions entry", "found 0", "no sonar.exclusions patterns"). Tests 1, 2 and 6 pass; plan.md allows test 6 to pass with an empty list. The only other failures are `entry-points.test.mjs` test 1 and `hygiene.test.mjs` test 69, which name the missing `index.js` import that the green commit fixes.
- `git diff ce2b997..HEAD -- scripts/hygiene/sonar-exclusions.test.mjs` is empty, so no test was weakened after red.
- The assertions are unconditional, there is no skip or only, and the failure messages list every offender. Tests 5 and 7 guard against an empty pattern list, so they cannot pass vacuously.
- Acceptance scenarios 1 to 5 of the spec each have a test. Scenario 6 is external evidence (R1-03). The gap is in the parser's coverage of the file format (R1-01): the test has no case for alternative key syntaxes.
- No scaffold commit.

## Checks run

All runs are on candidate `9628b3cf341a4c5888e834c70e7cf98a9f281819`. Its code equals `ae437d2`: `git diff ae437d2 HEAD` outside the review directory is empty.

| Command | Result |
|---|---|
| `node --test scripts/hygiene/sonar-exclusions.test.mjs` | exit 0; 7 tests, 7 pass, 0 fail |
| `pnpm test:scripts` | exit 0; 1638 tests, 1638 pass, 0 fail |
| `pnpm hygiene` | exit 0; sync-check in sync, `hygiene: 0 finding(s)` |
| `pnpm contract:check` | exit 0; `contract gate: ok` |
| `pnpm manifest:check` | exit 0; `manifest gate: ok`, 6 pass, 0 fail |
| `.specify/extensions/story/scripts/tdd-check.sh 1` | status `pass`, head `9628b3c`, `head_exit` 0, red exit 1, final tests on base exit 1, no problems |
| Boundary cases in a disposable worktree (Contract fidelity) | run; the worktree was removed and nothing was committed |
| SonarCloud analysis of the PR (acceptance 9) | not run: no pull request exists |
| CI on the PR | not run: no pull request exists |

About the `tdd-check.sh` rerun: the committed `tdd-check.json` recorded head `ae437d2`, not HEAD, so I reran the check. While it was running, I restored `check-red-phase.log` and `check-final-tests-on-base.log` to their committed content from the earlier run on the same code, thinking my run had stopped. So this commit updates `tdd-check.json` and `check-head.log` from my run. The other two logs are the earlier run's, on identical code and tests. Exit codes are as recorded in `tdd-check.json`.

## Earlier findings

None: this is round 1.
