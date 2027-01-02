---
verify: 4
input_digest: sha256:74a1f1b81dc55df39f3851acbc98654d40e781ac282f531fc3ab8121d14d0705
---

# Squad round 1: verify 4

50 confirmed findings: 49 resolved, 1 unresolved (PLAN-SECURITY-1-003).

The changes since verify 3 (fixes-4.md) were read against the other artifacts. Judged anew: PLAN-CORRECTNESS-1-001,
PLAN-CORRECTNESS-1-003, PLAN-SECURITY-1-003, PLAN-VISUAL-1-001, PLAN-VISUAL-1-004, PLAN-A11Y-1-007 and PLAN-LIT-1-009.
For the others the text that resolves them is unchanged, so the earlier reason is repeated.

"Probed" means the probe of verify 1; it was not run again. "Model" means, in PLAN-CORRECTNESS-1-001 and
PLAN-SECURITY-1-003, a new small model written for this file and run outside the repository, and in the other rows the
model of verify 2, which was not run again. The new model has one preview that names one project, rows 1, 4, 11, 14 and
15, a loss, `no-proof`, closing and opening, and a host that follows duty 4, with every order of up to seven events. It
does not cover changed details, the other rows, or a proof (duty 3); those were judged by reading.

- **In the screen**: no sequence leaves a yes open after a change that the screen was given.
- **Between screen and host**: one gap, see PLAN-SECURITY-1-003.
- **Locked out for good**: never. But if the host supplies only `projects`, the first yes after "Go on with the new
  state" is always refused once with `no-proof`, because it names the old number. The rule proposed in the row ends
  this too.
- **Noted, not counted**: D15 keys a notice by `order` or `status`. A second flag that changes while row 11 is already
  shown has neither, so it is not announced again. No yes is open then.

