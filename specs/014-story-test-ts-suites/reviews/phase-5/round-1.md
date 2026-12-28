---
phase: 5
round: 1
reviewer: reviewer-renata
verdict: approved
base: 9ea1bf18f11d98a36ea6a6a481248762b3fc66d0
head: ba1d6e5a78ceb1914a3871b9c5c61f9830119be9
tdd_check: pass
lenses: [security, ci-perf, docs-hygiene]
---

# Phase 5 review, round 1

Change under review: `9ea1bf1..ba1d6e5`. Red `86b6274` (tests only), green `be8aa62` (feat), `e1da5c2` (fix),
`7c416ca` (docs), and `ba1d6e5`, which adds only the tdd-check evidence (four files under `reviews/phase-5/`). The
tested candidate is the code of `7c416ca`. It is the same code as HEAD `ba1d6e5`: `story_same_code` holds, and the
only diff between the two is under `reviews/`. I ran every check below at HEAD `ba1d6e5`. Architect Andy does not
apply (`architecture-check.sh required` prints `{"applicable":false}`).

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | note | specs/014-story-test-ts-suites/data-model.md ("Run result file", mission-shell `tools`); tooling/speckit/bin/story-test.sh:664-667; tooling/speckit/bin/story-suites.mjs:382 | Implementer choice 1. `tools.svelte_check.problems[]` is not in data-model.md, but `moduleRed` depends on it. It refuses svelte-check when a tool-level problem exists (no `COMPLETED`, count mismatch, unparsable line, odd exit). Without the field, a tool-level 2 next to an accepted TS2307 would be accepted. The field fails closed. It was designed in the red commit (`story-suites.test.mjs` "refuses a tool-level problem", `story-test-exit.test.mjs` "a svelte-check problem at tool level is recorded in problems"). The design text is behind the code; the code is not weaker than the design. | At landing, add `problems[]` (written only when non-empty, and any entry makes the tool 2) to data-model.md's `svelte_check` entry, with the `unattributed` wording item already queued. |
| R1-02 | note | specs/014-story-test-ts-suites/contracts/story-suites.md:41-42; plan.md:617,624; tooling/speckit/extensions/story/scripts/tdd-check.sh:213-226 | Implementer choice 3. The contract and plan give `existsAt(sha, path)` backed by `git cat-file -e`. The implementation passes a role (`base`/`head`/`scaffold`) and binds the role to the commit in `tdd-check.sh`. It requires `git cat-file -t` to give `blob`. That is stricter for "present at HEAD": a tree or gitlink at a candidate path does not count. For "absent at base" it matches resolution semantics: a directory at the as-written path is not an importable file, and its `/index.ts` is a separate candidate that is checked. The path guard refuses absolute paths, `..` segments and non-hex shas, and the sha prefix rules out option injection. A symlink entry is a blob too, so it counts as present; that is no wider than the module the test imports anyway. | At landing, update the contract and plan D14 to the role-keyed callback and the blob rule. |
| R1-03 | note | specs/014-story-test-ts-suites/tasks.md (T049a); tooling/speckit/test/tdd-check.test.mjs (D14 block) | Implementer choice 4. T049a says the stub supplies existence data "as recorded result files … named by stub environment variables". The implementation takes it from the fixture's own commits (the scaffold adds the module), so the real `existsAt` wiring decides the case. No worktree is looked into, which is the task's intent. It also avoids putting a test-only override variable into the production judge, which is better for the security lens. | Optional: reword T049a at landing. |
| R1-04 | note | tooling/speckit/bin/story-test.sh:789-805 (MS_MAP `logic()`); story-suites.mjs:362-378 | `logic` can give 2 from "no tests ran (numTotalTests 0)", and the result file does not record that as a cause. `moduleRed` cannot tell it apart from the per-file causes. This cannot widen acceptance in practice: zero tests with an accepted file means every collected `logic` file was an accepted import error, and the scaffold run still has to show a failed assertion in that file. A missing or unreadable report and a missing vitest leave `files` empty, and `moduleRed` refuses those. It differs from svelte-check, which records `problems[]` (R1-01). | Consider recording tool-level `logic` causes the same way in a later change. No change is needed for this phase. |
| R1-05 | note | tooling/speckit/bin/story-test.sh:516 (CARGO_MAP), :814 (MS_MAP) | Implementer choice 6. Both phase-2/4 inline mappings still end with `process.exit()`, the bug class that `e1da5c2` fixed in NODE_MAP. Only the log tail is at risk. The exit code and the result file are written synchronously before the exit, so verdicts are unaffected. `measurements.md` records this. MS_MAP prints only short lines. | Follow-up issue to switch both to `process.exitCode`. Not required for phase 5. |
| R1-06 | note | `e1da5c2` | The fix commit carries its regression test in the same commit, with no separate red commit. I checked the claim. The new slow-pipe test fails on `be8aa62`'s runner (no verdict line in the output) and passes on `e1da5c2`'s. It also passes on base `9ea1bf1`'s runner. So the bug was introduced and fixed inside this phase, and the base-to-HEAD behaviour needs no red of its own beyond `86b6274`. This does not breach principle VIII for the phase. | None. |

