# Plan: Exclude generated files from SonarCloud analysis

**Op**: [op.md](op.md) | **Spec**: [spec.md](spec.md) | **Class**: bounded-op | **Semver**: none |
**Areas**: security, ci-perf

## Summary

Red: a new test file `scripts/hygiene/sonar-exclusions.test.mjs` reads `.sonarcloud.properties`, matches the
`sonar.exclusions` patterns against an independently derived generated set and against every other file, and fails
because the entry does not exist yet. Green: add the entry and its comment to `.sonarcloud.properties` and import
the test from `scripts/hygiene/index.js`.

## Files to change

| Path | Change |
|---|---|
| `scripts/hygiene/sonar-exclusions.test.mjs` | New (red commit): the properties reader, the Sonar wildcard matcher, the generated set and the tests of op.md acceptance 1 to 7. |
| `.sonarcloud.properties` | Green commit: append a blank line, the comment and `sonar.exclusions=**/*.generated.ts,**/src/generated/**`. The existing six lines stay byte-for-byte. |
| `scripts/hygiene/index.js` | Green commit: add `void import('./sonar-exclusions.test.mjs');` after the last import line. |

Not changed: `scripts/typings.mjs`, `scripts/contract/**`, the generated files, `package.json` (`test:scripts`
already passes `scripts/hygiene` as a directory), `scripts/check-hygiene.mjs`, `scripts/hygiene/rules.mjs`,
`.github/`, `docs/`. Phase evidence the story scripts write under
`ops/019-sonar-generated-exclusions/reviews/phase-1/` is added by those scripts.

`scripts/hygiene/index.js` is not a test path in `story-config.yml`'s `test_pathspec`, so it goes in the green
commit, not the red one. On the red commit `entry-points.test.mjs` therefore also fails, naming the new file as not
imported by `scripts/hygiene/index.js`; that failure is expected and named in the red evidence.

## Approach

### The properties entry (`.sonarcloud.properties`)

Appended after the existing `sonar.cpd.exclusions` line, separated by a blank line, in the file's comment style
(`#`, lines at most 120 characters). The comment says, in substance:

- SonarCloud analyses no generated file: operator decision in #237 (triage 035, op 019). That removes them from
  issues, duplication and coverage.
- The files are checked by their own gates instead: `pnpm contract:check` regenerates and byte-compares
  `types.generated.ts` and `fixtures.generated.ts`; `pnpm manifest:check` runs `node scripts/typings.mjs --check`,
  which refuses a stale `elements.d.ts` and any foreign file under `packages/mission-shell/src/generated/`.
