# Phase 2 review round 1: fixes

Review: `round-1.md` (changes_requested). Operator decisions R1-01 (option a), R1-02 and R1-04 are in the design
files (`33350d1`: plan D5, contracts/exit-mapping.md vitest and svelte-check rows and the paragraphs after the table,
data-model.md `outside[]`; plan re-approved in `e254868`). R1-03 is the operator's (hygiene deferral, `3e50484`).

Red commit: `ea2f2ad` (`test(014): phase 2 review round 1 red`, tests only). `red.sh 2 fix-1` recorded it with exit 1
(`red-fix-1.log`, `red-commits` line `fix-1`). The failures are the new cases, each reading 1 (or `unhandled`) where
the fix gives 2: 15 recorded-output cases in `story-test-exit.test.mjs`, the 3 real-tool cases in
`story-test-fixtures.test.mjs`, and `tdd-check.test.mjs` case 12, which fails only because it re-runs
`story-test-exit.test.mjs`. The first attempt (`a269d9f`, amended before recording) gave 2, not 1: a recorded vite
message in the test text read as a static import to `missing-deps.mjs`; the text is now built in two parts. Cargo's
`kitty-core` `supervisor::tests::a_child_that_has_exited_beats_a_ready_future` also failed in the recorded run: that
is the known flake (#62), and this fix changes no Rust.

Fix commit (tested candidate): `40d24cb`. Checks on it: `npm run test:scripts` 382/382 exit 0, `npm run
test:story-flow` 30/30 exit 0 (real pnpm, svelte-check, vitest, red.sh and tdd-check fixtures), sync-check ok.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed (operator decision option a) | `story-test-exit.test.mjs`: "a failed logic assertion carrying ... is exit 2 with ..., never 1" (8 wordings: Cannot find package, vitest 4's quoted and unquoted Cannot find module, vite's Failed to load url, Failed to resolve import for a relative module and for a package, an `ERR_MODULE_NOT_FOUND` code with no specifier, vitest 4's Failed to resolve module specifier), "a failed logic file whose message is a resolution error and ... is exit 2 next to a real failure" (all skipped, skipped and todo, passed), "a failed logic file with a failed assertion and a resolution error in its message is exit 2", "a failing beforeAll next to a real assertion failure is exit 2, not 1"; `story-test-fixtures.test.mjs` (real tools): "a dynamic import of a package that is not installed / a relative module that does not exist in a test body is exit 2 with missing-package / module-not-found, not 1", "a beforeAll importing a missing package, next to a real assertion failure, is exit 2, not 1" | `tooling/speckit/bin/story-test.sh` (`RESOLUTION`, `resolutionSignal`, `vitestSignal`, `logic`) |
| R1-02 | fixed: no behaviour change, so no red. The three rules now have tests, and the runner header names them. The contract row text was settled by the operator in `33350d1` | `story-test-exit.test.mjs` "svelte-check with tool exit 1 with no diagnostic / a COMPLETED count that disagrees with the diagnostics parsed / a diagnostic line that cannot be parsed is exit 2, saying so"; each output trips only its own rule, so removing a rule makes its case 0 or 1 | `tooling/speckit/bin/story-test.sh` (header) |
| R1-03 | deferred: the operator's, not the implementer's (hygiene deferral, `3e50484`); this fix touches no hygiene finding | none | none |
| R1-04 | fixed: the shape already matched; a test now holds it (no red, no behaviour change) | `story-test-exit.test.mjs` "an outside[] entry has exactly file null, exit and signals, and its 2 is the tool exit" | none (test only) |
| R1-05 | no change (the review asked for none) | none | none |
| R1-06 | no change: phase 3 removes it (the review's note) | none | none |
| R1-07 | fixed: a lone hook error is a file-level error with signal `other` (or its resolution signal), and `logic.unhandled` stays empty | `story-test-exit.test.mjs` "a failing beforeAll (assertions skipped) / a failing afterAll (assertions passed) alone is exit 2 as a file-level error with signal other, and unhandled stays empty" | `tooling/speckit/bin/story-test.sh` (`logic`) |

For the operator: to label a failing `afterAll` (file `failed`, a message, its assertions passed, `numFailedTests` 0)
as a file-level error, the runner treats "a failed file with a message and no failed assertion" as a file-level
error. This is a little wider than the amended contract row, which names "no assertions" and "every assertion
skipped or todo". The exit is 2 either way, because the contract's fallback already covers it; only the label moves
from `unhandled` to the file. Proposed contract wording for the vitest 2 column: "a file `failed` with a message and
no failed assertion (none, all skipped or todo, or a failing `afterAll` after they passed): file-level error".
A failed file with a non-resolution message next to a failed assertion stays 1 (tested: "a failed assertion next to
a non-resolution file message (afterAll) stays exit 1").
