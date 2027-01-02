---
phase: 1
round: 2
reviewer: reviewer-renata
verdict: approved
base: 559be1a061b156e223acf216c5a8a2e43e46089a
head: 98c3f48737c9befa677537b6d7201a227e5ea881
tdd_check: pass
lenses: [security]
---

# Phase 1 review, round 2

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R2-01 | note | other | security | ops/019-sonar-generated-exclusions/tasks.md (T005); evidence/sonarcloud.md | Carried from R1-03. T005 is still unticked, and op.md acceptance 9 (the SonarCloud analysis of the PR) is still "not run: no pull request yet". The operator-approved op.md and plan.md step 4 defer this evidence until the PR exists. It is not blocking in this round, and it is not a pass. | Record the SonarCloud link and its result once the PR exists, and tick T005, before the op lands. |
| R2-02 | note | security | security | scripts/hygiene/sonar-exclusions.test.mjs:134 | The guard pins only the `sonar.exclusions` key. Other Sonar keys that narrow the analysis would not fail any test. I checked this in a disposable worktree: appending `sonar.coverage.exclusions=**/src/**` or `sonar.inclusions=nothing/**` leaves all 9 tests green. op.md scopes the pin to `sonar.exclusions` ("Exact value", #183's guard), so this is not a defect of this op. It is recorded for the operator's awareness. | None for this op. Whether other scope keys need a guard is for the operator to decide (#183). |

## Contract fidelity

- FR-001 / acceptance 1, 2: `.sonarcloud.properties:9-15` is unchanged since round 1. The comment names #237, coverage, `pnpm contract:check`, `pnpm manifest:check`, the hygiene test and #183. The value is exactly `**/*.generated.ts,**/src/generated/**`.
- FR-002 / acceptance 7: `git diff 559be1a..HEAD -- .sonarcloud.properties` shows only added lines. The cpd line appears exactly once (test "sonar.cpd.exclusions of 006 D3 is unchanged").
- R1-01 fix: `readProperties` (`scripts/hygiene/sonar-exclusions.test.mjs:63-108`) and `unescapeProperty` (lines 42-55) now follow `java.util.Properties.load`:
  - line terminators are `\n`, `\r` and `\r\n`;
  - leading whitespace (space, tab, form feed) is stripped;
  - a comment line (`#` or `!`) never continues onto the next line;
  - a continuation is an odd number of trailing backslashes, and the next line's leading whitespace is dropped;
  - the key ends at the first unescaped `=`, `:` or whitespace, and whitespace plus at most one separator are skipped after it;
  - `\uXXXX` and the other escapes are undone in both the key and the value, and a malformed `\u` throws, as Java does.
- I challenged the gate at HEAD in a disposable worktree (removed; nothing committed). Each of these appended entries fails the pin (test 5) and the comment test (test 6):
  - `sonar.exclusions **/src/**` (whitespace separator);
  - `sonar\.exclusions=**/src/**`;
  - `sonar\u002eexclusions=**/src/**`;
  - a key split by a continuation (`so\` followed by `   nar.exclusions=**/src/**`);
  - a form-feed separator;
  - a second entry after CR-only line breaks;
  - a second entry after a comment line that ends in `\`;
  - `   sonar.exclusions   :   **/src/**`.

  The `**/src/**` forms also fail test 8, which names the hand-written files. A bare `sonar.exclusions` key and an exact duplicate of the entry fail tests 5 and 6. Extending the pinned value through a `\` continuation (`,\` then `**/src/**`) fails tests 5 and 8. The control (no change) passes 9/9.
- FR-003 / acceptance 3 to 6: the generated set still comes from the declared outputs and the marker scan (`generatedSet`, lines 166-170), never from the patterns. In the same worktree, a hand-written `packages/mission-ui/src/generated/x.ts` fails test 8, which names it. A `scripts/foo.gen.ts` with a generated header fails test 7, which names it.
- FR-004: `scripts/hygiene/index.js` imports the test file. `pnpm test:scripts` runs it, and the entry-point tests pass at HEAD.
- FR-005: since base, outside the review directory, the diff touches only `.sonarcloud.properties`, `scripts/hygiene/index.js`, `scripts/hygiene/sonar-exclusions.test.mjs` and `ops/019-sonar-generated-exclusions/` (tasks ticks and evidence). The fix round changed only the test file and the review evidence. No generator, workflow, gate condition or profile changed.
- Lenses: `review-plan.mjs phase 1` gives `security` only. It drops `ci-perf` because no phase path matches that area. Security:
  - no secrets;
  - the test runs `execFileSync('git', [...])` with no shell, writes nothing and embeds no path;
  - the committed logs contain no machine paths: they show `<tmp>`, and a grep for home, root and temporary paths finds nothing.

  The narrowing of what the gate analyses is the operator's decision (#237). The guard now reads the file as Sonar does (R2-02 notes the keys it does not cover).
- Tasks: T001 to T004 are ticked, and their work is present. T005 is open as the approved plan allows (R2-01).
- Architect Andy: `architecture-check.sh required` prints `{"applicable":false}`, so no receipt is bound.

## Test quality

- Fix red commit `a506853` adds tests only. It adds 41 lines to the test file: "the properties reader follows the Java-properties key rules" (15 key-syntax cases) and "a second sonar.exclusions entry in any key syntax is counted". `red-fix-1.log` and `check-red-fix-1.log` show exactly these two tests failing, for the intended reason. The old reader read `sonar.exclusions **/src/**`, the tab form and the bare key as no entry. It read `sonar\.exclusions=…` as the literal key `sonar\.exclusions`. Every other suite passes in that run.
- No test was weakened after either red commit:
  - `git diff a506853..HEAD` on the test file changes only the reader (lines 39-108). The test bodies and `KEY_SYNTAX_CASES` are untouched.
  - `git diff ce2b997..HEAD` adds the two tests and replaces the reader with a stricter one. It removes no test and no assertion.
- The assertions are unconditional, with no skip or only. The failure messages list every offender. Tests 7 and 9 guard against an empty pattern list.
- Spec scenarios 1 to 5 each have a test, and R1-01's key syntaxes now have their own. Scenario 6 is external evidence (R2-01). No scaffold commit.

## Checks run

Candidate `98c3f48737c9befa677537b6d7201a227e5ea881` (HEAD). Its code equals the fix-round head `125d3fb`: `git diff 125d3fb HEAD` outside `ops/019-sonar-generated-exclusions/reviews` is empty.

| Command | Candidate | Result |
|---|---|---|
| `node --test scripts/hygiene/sonar-exclusions.test.mjs` | 98c3f48 | exit 0; 9 tests, 9 pass, 0 fail |
| `pnpm test:scripts` | 98c3f48 | exit 0; 1640 tests, 1640 pass, 0 fail |
| `pnpm hygiene` | 98c3f48 | exit 0; sync-check in sync, `hygiene: 0 finding(s)` |
| `pnpm contract:check` | 98c3f48 | exit 0; `contract gate: ok` |
| `pnpm manifest:check` | 98c3f48 | exit 0 |
| `.specify/extensions/story/scripts/tdd-check.sh 1` (committed `tdd-check.json`) | 125d3fb (same code as 98c3f48) | status `pass`; red `phase` exit 1, red `fix-1` exit 1, final tests on base exit 1, `head_exit` 0, no problems; `tooling_tree` fd4f8b9 equals `HEAD:tooling/speckit/bin` |
| Boundary cases in a disposable worktree (Contract fidelity) | 98c3f48 | run; worktree removed, nothing committed |
| SonarCloud analysis of the PR (acceptance 9) | — | not run: no pull request exists |
| CI on the PR | — | not run: no pull request exists |

I did not rerun `tdd-check.sh` in this round. The committed `tdd-check.json` records head `125d3fb`, not HEAD. HEAD `98c3f48` is the commit that records that check, and it changes only files under `reviews/phase-1/`. So the check ran on the code under review, with the same committed tooling tree. This is the same same-code rule that `units.sh` and `verdict.sh` apply. I read its four logs:
- `check-head.log`: every suite reports `# fail 0`.
- `check-red-phase.log`: the round-1 red failures (tests 3, 4, 5 and 7, and the two `index.js` import tests).
- `check-red-fix-1.log`: tests 2 and 3 only.
- `check-final-tests-on-base.log`: the final tests fail on base (tests 5, 6, 7 and 9, and the `index.js` import tests).

## Earlier findings

- R1-01 (blocking): resolved.
  - The reader now follows the Java-properties key rules (Contract fidelity).
  - The fix came with a red test: `red-commits` has `fix-1 a506853`, and `tdd-check.json` lists it with exit 1.
  - Both forms named in R1-01 (the whitespace separator and the escaped key) now fail tests 5, 6 and 8 when appended to the real file. I reproduced this in my own worktree, together with the `\u002e`, continuation-split, form-feed and CR-only forms.
- R1-02, R1-03, R1-04 (notes): unchanged, as the fix note says. R1-03 is carried as R2-01.
