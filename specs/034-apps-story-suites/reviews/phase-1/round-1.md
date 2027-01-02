---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: approved
base: 0f4bddd364fdab023ab0cef37730b97b3787fdc1
head: ce32173d1b7ec92a6093a78cd87c7e3fa3f6cb5f
tdd_check: pass
lenses: [security]
architecture_receipt: architecture-1.json
architecture_digest: sha256:038766f7bf229b0fbbe52ed4717f87ccfc5e62986e5640e09196b65734166a2c
---

# Phase 1 review, round 1

Change class `governance-security`; `review-plan.mjs phase 1` lists the lenses `[security]` (approved areas
`ci-perf` and `docs-hygiene` dropped by their area paths; no stack lens). Change under review:
`git diff 0f4bddd3..ce32173d`.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | note | contract-fidelity | security | tooling/speckit/bin/story-ts-map.mjs:189-198 | The move is not byte-identical for two degenerate reports that real vitest never writes. My differential of the old inline `vitestTool` (from base) against the new one on 12 recorded cases, each as `logic` and as a browser tool, gave identical records and log lines for 10 cases. The two that differ are a report that is the JSON `null` and one that is a JSON number. For `null` the old code threw a TypeError: the mission-shell suite still came out 2 (no result file), but the gates tool's `node -e` exited 1 and `gates_tool` kept that 1 (story-test.sh `(( gexit == 0 \|\| gexit == 1 ))`). For a number the old code logged "no tests ran" and an unhandled entry. The new code gives 2 with "no readable vitest JSON report" in both cases. Exits do not change apart from the gates `null` case, which moves from 1 to 2 (fail-closed). | None required. Optionally mention the gates fail-closed correction in phase 3's notes when the module is extended. |
| ARCH-001 | note | scope | architecture | tooling/speckit/bin/story-test.sh:566-571, 612, 898, 935 | (Andy) The phase moves the whole shared vitest classification (`vitestTool`, `browserRun`) into story-ts-map.mjs and runs the gates and mission-ui mappers as ES modules. That goes beyond the letter of T005/T006, and the SC-003 differential in notes.md covers mission-shell only. | (Andy) The reviewer confirms the wider move is acceptable. Confirmed: plan D3 calls for one shared mapping, the gates and mission-ui heredocs now call only `vitestTool`/`browserRun`/`fs`/`path`, which the prelude imports, the existing stub fixtures in story-test-exit pass, and my differential (R1-01) shows parity apart from the degenerate cases. |
| ARCH-002 | note | contract-fidelity | architecture | tooling/speckit/bin/story-suites.mjs:590-618 | (Andy) `countBase`'s `moduleRed` ignores `logic.problems`. That keeps counting unchanged, but nothing says so, and later vitest tools could copy the svelte-check refusal by analogy. | (Andy) When phase 3 or phase 6 implements D10, state that vitest `problems` entries are informational and cause no `moduleRed` refusal, and pin that with a counted-exit case. |

No blocking findings. Andy's receipt has 0 blocking findings and none overruled.

## Contract fidelity

- **FR-013 / US5 1-4, data-model "Problem entry":** `vitestRecord` (story-ts-map.mjs:175-316) records exactly the
  closed list: `could not start: vitest is not installed` (codeArg `none`), `no report` (no file), `report could not be
  parsed` (unreadable JSON, or JSON that is not an object), `no tests ran` (numTotalTests not > 0) and `tool exit <code>`
  (any code other than 0 or 1, appended after the others). A failed assertion, a file-level or module error, a
  resolution error, an unhandled error and a missing reporter record add no entry. `mapVitest` writes `problems` only
  when it is non-empty (L533-537). Exits are unchanged under rule `014`: a failed test with tool exit 3 stays 1 and
  records `tool exit 3`, as the 014 data-model amendment says.
- **Only `logic` gets problems:** `browserRun` copies only exit/cause/unhandled/files/outside (L398-401), and the gates
  mapper takes only `tool`. The gates and browser records are therefore unchanged, consistent with FR-013's tool list
  at this phase.
- **svelte-check unchanged (US5-4, plan D3):** the logic moved over line for line. The old `file === null ||
  !file.startsWith(testPrefix)` is now `!underRoots(file, [msRel/test])`, which is equivalent, including for null.
  The five strings and `SVELTE_CHECK_PROBLEMS` are pinned.
- **Sequencing guards:** `mapVitest` refuses any rule other than `014`, and `mapTypecheck` refuses any tool other
  than `svelte-check` (L533, L549). Phase 3 cannot inherit a silently accepted `034`/`tsc` path.