## Contract fidelity

- **FR-018 / D14 rule** (`story-suites.mjs` `moduleRed`, `judgeModuleFiles`, `candidatesWhy`). Conditions 1 to 4 are
  implemented per exit-mapping.md "Missing relative module on base":
  - every file that gave 2 must have exactly `module-not-found` and at least one module error;
  - the specifier must be relative or a path (`isRelSpec`);
  - Node: the importer is overlaid, `own_process === true`, and the resolved path is worktree-relative, not a blob
    at base and a blob at HEAD;
  - vitest: the file matches `test/logic/**/*.test.ts`, is overlaid and is its own importer, `unhandled[]` is
    empty, no candidate exists at base and one exists at HEAD;
  - svelte-check: the file is under `packages/mission-shell/test/`, is overlaid and is its own importer, and
    `problems[]` is empty;
  - scaffold: `scaffold.sha` must exist and the file must be red there (Node: file exit 1; logic: file exit 1;
    svelte-check: mission-shell suite 1 and the file red through either tool).

  I challenged the boundary in a disposable scratch copy of the module (never committed). Results:
  - refused: two failing files with one bad; one file with two errors, one already at base; an `existsAt` that
    returns a truthy non-boolean; a resolved path with `..`; a suite-level `outside[]` entry;
  - accepted, as the contract allows: an overlaid helper as the importer (Node), and a `logic`-only acceptance
    counting 1 through `countBase`.
- **Carry-over: verdict keys.** `moduleRed` emits only `node`, `contract`, `mission-shell.logic` and
  `mission-shell.svelte_check` (story-suites.mjs:327-398). `countBase` reads `${id}.${tool}` with the tool names
  `svelte_check` and `logic` (story-suites.mjs:251-253). The pure test asserts the exact key set. Verified.
- **Carry-over: `outside`.** `judgeModuleFiles` refuses any `outside[]` entry on the judged suite or tool before
  anything else. `countBase` independently refuses any suite-level or tool-level `outside` entry whatever the suite
  exit (story-suites.mjs:244-245). Pure tests cover Node, logic and svelte-check. Verified.
- **Carry-over: the runner stays 2.** NODE_MAP still gives a file 2 for every syntax or module error. It only adds
  `signals` and `module_errors`. MS_MAP keeps relative TS2307 and vitest import errors at 2. `moduleRed` is
  imported and called only inside `tdd-check.sh`'s `if [[ "$vs_base" == 2 ]]` block for the final-tests-on-base
  result file (`git grep` finds no other caller; `red.sh` does not use it). The red log shows the runner's own
  `ERR·MODULE·NOT·FOUND` exit 2 in fixtures. Verified.
- **Choice 2 (mission-shell `module_errors` only when non-empty; node/contract always).** data-model.md requires
  `module_errors[]` on node/contract per-file entries, and those are always written. For mission-shell it only
  defines the shape of the records. Every consumer goes through `list()`, so an absent field is an empty list and a
  file with `module-not-found` and no records is refused ("no module error recorded"). This is consistent and
  needs no change.
- **Choice 5 (no reporter record gives `unhandled`).** The runner fails closed when `story-vitest-reporter.mjs`
  wrote no record. That is a superset of the contract's `unhandled` row (an unknown set of unhandled errors is
  treated as non-empty), and the runner header and `measurements.md` R-12 document it. The story-flow fixture for
  an accepted `logic` import error passes, so vitest 4 does call `onTestRunEnd` next to a file-level import error.
  Accepted.
- **Choice 6.** See R1-05.
- **Hook** (`story-missing-hook.mjs`). Records only ESM `ERR_MODULE_NOT_FOUND` for relative or path specifiers, and
  rethrows, so behaviour is unchanged. `own_process` compares real paths of `argv[1]` and `STORY_TEST_FILE`, as R-12
  measured on Node 22.23. Absolute paths stay in the runner's temporary log. NODE_MAP makes them worktree-relative
  (`null` outside), so the reason strings carry no absolute path (`shownSpec` masks path specifiers).
