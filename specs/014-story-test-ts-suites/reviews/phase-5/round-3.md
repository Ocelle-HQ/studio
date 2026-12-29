---
phase: 5
round: 3
reviewer: reviewer-renata
verdict: approved
base: 9ea1bf18f11d98a36ea6a6a481248762b3fc66d0
head: 5f76586cfce75e6acc344f66c666674b50213f46
tdd_check: pass
lenses: [security, ci-perf, docs-hygiene]
---

# Phase 5 review, round 3

Scope: the fix of round 2 (operator round at landing, OP-01 to OP-05): `32b7f81` (design text, planner-pim),
`1a3b61b` (story extension 2.2.0 to 2.3.0, implementer-ivan), `9edd74c` (fix note), `ac6beb7` (plan re-approval
gate row), `5f76586` (tdd-check outputs). Since round 2's head `5e0677e` nothing outside `specs/014-story-test-ts-suites`,
the story extension's `extension.yml`, its three `SKILL.md` renders and `.specify/extensions/.registry` changed. No code
behaviour, test or task tick changed.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R3-01 | note | tooling/speckit/bin/story-test.sh:417-422; data-model.md:30-32; plan.md:479-481 | The cargo runner also adds 1 to `unattributed` (and records the suite-2 `problems` entry) when `STORY_TEST_OVERLAY` is set and `cargo metadata` fails. data-model.md lists two cases after the colon: a failed build with no compiler error, and a non-zero test run with no `test result: FAILED`. The metadata case fits "failures nothing explains" only loosely and is not named. It fails closed (the suite is 2 either way), and the runner header (story-test.sh:80) covers it with the same general wording. OP-02 asked for the two points it named, and both are there. | Optional, at landing: name the `cargo metadata` failure as a third case in data-model.md and D12. No code change. |
| R3-02 | note | .specify/extensions/.registry (`1a3b61b`) | Hand-restored `installed_at` timestamps. OP-01 said not to hand-edit the renders or the registry hash. The implementer edited neither. The renders and `manifest_hash` are installer output. `manifest_hash` equals the sha256 of the committed `extension.yml` (both copies: `071e0d3b…7ad2`), and the render diffs are the single version line. The only hand edit is reverting the three `installed_at` values. `sync-check` ignores that key by design (sync-check.mjs:19, tested in sync-check.test.mjs:94), and `install.sh` itself restores a committed bookkeeping file when only timestamps differ (install.sh:49-60). The revert matches `d0a2169` and `0c7f26b`, whose registry diffs are the same version and hash lines only. Independent check: `bash tooling/speckit/install.sh` re-run in a disposable worktree at `5f76586` exits 0 and leaves an empty `git status`, so the committed renders and registry are exactly what the installer produces. **Acceptable.** | None. |
| R3-03 | note | tooling/speckit/test/guard-commit.test.mjs:86-89; tooling/speckit/test/story-test-fixtures.test.mjs:549-554 | Test isolation. A `SPECIFY_FEATURE_DIRECTORY` exported in the caller's environment reaches the script suites' fixture repositories. `node --test tooling/speckit/test/guard-commit.test.mjs` gives 8 pass and 1 fail with it set, and 9 pass and 0 fail without it. A `tdd-check.sh 5` run at HEAD with the variable exported gave `head_exit` 1 with 73 `not ok` (guard-commit and the story-test fixture flow cases). The same run without the variable gave 0. FR-009 lists only the selection, test-file filters and Node preloads (common.sh:240-243), so this is not a breach of this feature's contract. It is an environment trap for whoever runs the flow from a linked worktree. | Optional, follow-up outside this phase: the fixture helpers could clear `SPECIFY_FEATURE_DIRECTORY` (or `story_run_tests_at` could add it to its unset list). |

No blocking finding. Architect Andy does not apply: `tooling/speckit/bin/architecture-check.sh required` gives
`{"applicable":false}`.

## Contract fidelity

I read each resolved finding against the implementation, not only against the fix note:

- **OP-02** (data-model.md:30-32, plan.md:479-481): `unattributed` is written in every cargo entry
  (story-test.sh:512, after both branches). A failed build with no error-level message sets it to 1
  (story-test.sh:465). After a successful build, a non-zero test exit with no `test result: FAILED` line adds 1 and
  gives exit 2 (story-test.sh:502-506). The design text now says all of this. `compileRed` refuses any non-zero
  `unattributed` (story-suites.mjs:170-171). R3-01 is the one case it does not name.
- **OP-03** (data-model.md:36-43): `svelte_check.problems` is set only when non-empty, and any entry makes the tool 2
  (story-test.sh:664-668). `moduleRed` turns problems into a `pre` refusal for the tool (story-suites.mjs:381-384). The
  doc matches.
- **OP-04** (contracts/story-suites.md:41-45, plan.md:626-629): `tdd-check.sh` maps the roles `base`, `head` and
  `scaffold` to their shas and returns true only for `git cat-file -t <sha>:<path>` = `blob`. It returns false for a
  sha that is not 40 to 64 hex characters, for a non-string or empty path, for a path that starts with `/` and for
  any path with a `..` segment, and it caches each key (tdd-check.sh:214-227). `moduleRed` calls it with all three
  roles (story-suites.mjs:310, 312, 343, 344, 351). The contract and D14 now describe this role-keyed, blob-only
  callback.
- **OP-05** (tasks.md T049a): the D14 cases in tdd-check.test.mjs:662-761 serve the recorded base and scaffold
  results through the stub runner (`STUB_RESULTS`, keyed by commit sha). Existence comes from the fixture's own
  commits, where the scaffold adds the module (`d14Fixture`, tdd-check.test.mjs:669-693). The reworded task says
  exactly that.