- **Runner wiring (T006):** `MS_MAP` is now `missionShell(process.argv.slice(1))`. The prelude imports the module
  from `$here` through `STORY_TS_MAP`, which is set explicitly on each `node` invocation, so the judged tree cannot
  redirect it. The header's result-file paragraph documents `logic.problems` (story-test.sh:133-138).
- **T007:** the dated amendment is in specs/014-story-test-ts-suites/data-model.md:52-57, and its wording matches
  the implementation. sync-check is green, and the timing is recorded in notes.md.
- **T001:** notes.md records the precondition checks and the `STORY_TEST_BROWSER_SKIPPED` record. This phase does
  not touch that variable.
- **Tasks:** T001-T007 are all ticked, and their work is present. The only file changed outside
  `tooling/speckit/` and `package.json` is 014's data model, which T007 calls for.
- **Security lens:** no secret, workflow, trigger, permission, dependency or pin changed. The new module reads only
  the files named in its arguments. No absolute paths appear in the code, the tests or the committed evidence (git
  grep for home, root and temporary prefixes: none). The new dynamic import loads the runner's own sibling file, and
  its path comes from the runner, not from the worktree under test. Nothing changes what may merge.
- **Constitution:** VII (hygiene green; evidence redacted), VIII (red commit 48ef4126 alone, tests only; green
  after), X (all six commits since base are signed off and use conventional subjects). I-VI do not apply: no
  screen, host, contract or UI change.

## Test quality

- The red commit 48ef4126 touches only `tooling/speckit/test/`. I reproduced the red run and the final tests on
  base, both at exit 1. The causes match notes.md: the module is absent, which fails a `load()` assertion rather
  than raising module-not-found, and `tools.logic.problems` is missing in the three story-test-exit cases.
- Tests changed after the red commit: there is one edit (story-ts-map.test.mjs:103-108). In its original form, the
  missing-package case used a report with zero tests, which is itself an FR-013 cause. The replacement puts the
  case next to a passing file and asserts the whole record with `deepEqual`. It is stricter, and commit 85726a5f
  gives the reason.
- Every test asserts observable records or log lines, and each one can fail. None has a conditional assertion, a
  `skip`/`only`, a snapshot or a mock. Coverage: each FR-013 string is pinned on a recorded case (story-ts-map),
  and so are the no-problem cases (assertion failure, module error, missing package, unhandled error, no reporter
  record, outside file). Two causes at once give two entries, and the five svelte-check strings are pinned. The
  runner end to end covers zero tests, no report and tool exit 3 through the stub vitest (story-test-exit:644-673).
  Together these cover US5 acceptance scenarios 1-4 for mission-shell. The new suites' part of scenario 2 arrives
  with phases 3 and 4.
- No scaffold commit.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (the recorded `tdd-check.json` had head 85726a5f, not HEAD) | ce32173d | `status: pass`: red 48ef4126 exit 1, final tests on base exit 1 (counted 1), head exit 0 (node, contract, cargo, mission-shell each 0). A first attempt was stopped by the session's 30-minute background limit before its head run; I discarded its partial logs and removed its worktree. This is the complete rerun, and its logs and `tdd-check.json` are committed with this round. |
| `node --test tooling/speckit/test/story-ts-map.test.mjs tooling/speckit/test/story-test-exit.test.mjs tooling/speckit/test/story-test-lists.test.mjs` | ce32173d | exit 0, 258/258 pass, 0 skipped |
| `pnpm test:scripts` | ce32173d | exit 0, 1948/1948 pass, 0 skipped/todo/cancelled, 162 s wall |
| `npm run hygiene` (sync-check and check-hygiene) | ce32173d | exit 0, 0 findings, copies in sync |
| `npx eslint --max-warnings 0` on story-ts-map.mjs and the three test files | ce32173d | exit 0 |
| `bash -n tooling/speckit/bin/story-test.sh` | ce32173d | exit 0 |
| `shellcheck tooling/speckit/bin/story-test.sh` | - | not run: shellcheck is not installed here (it is not a gate named for this change) |
| `tooling/speckit/bin/architecture-check.sh phase-status 1` | ce32173d | exit 0, ready, 0 blocking, digest as in the frontmatter |
| Differential probe, old inline `vitestTool` (base) against new `vitestTool`, 12 cases × {logic, browser}, in a disposable scratch directory, not committed | ce32173d | 20 of 24 identical; 4 differ only on JSON `null`/number reports (R1-01) |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | - | not run separately: no Rust file changed; the cargo suite ran inside the tdd-check head run (exit 0) |

The checks ran in the main checkout at ce32173d. During the runs, the only uncommitted changes were the tdd-check
evidence files under `reviews/phase-1/`, which hold no code.

## Earlier findings

None. This is round 1.
