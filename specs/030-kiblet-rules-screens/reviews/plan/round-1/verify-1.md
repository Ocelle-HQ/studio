---
verify: 1
input_digest: sha256:f517836899cd7c1a55d9c57972ea644eb1a6ebdb515ac037157246cfbb3d6953
---

# Squad round 1: verify 1

50 confirmed findings: 47 resolved, 3 unresolved. "Probed" means tried again for this file, outside the repository, with
Node 22.24.0, the installed packages and Chromium revision 1243. All other rows are judged from the artifacts and the
repository's files.

| ID | Status | Reason |
|----|--------|--------|
| PLAN-ARCHITECTURE-1-001 | resolved | Option (b): D17 and contracts/story-suite.md limit the exception to two names, two importers and one suite; R2, row VIII and the file table are corrected. Probed: a failing test with Vite and Chromium logs only these two packages, from `playwright-core/lib/` and `vite/dist/node/`, both inside the allowed directories. |
| PLAN-ARCHITECTURE-1-002 | resolved | A suite of its own, taken out of `node`; the inputs that select it and the effect on other missions are named (D17, contracts/story-suite.md). It lands test-first in phase 1. |
| PLAN-ARCHITECTURE-1-003 | resolved | contracts/ci-gate.md: the two test tokens are messages of failing assertions, the third is a type name; a local proof leg must pass before phase 6 ends. |
| PLAN-ARCHITECTURE-1-004 | resolved | D18: the package joins `lit` and leaves `frontend`, with a test, the lens text and its copies in the file table, in phase 1. |
| PLAN-ARCHITECTURE-1-005 | resolved | D5 uses `[data-exact]` without `class=`; R6 names the eslint template rules. |
| PLAN-ARCHITECTURE-1-006 | resolved | D5 has the two leak plants (another file, another value), in phase 2 and the file list; R6 gives their cost. |
| PLAN-ARCHITECTURE-1-008 | resolved | § Phases says that the test support, gallery page and stubs go into the scaffold commit, also later changes to them. |
| PLAN-ARCHITECTURE-1-009 | resolved | Structure Decision "Docs" puts the package into the lit pin rule of docs/ci.md; the file is in the list. |
| PLAN-CORRECTNESS-1-001 | unresolved | The snapshot now holds the preview, so a changed preview is seen. But the change brings a new contradiction. `shown` is the last render, `reading` and `unread` never replace content in `agreed`, and `sameItem` compares everything. So when a preview that had content is read again ("Read it again" after a loss asks for it too), `shown.preview` is `reading` or `unread`, differs from `agreed`, and row 11 wins over row 14: the modal says that the item changed. "Go on with the new state" cannot end this, because `agreed` keeps the old content. If the preview stays `unread`, "Read it again" is not offered, against the spec's Edge Cases (a failed preview is named and can be read again). Missing: a preview without content is no difference for row 11, so that row 14 decides; a test with a preview that had content and is then `reading` and `unread`. |
| PLAN-CORRECTNESS-1-002 | resolved | Row 7 counts an answer in the details only for a waiting rule; the column "For" gives the scope of each row; a test takes an approved rule with an answer to row 15. |
| PLAN-CORRECTNESS-1-003 | resolved | `Snapshot.project` keeps the chosen project with its flag as shown and as agreed, also for a new rule; `publicStatement` comes from the snapshot; story `form-project-became-public`. |
| PLAN-CORRECTNESS-1-008 | resolved | `QuestionSummary` is defined with id, number, title, file and `hiddenCharacters`. |
| PLAN-FRESH-1-001 | unresolved | Each result now has an end, but that of `signed-out` misses a normal path. It ends when "`status` changes from `signed-out` to `ready`". If Kiblet does not answer right after the new sign-in, `status` goes `signed-out`, `offline`, `ready`. That change never happens, row 2 stays true, and closing does not end it, so the item or the form stays locked, as the finding says. Missing: it ends as soon as `status` is `ready` after it was `signed-out`, whatever came between; a test with `offline` in between. The ends of the other results are sound. |
| PLAN-FRESH-1-002 | resolved | Content `gone` carries `order` and ends the loss (row 4), row 8 has the sentence, host duty 5 supplies it. |
| PLAN-FRESH-1-003 | resolved | § Order, D3 and host duty 1: a detail or preview takes its number when its read starts, a result when it is supplied; a late, older detail is tested. What this means for `newer-version` is judged under PLAN-FRESH-1-004. |
| PLAN-FRESH-1-004 | unresolved | The refusal rows now stand above row 8 and an open modal moves to `next`. Two gaps remain. (1) The section says that the host supplies the details of `next` with the refusal and that row 11 then shows them. By § Order these details have the number of their read's start, which is lower than that of a refusal supplied together with them. Row 5 needs a greater one, so it says "Read it again" although the new version is there. The same holds for `record-changed` (host duty 6). (2) The move is described only for "the open item". If the refusal arrives after closing, nothing says that the message opens `next`. With the old `id`, a detail `gone` or an answered version ends row 5, and row 7 or 8 offers only closing, against US3-5, US3-8 and FR-020. Missing: a rule under which details supplied with the refusal count (for example, row 5 asks if there are details of `next`, or for a question another `seen`; or the host starts the read after it has supplied the refusal), the same for "goes on with" in the table of ends, and what a message with this refusal opens; tests for both. |
| PLAN-FRESH-1-006 | resolved | `no-proof` is the first row of "What a refusal adds", with its sentence and all actions that the row allows; story `waiting-no-proof`. |
| PLAN-FRESH-1-008 | resolved | D5 "Shortening" cuts inside a plain piece at a grapheme boundary and never splits another piece; the three tests are named. |
| PLAN-FRONTEND-1-007 | resolved | Option (a): toggles in a named group with its error text, kinds that do not fit stay pressed, free kinds and files one per line, all in `ocelle-disclosure` (D6); the gap and the difference are in the spec and D12; name, error and focus are tested. |
| PLAN-FRONTEND-1-009 | resolved | D2: `step(session, event, { status, view })`. |
| PLAN-LIT-1-001 | resolved | D5 "Copying": only a selection that touches `[data-exact]`, never an event from a form field; browser tests for both field elements. |
| PLAN-LIT-1-002 | resolved | Every mark has `dir="ltr"`, with a fixture. Probed: a Hebrew text that begins with U+200B and such a mark is laid out from right to left. |
| PLAN-LIT-1-005 | resolved | `Answer.yes` replaces the reserved name and R6 is corrected. Probed: the data-driven gate reports nothing for the types of data-model.md, and still reports a member named `approved`. |
| PLAN-LIT-1-006 | resolved | D6 uses text areas; § Drafts keeps the original until that field is edited and says when editing removes a carriage return; both tests are named. |
| PLAN-LIT-1-007 | resolved | D5 "Tiles". Probed: the button's name is `label` with the mark's words in brackets; place, date and tags are its description. |
| PLAN-LIT-1-009 | resolved | contracts/intents.md limits the contract to `studio-` events, forbids hosts to use or cancel library events, and counts only `studio-` events in tests. |
| PLAN-A11Y-1-001 | resolved | A second focus table for changes without closing, a start line as the target when no better one exists, a browser test per row, and no test may end on `body` (D16). |
| PLAN-A11Y-1-002 | resolved | D16: the dialog stays rendered, the target is applied on `ocelle-dialog-close` after the element's own update, tiles are in a keyed `repeat`, and the rows are tested in both motion settings. |
| PLAN-A11Y-1-003 | resolved | D15 names the states that announce and where, a new notice for each `order`, and tests that read the live region, also for two equal refusals and after closing. |
| PLAN-A11Y-1-006 | resolved | D7: default rules plus `target-size`, incomplete results printed, and a self-test page that must be reported. |
| PLAN-A11Y-1-007 | resolved | Option (a): 320 x 256 is in FR-028, SC-006, the Edge Cases, D7 (`reflow.test.mjs`) and phase 6, with Tab and scrolling into view. |
| PLAN-CI-PERF-1-002 | resolved | SC-009 is no committed test but a recorded check at the final commit, with command, output and commit. |
| PLAN-CI-PERF-1-003 | resolved | Leg goal of 6 minutes with setup, `all` under 8, local times at the end of phases 3 and 5, timeouts from the measured leg, and what is cut in which order (D10). |
| PLAN-CI-PERF-1-004 | resolved | contracts/manifest-check.md: the fast tests cover rules 2 and 3 and the comparison of rule 4; the scan is proven by the plant. |
| PLAN-CI-PERF-1-006 | resolved | `scripts/gate-proof/gate-proof.test.mjs` is in the file list and is the red test of the gate (D10). |
| PLAN-DOCS-HYGIENE-1-001 | resolved | `README.md` and `docs/development-workflow.md` are in the file list with what changes, and docs are in phase 6. |
| PLAN-DOCS-HYGIENE-1-002 | resolved | The exception is E-47 in D5, decision 3, the file list and Complexity Tracking. |
| PLAN-DOCS-HYGIENE-1-003 | resolved | spec.md § Context links the full commit. Probed: both versions can be read without an account and differ only in the description of `hiddenCharacters`, as the sentence says. |
| PLAN-DOCS-HYGIENE-1-004 | resolved | D12 and the file list cover `docs/design/rules/README.md`: the decision of #188 and the link to the gap record. |
| PLAN-DOCS-HYGIENE-1-006 | resolved | D11 cites `gates/dormant.json` and #9 to #14; #69 is no longer named. |
| PLAN-SECURITY-1-001 | resolved | D5 puts each raw hidden character into a box of its own and tests the three characters with a neighbour. Probed: U+202E, and U+2069 with U+202E, show the stored order with the marks in place and the neighbour unchanged; without the box both are reordered. |
| PLAN-SECURITY-1-002 | resolved | "What a refusal adds": a refusal can only take away from what rows 9 to 15 offer, with tests for each result with rows 11 to 15. |
| PLAN-SECURITY-1-003 | resolved | Option (a): `shown` in approve, give-to-public and save, host duty 4, and FR-013, FR-022 and the scenarios of the spec agree. The spec needs its new approval, as fixes-1.md says. |
| PLAN-SECURITY-1-004 | resolved | Option (b): decision 1, D10, Complexity Tracking, contracts/ci-gate.md and R7 say that only the revision is pinned and the bytes are not checked; docs/ci.md will say so. |
| PLAN-SECURITY-1-005 | resolved | Hidden is defined by Unicode properties plus named blank signs, minus named exceptions, with a test over every code point. Probed: 4,273 code points; the 13 visible signs are the listed ones, the other `Cf` signs outside "default ignorable" stay hidden. |
| PLAN-VISUAL-1-001 | resolved | D7 "Steps": press, fill and supply through the public surface, `ready` or `failed`, and visible words asserted before axe and measuring. |
| PLAN-VISUAL-1-002 | resolved | D7 "Measuring" covers every element that can scroll sideways in all open shadow roots, with a self-test in an open dialog. |
| PLAN-VISUAL-1-003 | resolved | D6 gives the column counts, `layout.test.mjs` reads columns, span and order, and its assertion gives the token. |
| PLAN-VISUAL-1-004 | resolved | contracts/story-catalogue.md has 101 different rows (1, 41, 32 and 27 per phase, counted), compared with the stories in both directions and with a number. For its next edit: a form that waits for a proof (US5-11), whose proof was not given (US5-12), or that is offline or signed out (US7-4, US7-6) has no row yet; phase 6 checks for such states. |
| PLAN-VISUAL-1-005 | resolved | D11 "End of this exception", Complexity Tracking and docs/ci.md: the pull request that re-activates `visual` adds these stories, width tags and baselines. |
