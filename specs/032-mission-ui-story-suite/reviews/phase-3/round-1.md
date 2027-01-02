---
phase: 3
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: aba41ca55aa910e8c972d6c56fe4626be7aa2f43
head: 1fbaa5bd68347b3e4a89705d53a9b17251245062
tdd_check: pass
lenses: [security, docs-hygiene]
architecture_receipt: architecture-1.json
architecture_digest: sha256:ca44bf4a6c2375b53f4b41edc70859c8b954928119f80ff57e5f3c9f8976991c
---

# Phase 3 review, round 1

Scope: the whole phase, `git diff aba41ca5..1fbaa5bd`. The commits are red `1424986e` (tests only), green
`0c7a2337`, measurements `b4c0ab80`, red/green record `c7a5ce40`, architecture receipt `4b47d775` and operator
decision `1fbaa5bd`. The change class is `governance-security`. Lenses from `review-plan.mjs phase 3`: `security` and
`docs-hygiene`. `ci-perf` is dropped because no changed path matches it, and no stack lens applies.

Architect Andy receipt `architecture-1.json`: `architecture-check.sh phase-status 3` printed JSON and exited 2, not 4.
It shows 1 blocking, 0 operator-required, `overruled: [ARCH-001]`, and the digest above. The operator overruled
ARCH-001 (`architecture-1-decision.md`: SC-005 does not cover other roles' earlier review records; the follow-up is
#235), so it is copied as a note. ARCH-002 (route `remediate`) is not overruled, so it is copied as a blocking row.
That row alone makes this round `changes_requested`. I found no other blocking finding.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| ARCH-002 | blocking | boundary-io | architecture | tooling/speckit/bin/story-test.sh:1314, 1266, 891, 1079 | (Andy) The mission-ui and mission-shell mappings in story-test.sh end with process.exit() after writing their log to a pipe. On the real tree vite output passes 64 KiB, so every flow log loses its tail: the line naming the cause (`unusable: tool timed out` with the bound and its source; spec US scenario at spec.md line 224, FR at line 481), the per-tool exit lines and the per-file verdicts. Exit codes, the result file and tdd-check.json are unaffected, but the logs that the phase gate and 031 read do not show what the contract says they show. I confirmed that the four `process.exit(...)` calls are still at those lines at HEAD, while the node mapper uses `process.exitCode` (line 495). | (Andy) Test-first in the phase fix loop: a red test that a mapping writing more than 64 KiB before its verdict lines keeps those lines in the flow log (at least for the mission-ui mapping, and also for the mission-shell and gates mappings 032 owns). Then end those mappings with process.exitCode instead of process.exit. |
| ARCH-001 | note | other | architecture | specs/032-mission-ui-story-suite/reviews/phase-3/measurements.md (Phase checkpoint) | (Andy, overruled by the operator) The SC-005 checkpoint grep finds the `PLAYWRIGHT_BROWSERS_PATH` value in three earlier review records of other roles. The operator decided that SC-005 does not cover them, with the redactor and cleanup in #235. I re-ran the grep at HEAD and got the same three files. This phase's diff adds no match. | None in this phase (operator decision). |
| R1-01 | note | contract-fidelity | security | tooling/speckit/bin/story-suites.mjs:549-552 | Condition 3 for the new tools reads only the scaffold run's file entry (`exit === 1`). It does not read the scaffold tool's `cause`, `unhandled` or `browser` record. Probe: a scaffold record with `unit: {exit: 2, cause: "timeout", files: {<f>: {exit: 1}}}` is accepted. The runner cannot produce this shape: a timed-out or unread tool is written as `unread(...)` with `files: {}` (story-test.sh:815, 838). So the gap exists only for a hand-made result file, the same situation as phase 2 R2-01. The `logic` rule has the same shape. | None required. Optionally, also refuse a scaffold tool record that has a cause, so the judge does not depend on how the producer behaves. |
| R1-02 | note | docs-hygiene | docs-hygiene | specs/032-mission-ui-story-suite/data-model.md:66-68 | Phase-2 ARCH-001 (a note) asked that `files_exit` and its refusal rule also be named in the data-model run result section. This phase named them in the STORY_TEST_RESULT header (story-test.sh:136-139) and in the 014 data-model header, but 032's own `countBase` bullet still says the top-level files are judged "when any of them gave 2", with no `files_exit`. | None required. Optionally, align that bullet with story-test.sh:136-139 in the fix loop. |

## Contract fidelity

- **FR-018 / plan D7, `moduleRed` (story-suites.mjs:404-429, 523-554).** `VITEST_TOOLS` adds `mission-ui.unit`,
  `mission-ui.perf`, `mission-shell.unit` and `node.gates` under countBase's keys. Each tool is judged by the same
  `judgeModuleFiles` as `logic`. That means `outside[]` is refused first, every file that gave 2 must have
  `module-not-found` as its only signal, and a bare specifier is refused. It also checks:
  - Condition 1: the file is an overlaid test file of that tool. `MU_TEST`, `MS_UNIT_TEST` (outside `test/logic/`) and
    `isGateSelftest` match spec FR-018's lists and `GATES_INCLUDE`. The importer, normalised by `importerAt` to the
    tool's directory (the package, or the root for gates), must be that file.
  - Condition 2: `candidatesWhy`, unchanged.
  - Condition 3: the file has exit 1 in the same tool on the scaffold, and `no scaffold.sha` is refused.
  - Condition 4: no tool `cause`, `browser.started === true` and no `browser.cause` for browser tools only,
    `unhandled` is an array and empty, and `files` is an object.

  This matches plan D7 point for point, including fail closed.
- **D12 in `countBase` (story-suites.mjs:300-305, 341-349).** A tool record at 2 with any `cause` is refused before its
  verdict is consulted, in both the tools-only branch and the files-plus-tools branch. Fail closed holds even against
  an accepting verdict.
- **E5 (svelte-check TS2307 in a mission-shell `unit` file).** `scaffoldOk` now also accepts a `unit` file entry of exit 1
  (line 518), as spec FR-018's last paragraph says.
- **`logic` tightening.** `unhandledWhy` now refuses a missing or non-array `unhandled` (line 490), as D7 "Fail closed"
  asks. This is stricter, not weaker.
- **Boundary probes** (a scratch script outside the repository, not committed, on this candidate, mission-ui `unit`):
  - Refused, as they should be: `browser.started: "true"` (a string), `files: []`, `outside: ["x"]`, a Windows
    absolute importer, candidates that leave the worktree, and a tool cause `crash`.
  - Accepted, as they should be: the plain case, a path specifier (shown as `<path specifier>` in the reason), and an
    importer `test/../../mission-ui/test/clamp.test.ts` that normalises to the test file.
  - Also accepted: the scaffold case in R1-01 (note).
- **Docs (FR-014, D9, T037).** The following carry the required notes and headers: spec 014 FR-002, FR-005, FR-008 (the
  covered and "Not covered" lists), open question 1 and the appendix; the 014 `exit-mapping.md` header (which names
  the browser start, disconnect, `timeout`, bound and interrupted-helper rows); the `story-suites.md` and
  `data-model.md` headers; the `docs/development-workflow.md` suites section (five suites, shared inputs, the flag,
  #203, the bound 1-3600 default 300, the vite-cold `timeout`, #216, #69 bullet 1); the `docs/ci.md` `test:story-flow`
  files; and both `story-config.yml` copies (sync-check in sync).
- **Measurements (T038, FR-013, SC-004).** `measurements.md` has the worktree count (N + 3 = 4), the per-worktree
  times, with each run ended at the bound marked as such and never given as a time, the loaded-file counts as lower
  bounds, the `test:scripts` and `test:story-flow` times, mission-shell `unit` as "not started (#203)", and a list for
  the phase gate. The list holds the 1016 s tdd-check above the 10-minute target, the runs ended at the bound, the
  SC-005 grep and F-1 (now ARCH-002). It names the variables by name only.
- **Checkpoint.** The `ci.yml` and `gates/dormant.json` diff against the mission base `988b7edf` is empty at HEAD, and
  sync-check and hygiene pass. The SC-005 grep is overruled as above.
- **Tasks.** T032-T038 are all `[X]`, and their work is present. The changed paths are all within `route.json` paths,
  this phase's records and the spec 014 notes that T037 names.
- **Security lens.** This phase widens what `tdd-check` accepts as red evidence, so it changes what may merge. The
  widening is exactly spec FR-018's conditions, and every malformed or ambiguous record I tried stays 2. No secrets,
  pins, workflows or permissions change. The phase diff and the new check logs contain no home, temporary or
  browser-cache path (grepped).
- **Docs-hygiene lens.** The added prose has no private references or sandbox paths. Issue numbers are current
  repository issues, each with context. `npm run hygiene` reports 0 findings.

## Test quality

- **Red for the right reason.** The red commit `1424986e` adds only the three test files, and `red-commits` records
  exit 1. In `red-phase.log` the 46 `tdd-check.test.mjs` failures come from missing behaviour: verdicts are
  `undefined` for the new keys, `logic` accepts a non-array `unhandled`, and countBase counts a timed-out tool as 1.
  The four flow failures are `tdd-check` `status: "fail"` on the new fixture ranges. None comes from a setup error.
- **Nothing was loosened.** `git diff 1424986e..HEAD -- tooling/speckit/test/` is empty.
- **Assertions.** Every new test asserts the verdict (`accepted`), the reason pattern, that the reason names the tool,
  and where relevant the `countBase` exit and reasons. The flow tests assert the raw exit 2, counted 1, the reason
  naming `<suite> <tool>: <file>`, `status: pass`, `head_exit` 0, and that no cache path is in `tdd-check.json`. None
  has a conditional assertion, a skip or a snapshot.
- **Coverage.** There is one accepted case per tool, and every refused case of 014 FR-018 on at least one tool (most on
  two). The plan additions are all covered: importer normalisation from the package and from the root, in both
  directions, non-array and missing `unhandled`, a tool `cause: timeout` in moduleRed and in countBase under an
  accepting verdict, the browser not started, missing or disconnected, the E5 svelte-check case, and the
  unhandled-in-the-other-tool case. T033 has one whole flow per browser tool, and T034 has one for `node.gates`.
- **No scaffold.** This phase has no `scaffold.sha`, so `final_tests_on_scaffold_exit` is null, as expected.

## Checks run

All checks ran on candidate `1fbaa5bd68347b3e4a89705d53a9b17251245062` in this container. It has Node v22,
`PLAYWRIGHT_BROWSERS_PATH` set and `STORY_BROWSER_CACHE` unset.

| Command | Result |
|---------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 3` (re-run because the committed `tdd-check.json` had head `b4c0ab80`, not HEAD) | `status: pass`, `final_tests_on_base_exit` 1, `head_exit` 0, no problems; 40 min 16 s. The regenerated `tdd-check.json` and `check-*.log` are committed with this round. |
| `node --test tooling/speckit/test/tdd-check.test.mjs` | 93 pass, 0 fail |
| `pnpm test:scripts` | exit 0, 1815 pass, 0 fail, 0 skipped |
| `pnpm test:story-flow` | exit 0, 82 pass, 0 fail, 0 skipped (495 s) |
| `node tooling/speckit/bin/sync-check.mjs` | exit 0, in sync |
| `npm run hygiene` | exit 0, 0 findings |
| `git diff 988b7edf..HEAD -- .github/workflows/ci.yml gates/dormant.json` | empty |
| `git grep -lF "$PLAYWRIGHT_BROWSERS_PATH" HEAD` | 3 files, all earlier review records (ARCH-001, overruled); none from this phase |
| `tooling/speckit/bin/architecture-check.sh phase-status 3` | exit 2 with JSON: blocking 1, overruled `[ARCH-001]`, digest as in the frontmatter |
| Boundary probes of `moduleRed`/`countBase` (scratch, not committed) | as listed under Contract fidelity |

Not run: the real-tree throwaway `tdd-check` of T038 (about 17 minutes, a measurement rather than a check). I read its
figures from `measurements.md`; they do not bear on the verdict.

## Earlier findings

This is the first round of phase 3. There is no earlier round to resolve.
