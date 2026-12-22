---
phase: 2
round: 2
reviewer: reviewer-renata
verdict: changes_requested
base: 9110418f0377dd2ed07076e3d5c346c4054d3a90
head: b9bbc2907994c13399f9f1f7b24a888cc7fe3865
tdd_check: pass
lenses: [security, ci-perf, docs-hygiene]
---

# Phase 2 review, round 2

Candidate: `40d24cb` (fix of round 1). After it come `4f742a1` (fix note) and `b9bbc29` (red/green evidence). The
trees of `tooling`, `scripts`, `packages`, `.specify`, `package.json` and `pnpm-lock.yaml` are the same at `40d24cb`
and `b9bbc29`. So every code check below ran on the candidate's code. The design amendment `33350d1` (operator
decisions R1-01 a, R1-02, R1-04) was re-approved in `e254868`. The hygiene deferral is gate `hygiene-deferral`
(`3e50484`). Class governance-security; lenses security, ci-perf, docs-hygiene (`review-plan.mjs current`).

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2-01 | blocking | tooling/speckit/bin/story-test.sh:382; contracts/exit-mapping.md:13; plan.md:305-306 | **Ruling on the implementer's question: this needs a contract amendment by the operator. The behaviour itself is acceptable and needs no code change.** The runner treats a `failed` file with a message and *no failed assertion* as a file-level error (`failed.length === 0`). The amended contract row and plan D5 name only "no assertions" or "every assertion skipped or todo". I reproduced the difference with real tools: a lone failing `afterAll` after a passing test gives `files[f] = {exit: 2, signals: ["other"]}` and `unhandled: []`. The contract as written records that file as exit 0, with the run's 2 under `unhandled` (the fallback row). The run exit is 2 either way, so nothing turns into a false red or a false green. But the result file is a documented interface (data-model.md "Run result file"), and phase 5's `moduleRed`/`countBase` read both `files` and `unhandled`. The difference is the same kind as round 1's R1-02: documented semantics differ from the actual ones in an approved design document. The new rule is the better one. It fails closed, it matches D14's narrower meaning of `unhandled` (R1-07), and the runner header (:29-30) already says it. | Doc-only, the operator's: amend contract row 13 and plan D5 (:305-306) with the fix note's wording. The defining condition must be "a file `failed` with a message and no failed assertion" (the parenthesis "none, all skipped or todo, or a failing `afterAll` after they passed" gives examples only). Then re-approve the plan. The fix note's other sentence should go in as well: a failed file whose non-resolution message sits next to a failed assertion stays 1. |
| R2-02 | note | tooling/speckit/bin/story-test.sh:326-335, :380 | Resolution wording is matched anywhere in a failed assertion's `failureMessages`, including an `AssertionError`'s expected or actual values. Real-tool probe: `expect('Cannot find module x').toBe('y')` gives the file `{exit: 2, signals: ["other"]}`, and the log shows `resolution error: p5: AssertionError: ...`. So a red test that asserts on a resolution-error text can never be red. That breaks FR-001's "1 when at least one assertion failed" in this edge case. It is fail-closed (never a false 1 or a false 0), the log makes the cause visible, and the contract's literal wording ("a resolution error ... in a failed assertion's `failureMessages`") allows it. So it is not blocking. | Optional: skip failure messages whose first line is an `AssertionError`. If you do, add a red test. |
| R2-03 | note | specs/014-story-test-ts-suites/approvals.md:7-19; triage/014-story-test-ts-suites.md:13; reviews/phase-1/operator-accepted.md:5 | `npm run hygiene` exits 1 with 15 `private-repo-ref` findings. Every one is on a gate record line or an acceptance record line. Two of them (approvals.md:18-19) are the gate rows recorded during this round. The operator's written deferral covers all of them (gate `hygiene-deferral`, `3e50484`: "private-repo-ref findings on gate and acceptance record lines deferred to ocelle-land, resolved before merge"). There is no finding in code, tests or evidence. | None in this phase. `npm run hygiene` must exit 0 before landing. |

## Contract fidelity