- **Evidence fields.** `tdd-check.json` keeps the raw `final_tests_on_base_exit` and adds the counted exit and the
  reason. Red, scaffold and HEAD runs are judged raw.

## Test quality

- **Red `86b6274`** (red.sh: `tests_only`, `red`, exit 1). 89 failures, each for the missing behaviour:
  - "exports no moduleRed";
  - absent `STORY_MODULE_LOG` records, `files`, `module_errors`, `problems` and the reporter;
  - `final_tests_on_base_counted` 2 with phase 4's reason.

  No setup errors. The contract, cargo and mission-shell suites exit 0 in the red run.
- **Changed phase-4 tests.** Three tests (`svelte-check 2307 records …`, `a logic file … names the module`,
  `the runner's svelte-check flags …`) now assert more: `module_errors` with candidates in the `deepEqual`, and
  the reporter argument with `vargs.length` 6. None were loosened.
- **Since red.** `git diff 86b6274..HEAD -- tooling/speckit/test` adds one test (the slow-pipe test, R1-06) and
  changes nothing else. No skip, only, conditional assertion or swallowed error.
- **Coverage of US6 and the plan's D14 test list.**
  - Pure `moduleRed`: 46 cases in `test:scripts`.
  - Runner records: T049, 17 cases.
  - Stub `tdd-check`: T049a, Node accepted and absent at HEAD; logic accepted and `unhandled`.
  - Real fixtures (T048, 18 tests): Node accepted and five refusals; the O5 combined case; logic extensionless
    accepted with svelte-check through a runtime-only scaffold red; type test `.js` to `.ts` accepted through
    svelte-check alone; five logic refusals including `unhandled`; four svelte-check refusals. All pass.

## Checks run

| Command | Candidate | Result |
|---------|-----------|--------|
| `npm run -s test:scripts` | `7c416ca` code (HEAD `ba1d6e5`) | pass, 1012/1012, 0 skipped (78 s) |
| `npm run -s test:story-flow` | `7c416ca` code (HEAD `ba1d6e5`) | pass, 63/63, 0 skipped (473 s); all 18 D14 fixtures ok |
| `node tooling/speckit/bin/sync-check.mjs` | HEAD `ba1d6e5` | pass, in sync |
| `node scripts/check-hygiene.mjs` (the hygiene gate's second half; with sync-check above, the full `npm run hygiene`) | HEAD `ba1d6e5` | pass, 0 findings |
| `tdd-check.sh 5` (automatic, `tdd-check.json`, head `7c416ca`) | `7c416ca` | pass: red `86b6274` exit 1, final tests on base raw 1, counted 1, HEAD 0, no problems. Not re-run: its head has the same code as HEAD, which adds only its evidence. |
| Slow-pipe test against `be8aa62`, `e1da5c2` and `9ea1bf1` runners (scratch copies outside the repository, removed) | — | fails on `be8aa62`, passes on `e1da5c2` and on `9ea1bf1` (R1-06) |
| Absolute-path scan of `reviews/phase-5/*` | HEAD `ba1d6e5` | no home, root or temporary paths |
| `cargo fmt`/`clippy`/`cargo test` as separate checks | — | not run: phase 5 changes no crate. Cargo ran inside the tdd-check HEAD run (pass) and the O5 fixture. |

Lenses:
- **security**:
  - FR-018 widens what counts as red only under the contract's narrow, fail-closed conditions, applied only to
    the base run of `tdd-check`;
  - no new judge input comes from the environment (choice 4);
  - `existsAt` is guarded against path traversal and option injection;
  - nothing changes CI, workflows, pins or what may merge.
- **ci-perf**: the new pure and stub tests run in `test:scripts` (about 78 s in total). The real fixtures stay in
  `test:story-flow`, outside CI. The mission-shell run gains one reporter (focused run 6.5 s, as measured).
- **docs-hygiene**:
  - `docs/development-workflow.md` and the `tdd-check.sh` header describe the rule accurately and plainly;
  - no bare issue numbers or private references in the added prose;
  - the evidence logs are redacted.

## Earlier findings

None: this is the first round of phase 5. The known landing items (extension version bump R1-05 of phase 1, the
data-model `unattributed` wording) and the cargo flake owned by op 004 are outside this phase and not judged here.