| ID | Status | Reason |
|----|--------|--------|
| PLAN-ARCHITECTURE-1-001 | resolved | Option (b): D17 and contracts/story-suite.md limit the exception to two names, two importers and one suite; R2, row VIII and the file table are corrected. Probed: a failing test with Vite and Chromium logs only these two packages, from `playwright-core/lib/` and `vite/dist/node/`, both inside the allowed directories. The change in R2 repairs a broken line only; exits and importers are the same. |
| PLAN-ARCHITECTURE-1-002 | resolved | A suite of its own, taken out of `node`; the inputs that select it and the effect on other missions are named (D17, contracts/story-suite.md). It lands test-first in phase 1. |
| PLAN-ARCHITECTURE-1-003 | resolved | contracts/ci-gate.md: the two test tokens are messages of failing assertions, the third is a type name; a local proof leg must pass before phase 6 ends. |
| PLAN-ARCHITECTURE-1-004 | resolved | D18: the package joins `lit` and leaves `frontend`, with a test, the lens text and its copies in the file table, in phase 1. |
| PLAN-ARCHITECTURE-1-005 | resolved | D5 uses `[data-exact]` without `class=`; R6 names the eslint template rules. |
| PLAN-ARCHITECTURE-1-006 | resolved | D5 has the two leak plants (another file, another value), in phase 2 and the file list; R6 gives their cost. |
| PLAN-ARCHITECTURE-1-008 | resolved | § Phases says that the test support, gallery page and stubs go into the scaffold commit, also later changes to them. |
| PLAN-ARCHITECTURE-1-009 | resolved | Structure Decision "Docs" puts the package into the lit pin rule of docs/ci.md; the file is in the list. |
| PLAN-CORRECTNESS-1-001 | resolved | The snapshot holds the preview and now also `reach`, the public flag of each project in it (data-model.md, plan.md D4). `reach` is taken over, kept and compared with the preview, so a private project that becomes public leads to row 11 although the preview is the same (FR-017), also when the change came while the preview was `unread`. A preview without content is still no difference; row 14 decides. Model: row 15 appears only with the agreed preview and flags, and every state reached can get back to a stored yes. |
| PLAN-CORRECTNESS-1-002 | resolved | Row 7 counts an answer in the details only for a waiting rule; the column "For" gives the scope of each row; a test takes an approved rule with an answer to row 15. |
| PLAN-CORRECTNESS-1-003 | resolved | `Snapshot.project` keeps the chosen project with its flag as shown and as agreed, also for a new rule; `publicStatement` comes from the snapshot; story `form-project-became-public`. `reach` is empty in a form, which has no preview, and does not compete with it. |
| PLAN-CORRECTNESS-1-008 | resolved | `QuestionSummary` is defined with id, number, title, file and `hiddenCharacters`. |
| PLAN-FRESH-1-001 | resolved | Each settled result has an end. `signed-out` ends in row 2 as soon as `status` is `ready` and was `signed-out` at some time since the answer was sent (`Sent.signedOut`), so `offline` in between does not matter; a result that arrives after the new sign-in locks nothing. Both have a test. Model: no state stays locked. |
| PLAN-FRESH-1-002 | resolved | Content `gone` carries `order` and ends the loss (row 4), row 8 has the sentence, host duty 5 supplies it. |
| PLAN-FRESH-1-003 | resolved | § Order, D3 and host duty 1: a detail or preview takes its number when its read starts, a result when it is supplied; a late, older detail is tested. The new exception for `newer-version` and `record-changed` does not touch the rule for a loss. |
| PLAN-FRESH-1-004 | resolved | (1) Row 5 ends with details that differ from `agreed`, whatever their `order`, so details supplied with the refusal lead to row 11; going on ends the refusal. (2) After closing, the refusal is kept for `next`, and the message or a remaining tile opens `next`; intents.md and host duty 6 agree. `rule-ended` stands above row 8. Tests cover both orders, open and closed, the old item gone, answered or still listed, a form and U. Model: every path for a waiting rule leads to row 15 or 8. |
| PLAN-FRESH-1-006 | resolved | `no-proof` is the first row of "What a refusal adds", with its sentence and all actions that the row allows; story `waiting-no-proof`. |
| PLAN-FRESH-1-008 | resolved | D5 "Shortening" cuts inside a plain piece at a grapheme boundary and never splits another piece; the three tests are named. |
| PLAN-FRONTEND-1-007 | resolved | Option (a): toggles in a named group with its error text, kinds that do not fit stay pressed, free kinds and files one per line, all in `ocelle-disclosure` (D6); the gap and the difference are in the spec and D12; name, error and focus are tested. |
| PLAN-FRONTEND-1-009 | resolved | D2: `step(session, event, { status, view })`. |
| PLAN-LIT-1-001 | resolved | D5 "Copying": only a selection that touches `[data-exact]`, never an event from a form field; browser tests for both field elements. |
| PLAN-LIT-1-002 | resolved | Every mark has `dir="ltr"`, with a fixture. Probed: a Hebrew text that begins with U+200B and such a mark is laid out from right to left. |
| PLAN-LIT-1-005 | resolved | `Answer.yes` replaces the reserved name and R6 is corrected. Probed: the data-driven gate reports nothing for the types of data-model.md, and still reports a member named `approved`. |
| PLAN-LIT-1-006 | resolved | D6 uses text areas; § Drafts keeps the original until that field is edited and says when editing removes a carriage return; both tests are named. |
| PLAN-LIT-1-007 | resolved | D5 "Tiles". Probed: the button's name is `label` with the mark's words in brackets; place, date and tags are its description. |
| PLAN-LIT-1-009 | resolved | contracts/intents.md limits the contract to `studio-` events, forbids hosts to use or cancel library events, and counts only `studio-` events in tests. The new sentence on "read the preview again" fits FR-013. |
| PLAN-A11Y-1-001 | resolved | A second focus table for changes without closing, a start line as the target when no better one exists, a browser test per row, and no test may end on `body` (D16). |
| PLAN-A11Y-1-002 | resolved | D16: the dialog stays rendered, the target is applied on `ocelle-dialog-close` after the element's own update, tiles are in a keyed `repeat`, and the rows are tested in both motion settings. |
| PLAN-A11Y-1-003 | resolved | D15 names the states that announce and where, a new notice for each `order`, and tests that read the live region, also for two equal refusals and after closing. |
| PLAN-A11Y-1-006 | resolved | D7: default rules plus `target-size`, incomplete results printed, and a self-test page that must be reported. |
| PLAN-A11Y-1-007 | resolved | Option (a): 320 x 256 is in FR-028, SC-006, the Edge Cases, D7 (`reflow.test.mjs`) and phase 6, with Tab and scrolling into view. D7 now names the longest modal, `fixture-very-long-text`, which is a row of the catalogue. |
| PLAN-CI-PERF-1-002 | resolved | SC-009 is no committed test but a recorded check at the final commit, with command, output and commit. The command now also covers `packages/mission-ui` and `gates/dormant.json` (FR-033); it was run on this branch and prints nothing. |
| PLAN-CI-PERF-1-003 | resolved | Leg goal of 6 minutes with setup, `all` under 8, local times at the end of phases 3 and 5, timeouts from the measured leg, and what is cut in which order (D10). |
| PLAN-CI-PERF-1-004 | resolved | contracts/manifest-check.md: the fast tests cover rules 2 and 3 and the comparison of rule 4; the scan is proven by the plant. |
| PLAN-CI-PERF-1-006 | resolved | `scripts/gate-proof/gate-proof.test.mjs` is in the file list and is the red test of the gate (D10). |
| PLAN-DOCS-HYGIENE-1-001 | resolved | `README.md` and `docs/development-workflow.md` are in the file list with what changes, and docs are in phase 6. |
| PLAN-DOCS-HYGIENE-1-002 | resolved | The exception is E-47 in D5, decision 3, the file list and Complexity Tracking. |
| PLAN-DOCS-HYGIENE-1-003 | resolved | spec.md § Context links the full commit. Probed: both versions can be read without an account and differ only in the description of `hiddenCharacters`, as the sentence says. |
| PLAN-DOCS-HYGIENE-1-004 | resolved | D12 and the file list cover `docs/design/rules/README.md`: the decision of #188 and the link to the gap record. |
| PLAN-DOCS-HYGIENE-1-006 | resolved | D11 cites `gates/dormant.json` and #9 to #14; #69 is no longer named. |
| PLAN-SECURITY-1-001 | resolved | D5 puts each raw hidden character into a box of its own and tests the three characters with a neighbour. Probed: U+202E, and U+2069 with U+202E, show the stored order with the marks in place and the neighbour unchanged; without the box both are reordered. |
| PLAN-SECURITY-1-002 | resolved | "What a refusal adds": a refusal can only take away from what rows 9 to 15 offer, with tests for each result with rows 11 to 15. The narrower row 14 only takes away more; "Approve without the public project" needs no preview and stays. |
| PLAN-SECURITY-1-003 | unresolved | `shown`, FR-013 and FR-022 still agree, but the state that is shown now includes `reach`, and `shown` does not identify it: the preview keeps its number when only a flag changes. Host duty 4 compares with the flag supplied "with the preview of that number", which is not always the one on the screen. Model: preview 1 is supplied while X is public; X becomes private, the host supplies `projects`, the person goes on; X becomes public again, and the yes, naming preview 1, is sent before the screen has that change. The flag equals the one supplied with preview 1, so duty 4 lets the yes pass, and X gets the rule although the screen listed it apart as private. If the duty means the flag supplied last, a yes on its way while the host supplies a flag passes in the same way. So the host still cannot tell which state the yes was for (plan.md D2). Enough would be: when the flag of a project in a supplied preview changes, the host supplies `projects` and that preview under a new number in the same `view`; duty 4 then compares with that number. Model with this rule: no such sequence. |
| PLAN-SECURITY-1-004 | resolved | Option (b): decision 1, D10, Complexity Tracking, contracts/ci-gate.md and R7 say that only the revision is pinned and the bytes are not checked; docs/ci.md will say so. |
| PLAN-SECURITY-1-005 | resolved | Hidden is defined by Unicode properties plus named blank signs, minus named exceptions, with a test over every code point. Probed: 4,273 code points; the 13 visible signs are the listed ones, the other `Cf` signs outside "default ignorable" stay hidden. |
| PLAN-VISUAL-1-001 | resolved | D7 "Steps": press, fill and supply through the public surface, `ready` or `failed`, and visible words asserted before axe and measuring. The new `supply` for a test's own data uses the same surface. |
| PLAN-VISUAL-1-002 | resolved | D7 "Measuring" covers every element that can scroll sideways in all open shadow roots, with a self-test in an open dialog. |
| PLAN-VISUAL-1-003 | resolved | D6 gives the column counts, `layout.test.mjs` reads columns, span and order, and its assertion gives the token. |
| PLAN-VISUAL-1-004 | resolved | contracts/story-catalogue.md has 117 different rows (1, 41, 37 and 38 per phase, counted by script), compared with the stories in both directions and with a number; the table of numbers and plan.md agree. The completeness check now also covers each state of a scenario, FR-020, FR-021 and the Edge Cases; the catalogue and D7 agree. |
| PLAN-VISUAL-1-005 | resolved | D11 "End of this exception", Complexity Tracking and docs/ci.md: the pull request that re-activates `visual` adds these stories, width tags and baselines. The new first line of Complexity Tracking counts its four rows correctly and changes no end. |