- **vitest resolution errors (R1-01 a):** `RESOLUTION`/`resolutionSignal` (:326-344) cover every wording in the
  amended row: "Cannot find package", "Cannot find module" (quoted and vitest 4's unquoted form), "Failed to load url",
  "Failed to resolve import", vitest 4's "Failed to resolve module specifier", directory import, and a bare
  `ERR_MODULE_NOT_FOUND`. A failed file whose message is a resolution error is 2 even next to a failed assertion
  (:382). A resolution error in a failed assertion makes the file 2 with its D14 signal (:387-390). I probed with real
  tools in a disposable worktree of `40d24cb` (after `story-setup.sh`, 4.0 s; nothing committed, worktree removed):
  - a dynamic import of `#nope` in a test body gives 2 (`resolution error`, `Cannot find module '#nope'`);
  - a dynamic import of an unexported subpath of an installed package (`svelte/does-not-exist`) gives 2 as a
    file-level error (vite's `Missing "./does-not-exist" specifier`);
  - a lone `afterAll` error gives 2 (R2-01);
  - the same next to a real failure gives 2, with the real file recorded 1;
  - an `afterAll` error in a file that also has a failed expectation gives 1. That matches the contract ("no
    file-level error, no resolution error") and the implementer's test.
  The case of round 1 (a dynamic import of an absent package or relative module, and a `beforeAll` import next to a
  real failure) is held by the new real-tool fixtures, and they pass.
- **svelte-check fail-closed rows (R1-02):** contract row 12 and plan D5 (:295-297) now name the three rows, and the
  runner header (:26-28) does too. I removed each rule (:275, :276, :277) in turn in the disposable worktree. Each
  mutant fails exactly one of the new tests ("svelte-check with ..."), so every rule is held.
- **`outside[]` (R1-04):** data-model.md names `{file: null, exit, signals}` and phase 5's refusal. A new test holds
  the shape for both tools, and that its 2 is the tool exit.
- **Wider file-level rule:** R2-01.

## Test quality

- Red commit `ea2f2ad` holds tests only (`story-test-exit.test.mjs`, `story-test-fixtures.test.mjs`). `red-fix-1.log`
  and `tdd-check.json` record exit 1. The new cases read 1 or `unhandled` where the fix gives 2, so they fail for
  the right reason: the behaviour was missing. The only removed lines in that commit change the `vtReport` helper so
  that it accepts `{status, failure}` assertions. The default failure text is unchanged, so no existing case got
  weaker.
- `git diff ea2f2ad..HEAD -- tooling/speckit/test/` only adds tests: the three svelte-check fail-closed cases and the
  `outside[]` shape. They cover behaviour that already existed, so they need no red, and the mutation check above
  shows they can fail. Nothing was skipped, removed or loosened after either red commit.
- The new tests assert exits, the per-file `{exit, signals}` with `deepEqual`, `unhandled` and log lines. There is no
  conditional assertion and no skip or only. The recorded vite message is built in two parts, so the outer runner's
  missing-package scan cannot read it as an import (the fix note explains why).

## Lenses

- **security:** the mapping fails closed on every resolution and hook case I could build. No probe produced a
  false 1 or a false 0. R2-02 over-matches, in the safe direction. Tools are still resolved only inside the
  worktree.
- **ci-perf:** `test:story-flow` takes 2 min 2 s on the candidate (30 tests, 27 in round 1), and `test:scripts`
  takes 20 s (382 tests). `tdd-check.sh 2`, which I re-ran at HEAD, took about 19 min here. Part of that came from
  my own probes and the story-flow suite running at the same time. R1-06 (every flow worktree runs mission-shell
  until phase 3) still stands as a phase 3 item.
- **docs-hygiene:** no file changed since round 1 (`git diff f0a9882..HEAD`) adds a home, root, user or temporary
  path. The evidence I regenerated (`check-*.log`, `tdd-check.json`) holds none either (scanned). The runner header
  matches the behaviour. The contract does not yet match it (R2-01). Hygiene: R2-03.

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `npm run test:scripts` | 40d24cb (tree-identical HEAD b9bbc29) | pass, 382/382, exit 0, 20 s |
| `npm run test:story-flow` (real pnpm, svelte-check, vitest, red.sh, tdd-check fixtures) | 40d24cb (same) | pass, 30/30, exit 0, 2 min 2 s |
| `npm run hygiene` | 40d24cb (same), HEAD b9bbc29 | **fail**, sync-check ok, 15 `private-repo-ref` findings, all on gate or acceptance record lines, covered by the operator's written deferral `3e50484` (R2-03) |
| `.specify/extensions/story/scripts/tdd-check.sh 2` (re-run by me, because `tdd-check.json` named head `4f742a1`, not HEAD) | HEAD b9bbc29 | pass: red `6025f4f` exit 1, red `ea2f2ad` (fix-1) exit 1, final tests on base 1, on scaffold 1, head 0, no problems |
| Mutation check of the three svelte-check fail-closed rules (disposable worktree, not committed) | 40d24cb | each removal fails one test |
| Real-tool boundary probes (disposable worktree after `story-setup.sh`, not committed, removed) | 40d24cb | as listed under Contract fidelity |
| `cargo fmt/clippy/test` | not run | Phase 2 changes no Rust |

## Earlier findings

- **R1-01** (blocking): resolved. The operator chose option a (`33350d1`, re-approved `e254868`). The runner
  implements the amended rows. Red `ea2f2ad` exits 1, and the fix is green with 8 recorded wordings, file-message
  cases and 3 real-tool cases. My real-tool probes confirm it. The one leftover is the documentation of the wider
  file-level rule (R2-01).
- **R1-02** (blocking): resolved. The contract and D5 name the three rows, the runner header names them, and there
  are three tests, each shown by mutation to hold its rule. No behaviour changed, so no red is needed.
- **R1-03** (blocking): resolved by the operator's written deferral (`3e50484`). It now covers 15 findings (R2-03).
- **R1-04, R1-05, R1-06** (notes): R1-04 is documented and tested. R1-05 needs nothing. R1-06 is carried to phase 3.
- **R1-07** (note): resolved. A lone hook error is a file-level error, and `unhandled` stays empty (tested; my probe
  confirms it). This is the behaviour behind R2-01.
