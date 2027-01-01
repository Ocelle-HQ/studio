# Tasks: Exclude generated files from SonarCloud analysis

**Input**: [op.md](op.md), [spec.md](spec.md), [plan.md](plan.md)

**Tests**: required. Class `bounded-op`. The red test is a Node test file (`*.test.mjs`), so the red commit is
tests-only and no `tdd-exempt.md` is needed (no Rust).

## Format: `[ID] [P?] [Story] Description`. Each task gives its prerequisites and the exact paths it touches.

## Phase 1: Exclude generated files from SonarCloud analysis

**Goal**: `.sonarcloud.properties` excludes every generated file and no hand-written file from SonarCloud analysis;
the `sonar.cpd.exclusions` entry of 006 D3 is unchanged; a hygiene test holds the patterns to the generated set
(US1, FR-001 to FR-005).

**Independent test**: `node --test scripts/hygiene/sonar-exclusions.test.mjs` passes on the green commit, and its
tests 3 to 7 fail on the red commit (plan.md, "Test approach").

### Tests (red) for User Story 1

- [X] T001 [US1] Add `scripts/hygiene/sonar-exclusions.test.mjs` as plan.md "The test file" describes: header
  comment (without both "generated" and "do not edit" in its first 8 lines), `readProperties`, `sonarMatch` and
  `excluded`, the generated set (declared outputs imported from `scripts/typings.mjs` and
  `scripts/contract/common.mjs`, plus the header marker scan over `git ls-files -co --exclude-standard -z`), and the
  seven tests. Do not change `.sonarcloud.properties`, `scripts/hygiene/index.js` or any other file.
  Prerequisites: none.
  Adds: `scripts/hygiene/sonar-exclusions.test.mjs`.
- [X] T002 [US1] Commit T001 alone (`test(op-019): hold sonar.exclusions to the generated files`, signed off). Run
  `.specify/extensions/story/scripts/red.sh 1 phase`. Expected: `tests_only: true`, `red: true`, `recorded: true`;
  `red-phase.log` shows tests 3 to 7 of `sonar-exclusions.test.mjs` failing with the missing-entry or not-excluded
  messages, tests 1 and 2 passing, and `entry-points.test.mjs` failing only for the new file's missing import. If the
  log does not show that, fix the test, amend this red commit and run `red.sh` again. Keep the redacted output of
  `node --test scripts/hygiene/sonar-exclusions.test.mjs` on this commit for T004.
  Prerequisites: T001.
  Adds (written by `red.sh`): `ops/019-sonar-generated-exclusions/reviews/phase-1/red-phase.log`,
  `ops/019-sonar-generated-exclusions/reviews/phase-1/red-commits`.

### Implementation for User Story 1

- [X] T003 [US1] In `.sonarcloud.properties`, append a blank line, the comment of plan.md "The properties entry"
  (reason and #237, coverage included; `contract:check` and `manifest:check` as the gates; the hygiene test; widening
  needs its own decision, #183) and `sonar.exclusions=**/*.generated.ts,**/src/generated/**`; leave the existing
  lines byte-for-byte. In `scripts/hygiene/index.js`, add `void import('./sonar-exclusions.test.mjs');` after the
  last import line. Change nothing else. Commit
  `ci(sonar): exclude generated files from SonarCloud analysis (#237)`, signed off.
  Prerequisites: T002.
  Modifies: `.sonarcloud.properties`, `scripts/hygiene/index.js`.

### Evidence

- [X] T004 [US1] On the green commit, run the commands of plan.md "Test approach", step 3:
  `node --test scripts/hygiene/sonar-exclusions.test.mjs`, `pnpm test:scripts` with its counts, `pnpm hygiene`,
  `pnpm contract:check`, `pnpm manifest:check`, `git diff <base>..HEAD -- .sonarcloud.properties` (added lines only)
  and `git diff --stat <base>..HEAD` (only `.sonarcloud.properties`, `scripts/hygiene/index.js`,
  `scripts/hygiene/sonar-exclusions.test.mjs` and `ops/019-sonar-generated-exclusions/`). Write the commands, the
  red and green SHAs, the T002 red output and the results, redacted with
  `tooling/speckit/bin/redact-sandbox-paths.sh`. Any scratch file is removed and never committed. A failing run is
  recorded as failing, rerun once alone, and reported to the orchestrator. Commit
  `docs(op-019): record test evidence`, signed off.
  Prerequisites: T003.
  Adds: `ops/019-sonar-generated-exclusions/evidence/test-scripts.md`.
- [X] T005 [US1] Record the external SonarCloud evidence (plan.md "Test approach", step 4): when the pull request
  exists, its SonarCloud analysis link and whether `types.generated.ts`, `fixtures.generated.ts` and `elements.d.ts`
  are absent from it; until then, "not run: no pull request yet". Read-only: no GitHub or SonarCloud state is
  changed. Commit `docs(op-019): record SonarCloud evidence`, signed off.
  Prerequisites: T003.
  Adds: `ops/019-sonar-generated-exclusions/evidence/sonarcloud.md`.

## Dependencies

T001 → T002 → T003 → T004; T003 → T005. T004 and T005 touch different files, but T005 may have to wait for the pull
request; nothing else runs in parallel: the entry only follows a recorded red commit.