- **OP-01**: `tooling/speckit/extensions/story/extension.yml:6` and the installed copy are `2.3.0`. The registry's
  story entry is `2.3.0`, with the matching hash. See R3-02 for the hand-edit question.

The operator re-approved the plan for this wording (approvals.md, `plan | approve` row at `9edd74c`, "re-approve at
32b7f81"). That gate row sits in commit `ac6beb7`.

Lenses:

- **security**: the integrity-bearing values (version, `manifest_hash`, renders) are installer output, confirmed by
  an independent reinstall that gives no diff. The fix touches no secret, pin, workflow or permission. What may merge
  is unchanged: the design text documents gates that already fail closed (R3-01, OP-03, OP-04).
- **ci-perf**: no CI or required-check change. `tdd-check` still never reruns a suite. A missing or unusable suite
  result still counts as 2.
- **docs-hygiene**: the changed design text and the fix note contain no private reference, no sandbox or home path
  and no bare legacy issue number (scan of `git diff 5e0677e 9edd74c -- specs`). `npm run hygiene` gives 0 findings
  at HEAD. The wording is plain and agrees with the code (except the gap in R3-01).

## Test quality

No test was added, changed or removed since round 2: `git diff 5e0677e HEAD` touches no test file. The only red
commit stays `phase 86b6274…` (red-commits). The fix is design text plus a version bump with no behaviour, so no
`fix-2` red entry is needed. No test pins the story extension's version, and adding one would test a constant. The
round-1 test-quality judgement stands.

## Checks run

All checks ran one after another, on candidate `5f76586cfce75e6acc344f66c666674b50213f46` (HEAD, clean tree).

| Command | Candidate | Result |
|---------|-----------|--------|
| `npm run -s test:scripts` | `5f76586` | pass: 1012 tests, 1012 pass, 0 fail, 0 skipped |
| `node tooling/speckit/bin/sync-check.mjs` | `5f76586` | pass: "in sync" |
| `npm run -s hygiene` (sync-check, then `scripts/check-hygiene.mjs`) | `5f76586` | pass: "hygiene: 0 finding(s)" |
| `bash tooling/speckit/install.sh`, in a disposable worktree, removed afterwards | `5f76586` | exit 0; empty `git status` afterwards; its own sync-check is "in sync" |
| `.specify/extensions/story/scripts/tdd-check.sh 5`, in a disposable worktree with the ignored `.specify/feature.json` copied in, removed afterwards | `5f76586` | `status: pass`, `head: 5f76586…`, red `phase` exit 1, `final_tests_on_base_exit` 1, counted 1, `head_exit` 0, `problems: []`; `check-head.log` has 0 `not ok` |
| `node --test tooling/speckit/test/guard-commit.test.mjs`, with and without `SPECIFY_FEATURE_DIRECTORY` exported | `5f76586` | 8/1 with it, 9/0 without it (evidence for R3-03 only) |

Head binding. The committed `tdd-check.json` (in `5f76586`) has `head` `9edd74c`, not HEAD. Between the two, only
`approvals.md` (the gate row) and `reviews/` changed. `story_same_code` excludes only `reviews/` and the runs
directory, so it treats the approvals row as a code difference. That is the known flow defect in `story_same_code`.
I did not rely on the old binding. Step 3 asks for a run when `head` is not HEAD, so I ran `tdd-check.sh 5` against
HEAD myself, in a disposable worktree so that the repository stays untouched. It passed with `head` `5f76586`, and
this round's `tdd_check: pass` and `head` rest on that run. My first attempt of that run is not counted: I had
exported `SPECIFY_FEATURE_DIRECTORY` for it, which leaked into the fixtures and gave `head_exit` 1. That is R3-03, an
artifact of my environment, not of the candidate. The fresh `tdd-check.json` and logs are not committed with this
round, because the operator's instruction for this round was to commit nothing. The committed evidence files remain
the `9edd74c` run, which agrees on every field except `head`.

Not run: `.specify/extensions/story/scripts/verdict.sh 5`. It judges committed files only, and this round file is
left uncommitted on instruction. It has to be run once the file is committed.

## Earlier findings

Round 2 (operator round, `human:MOES-Media`), each blocking finding:

- **OP-01**: resolved. Story extension `2.3.0` in the canonical and installed `extension.yml`. Renders and registry
  version and hash are installer output, confirmed by a reinstall at HEAD that gives no diff. `sync-check` green at
  HEAD. The `installed_at` revert is acceptable (R3-02).
- **OP-02**: resolved. data-model.md:30-32 and plan.md:479-481 state that `unattributed` is in every cargo entry and
  that a non-zero test run with no `test result: FAILED` adds 1. This matches story-test.sh:465, 502-506 and 512.
  Residual wording note: R3-01.
- **OP-03**: resolved. data-model.md:36 and 41-43 add `svelte_check.problems[]`, written only when non-empty, with
  any entry making the tool 2 and `moduleRed` refusing it. This matches story-test.sh:664-668 and
  story-suites.mjs:381-384.
- **OP-04**: resolved. contracts/story-suites.md:41-45 and plan.md D14 (626-629) give the role-keyed
  `existsAt(commit, path)` and the blob rule with its refusals. This matches tdd-check.sh:214-227.
- **OP-05**: resolved. tasks.md T049a now says that the stub runner serves the recorded result files and that
  existence comes from the fixture's own commits. This matches tdd-check.test.mjs:662-693.