- `scripts/hygiene/sonar-exclusions.test.mjs` fails if a pattern matches a hand-written file or misses a generated
  one. Widening this list needs its own operator decision (#183).

Then the line `sonar.exclusions=**/*.generated.ts,**/src/generated/**` (no spaces, no line continuation).

### The test file (`scripts/hygiene/sonar-exclusions.test.mjs`)

Plain Node (`node:test`, `node:assert/strict`), no new dependency, no file writes. Header comment: op 019 / triage
035 / #237; what it checks; that the generated set is derived independently of the patterns. The header must not put
both the word "generated" and "do not edit" in its first 8 lines, or the marker scan would take the test file for a
generated file.

Parts, all in the one file so the red commit is tests only:

- **Properties reader.** `readProperties(text)` returns a list of `{ key, value, line, commentAbove }` entries for a
  Java-properties subset: `#` and `!` comment lines, blank lines, `key=value` or `key: value` with trimmed key and
  value, and `\` line continuation joined before parsing. `commentAbove` is the run of comment lines directly above
  the entry (no blank line between). Enough for this file; not a general parser.
- **Sonar wildcard matcher.** `sonarMatch(pattern, path)` on posix, repository-relative paths, with SonarQube's
  wildcard semantics: `**` is zero or more directories, `*` is zero or more characters other than `/`, `?` is one
  character other than `/`, everything else literal. Implement by converting to an anchored `RegExp` (`**/` to
  `(?:.*/)?`, a trailing `/**` to `/.*`, a lone `**` to `.*`, `*` to `[^/]*`, `?` to `[^/]`, other characters
  escaped). `excluded(path, patterns)` is true when any pattern matches.
- **The generated set.** The union, sorted and de-duplicated, of:
  1. declared outputs: `ELEMENTS_FILE` from `../typings.mjs` and `LAYOUT.types`, `LAYOUT.fixtures` from
     `../contract/common.mjs` (static imports; neither module runs anything on import);
  2. the marker scan: files listed by `git ls-files -co --exclude-standard -z` at the repository root (as in
     `crate-names.test.mjs`), that exist, with extension `.ts`, `.tsx`, `.js`, `.mjs`, `.cjs`, `.svelte` or `.rs`,
     and whose first 8 lines contain both `generated` and `do not edit`, case-insensitive.
- **Tests** (names close to these):
  1. `'the Sonar wildcard matcher follows SonarQube semantics'`: the examples of op.md acceptance 6, plus `?`.
     Passes on both commits.
  2. `'sonar.cpd.exclusions of 006 D3 is unchanged'`: the exact line appears exactly once. Passes on both commits.
  3. `'sonar.exclusions is exactly the two generated-file patterns'`: exactly one `sonar.exclusions` entry, value
     split on `,` and trimmed equals `['**/*.generated.ts', '**/src/generated/**']`. The failure message says the
     entry is missing when it is.
  4. `'the sonar.exclusions comment names #237 and the gates that check generated files'`: `commentAbove` contains
     `#237`, `contract:check` and `manifest:check`.
  5. `'every generated file matches sonar.exclusions'`: the set has at least the three files on main today, each
     exists, and each is excluded; the message lists every miss.
  6. `'no hand-written file matches sonar.exclusions'`: every listed file outside the generated set is not
     excluded; the message lists every match.
  7. `'mission 018 generated paths (#126) match sonar.exclusions'`: the two literal paths of op.md acceptance 5 are
     excluded.

Tests 3 to 7 fail on the red commit because there is no `sonar.exclusions` entry (tests 5 to 7 read the patterns
from the file, so with no entry nothing is excluded). If a pattern list is empty, tests 5 and 7 must fail, not pass
vacuously; test 6 may pass with an empty list.

## Test approach (red first)

1. **Red (T001, T002).** Commit the test file alone: `test(op-019): hold sonar.exclusions to the generated files`,
   signed off. Run `.specify/extensions/story/scripts/red.sh 1 phase`; expected `tests_only: true`, `red: true`,
   `recorded: true`. In `red-phase.log`: in `sonar-exclusions.test.mjs` exactly tests 3 to 7 fail, with the
   "missing entry" or "not excluded" messages, and tests 1 and 2 pass; `entry-points.test.mjs` fails naming
   `sonar-exclusions.test.mjs` as not imported by `scripts/hygiene/index.js` (expected, fixed in green). Any other
   failure is investigated; two hygiene tests known to fail in tdd-check worktrees on an unchanged base (#63, out of
   scope) are noted as such. The red evidence is the named failures in the log, not the exit code alone.
2. **Green (T003).** Edit `.sonarcloud.properties` and `scripts/hygiene/index.js` in one commit:
   `ci(sonar): exclude generated files from SonarCloud analysis (#237)`, signed off.
3. **Evidence (T004).** On the green commit, record (redacted, with red and green SHAs):
   `node --test scripts/hygiene/sonar-exclusions.test.mjs` (all pass), `pnpm test:scripts` with its `# tests`,
   `# pass`, `# fail` lines, `pnpm hygiene`, `pnpm contract:check`, `pnpm manifest:check`, `git diff <base>..HEAD --
   .sonarcloud.properties` (only added lines) and `git diff --stat <base>..HEAD` (only the three files above and the
   op directory). Optionally, as scratch checks not committed: a temporary hand-written
   `packages/mission-ui/src/generated/x.ts` makes test 6 fail naming it; a temporary `foo.gen.ts` with a generated
   header makes test 5 fail naming it; remove both before any commit. A failing run is recorded as failing, rerun
   once alone, and reported to the orchestrator.
4. **External evidence (T005).** Once the operator or orchestrator has opened the pull request, record the link to
   its SonarCloud analysis and whether the three generated files are absent from it. Until then the file says
   "not run: no pull request yet". Agents do not open, comment on or merge the pull request as part of this task.

## Constitution Check

| Principle | Check |
|---|---|
| I to VI | Not touched: no app, host, contract, UI, design-system or naming change. The contract files are only left out of Sonar's analysis. |
| VII. Public-repository hygiene | The test writes nothing and embeds no temporary path; evidence redacted; `pnpm hygiene` passes on the green commit. |
| VIII. Test-first, evidence-based acceptance | Red commit is the test file alone and fails for the named reason; green adds the entry; local runs recorded on a named commit; the SonarCloud result recorded as external, or as not run. No Rust, so no `tdd-exempt.md`. |
| IX. Independent review | Phase review by reviewer-renata, lenses security and ci-perf; the operator decides at the gates and merges (#237). |
| X. Signed-off, conventional commits | `test(op-019): ...`, `ci(sonar): ...`, `docs(op-019): ...`, each with `-s`. No CI check skipped. |
| Quality gates | No gate condition, threshold or profile changes. Only generated files leave the analysis, by operator decision; the test fails if a hand-written file is ever excluded. |

No new public surface and no open design decision: the op stays an op.
