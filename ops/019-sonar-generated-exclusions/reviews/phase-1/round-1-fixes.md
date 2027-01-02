# Phase 1, review round 1: fixes

Tested candidate: `22b66439850e7247aea98e01604ff94d68cf4047` (the fix commit). Red commit: `a506853584fccf5036961e126b59eda3ce88147a`
(`red.sh 1 fix-1`: `tests_only: true`, `red: true`, `recorded: true`, exit 1; `red-fix-1.log` shows only tests 2 and 3
of `sonar-exclusions.test.mjs` failing, with the key syntaxes the old reader misread).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed: `readProperties` now follows `java.util.Properties.load`. The key ends at the first unescaped `=`, `:` or whitespace. Whitespace and at most one `=`/`:` after it are skipped. Backslash escapes (`\uXXXX`, `\t`, `\n`, `\r`, `\f`, `\x`) in the key and the value are undone, and a bare key is an entry with an empty value. A second `sonar.exclusions` entry in any key syntax is therefore counted, and the pin (tests 5, 6) fails on it. | `a506853`: "the properties reader follows the Java-properties key rules" (15 key-syntax cases, including the whitespace separator and the escaped key) and "a second sonar.exclusions entry in any key syntax is counted" (the real file with `sonar.exclusions **/src/**`, `sonar\.exclusions=**/src/**` and a tab separator appended) | `scripts/hygiene/sonar-exclusions.test.mjs` (`unescapeProperty`, `readProperties`, the two new tests) |
| R1-02 | no change: this is a note, and the review accepted it. | none | none |
| R1-03 | deferred: a note, not blocking. T005 stays open until the pull request exists, as op.md and plan.md step 4 say. | none | `tasks.md` T005 |
| R1-04 | no change: this is a note. op.md "Settled here" approves this design. | none | none |

## Checks on the candidate

| Command | Result |
|---|---|
| `node --test scripts/hygiene/sonar-exclusions.test.mjs` | exit 0; 9 tests, 9 pass, 0 fail |
| `pnpm test:scripts` | exit 0; 1640 tests, 1640 pass, 0 fail |
| `pnpm hygiene` | exit 0; sync-check in sync, `hygiene: 0 finding(s)` |
| `pnpm contract:check` | exit 0; `contract gate: ok` |
| `pnpm manifest:check` | exit 0 |
| Appending `sonar.exclusions **/src/**`, `sonar\.exclusions=**/src/**` or a bare `sonar.exclusions` to `.sonarcloud.properties` in the working tree (restored with `git checkout`, never committed) | each one fails tests 5 and 6 (and test 8 for the `**/src/**` forms) |
| `.specify/extensions/story/scripts/tdd-check.sh 1` | not run here (it takes about an hour); the next review round runs it |
