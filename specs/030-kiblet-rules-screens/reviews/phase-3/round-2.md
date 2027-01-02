---
phase: 3
round: 2
reviewer: reviewer-renata
verdict: changes_requested
base: b72633df1c69dc535bcc0f7018bc15e4f8497fb7
head: 720be3570eca0dde52b62c8046d7a1c585fd67b5
tdd_check: pass
lenses: [security, lit, a11y, visual, docs-hygiene]
architecture_receipt: architecture-2.json
architecture_digest: sha256:ca6f420c750f8171015919bac45d03d096528c77195173203b5e29765d1e3e04
---

# Phase 3 review, round 2

## Findings

Lines are those of the candidate. `parts/` is `packages/studio-rules/src/elements/studio-rules-screen/`.

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| ARCH-005 | blocking | contract-fidelity | architecture | packages/studio-rules/src/elements/studio-rules-screen/proposal-parts.ts:159 | The modal now names the projects of a public preview, but gives no warning when such a name has a hidden character. The name has its mark, "Approve" is offered, and that yes covers these projects. FR-009 asks for the warning before the text for every name from Kiblet, projects included. The names came on the screen with the fix of R1-05. | Count the names in `variant.projects` for the field `project` of the warning of that part, and show the warning before the names, not after them. Do it so that the public-projects modal of phase 4 can use it. Start with a failing case in `covered.test.mjs` for a public and for a private project. |
| R2-01 | blocking | contract-fidelity | security | packages/studio-rules/src/elements/studio-rules-screen/proposal-parts.ts:233, :382 | Two relatives of ARCH-005, both tried in the browser. (a) A link that is left out of the preview and is not one of the links of the rule is shown with its mark and without a warning; "Approve" is offered. `hiddenFields(there)` reads `variant.rule`, never `variant.leftOut`. FR-009 names the link part and the public preview. (b) The confirmation of a rejection shows the text of the rule with its mark, but the warning of the modal is gone. FR-009 asks for it before the text. | (a) Count kind, rule, version and part of each link in `leftOut` for the field `links` of the warning of that part, unless the rule itself has the same link and so the same warning. (b) Show the warning for the text before the text in the confirmation, also if only Kiblet names it. Start with a failing case for each. |
| R2-02 | blocking | contract-fidelity | a11y | packages/studio-rules/src/logic/session.ts:231 | R1-01 is only partly fixed. `present()` treats a message as seen as soon as the tabs are there, even if it was never on the screen or never announced. Tried: the person answers B in the modal, `stored` closes it, and the result of A comes in the next update. B is never announced, and while the dialog is still closing it cannot be seen. The same for two results 0, 30 or 150 ms apart without a modal, and for a message that was held back when the next result comes up to 300 ms after closing. From 400 ms on both are heard. The library needs about 300 ms before it announces, and a notice that is removed earlier says nothing. A host that supplies each answer as it arrives does exactly this. FR-018 asks that every result is shown and announced; the fix note says "only messages that were on the screen are replaced". | Do not replace a message before it could be seen and announced. One way without a clock: a new message replaces only those that were there when the person last did something (opened an item, chose a tab, pressed), and else stands beside them. Start with failing tests in `session-proposal.test.mjs` and in `announce.test.mjs`: an answer in the modal with another result right after it, with motion; and two results in two updates one after the other. The random sequences must use the same rule. |
| R2-03 | note | a11y | a11y | packages/studio-rules/src/elements/studio-rules-screen/mosaic-parts.ts:130 | New with the fix of R1-02: with two messages, "Close this message" on the first one announces the second one again (heard twice). The messages are a plain list, so the second one gets a new element at the place of the first. Plan D15: once. | Use `repeat` with the number of the result as key. It belongs in the fix of R2-02, because two messages will be more usual then. Test closing the first of two. |
| R2-04 | note | a11y | a11y | packages/studio-rules/src/elements/studio-rules-screen/state-parts.ts:60 | Older than this round. If Kiblet goes offline or the sign-in ends while an answer is on its way, the modal keeps saying "on its way" (right, row 1), and after closing the state is never announced. `announce` is then set on an old element, which the library ignores. The comment "With an open modal the modal announces the state" does not hold in row 1. The focus goes to the heading of the state, so it is not lost completely. | Key this notice like the reading state, and announce it after closing only if the modal did not say it. |
| R2-05 | note | contract-fidelity | security | packages/studio-rules/src/elements/studio-rules-screen/proposal-parts.ts:334 | Last relative of ARCH-005: an unknown state of a rule that has a hidden character is shown with its mark and no warning. No answer is offered there, and FR-009 does not name the state. | Add the state to `hiddenFields()` in the same fix, or say why not. |
| R2-06 | note | contract-fidelity | lit | packages/studio-rules/src/elements/studio-rules-screen/proposal-parts.ts:170 | Links are compared with `JSON.stringify`, which depends on the order of the fields in the object; `sameItem` does not. With another order in `leftOut` the modal says "There it says something else: No links" about a link that is only left out. It shows too much, not too little. | Compare them as `differences.ts` does. |
| R2-07 | note | test-quality | lit | packages/studio-rules/test/browser/covered.test.mjs | Code of the fix round that can be changed without a failing test: a warning of the preview is dropped although its text is not that of the rule, when both have a hidden character in the same field; private projects listed under "These projects get this"; "Public projects you make later get this"; the own project under another name; the text of the message taken from the modal; the number of the result in the key of the state. The first one protects a yes. | Test the first one in this fix round, because ARCH-005 and R2-01 change the same lines. The others in phase 4, which uses these parts. |
| ARCH-006 | note | other | architecture | packages/studio-rules/src/elements/studio-rules-screen/proposal-parts.ts:159 | Andy's note: if the rule's own project is no longer public in `view.projects` while the details still say that it is, the modal says so only until the person goes on. The error is on the careful side. | Take the short way in `whose()` only if `publicNow` of that project is not false, and add this case to the test. It fits in the fix of ARCH-005. |
| ARCH-007 | note | other | architecture | specs/030-kiblet-rules-screens/tasks.md | Andy's note: the deferred points of round 1 have no task. | Take each into the work of its phase by name when the phase starts, R1-11 and the first cut of plan D10 before the other work of phase 4. |

## Contract fidelity

- **Every text from Kiblet and its warning.** Followed from each call of `exactText()` to `hiddenFields()`, and tried in
  the browser where it was not plain.

  | Text | Warning |
  |---|---|
  | Rule in question: text, reason, source, files, kinds, links with kind and part, project, proposer, priority | yes |
  | Version in force; text of a clash, of a partly replaced rule, of an ending rule and of what waits there | yes, each before its text |
  | The part that is replaced | yes, as "a link" |
  | Preview: text, reason, priority, project, kinds, files, links | yes, or once for the rule if it is the same |
  | Preview: names of its projects, also in the sentence "is public now" | **no**, ARCH-005 |
  | Preview: links that are left out | **no**, unless the rule has the same link: R2-01 |
  | Confirmation of a rejection | **no**, R2-01 |
  | Unknown state | **no**, R2-05 |
  | Rule that public projects lose | shown a second time; the warning is at its first place above |
  | Tile: text and project | yes, "Check the text", also for fields that the tile does not show and for the cut part of a text |
  | Short message | mark in brackets; FR-009 asks for a warning only in the modal |
  | Address when offline | from the host, not from Kiblet |
  | People who approved | not shown in this phase; phase 4 needs them in `hiddenFields()` |

  The line with the project and the proposer is the start line and stands above the warning, as before. The warning names
  both fields and is before the text of the rule. This is taken as what FR-009 asks for.
- **`last`.** It is read for showing and for the text of a message, by no answer. An answer needs `shown` with content, and
  the same text again is still a change (tested). It is dropped when a modal opens or closes.
- **What is visible.** `isVisible()` compares the templates and values of the two states, so it cannot disagree with what
  is shown. The test changes each part of the data alone; its exceptions are named and each is used.
- **Messages.** Held back behind a modal, offline and in one update: right. One after the other: R2-02.
- **Keys and focus.** Enter that is held is stopped only on buttons and only when repeated. Two separate presses send two
  events for "Try again", "Check the address" and "Sign in again"; the fix note says so, but the operator has not
  accepted this in writing. It stays a note, as in round 1.
- **Deferred points.** R1-11, the rest of R1-12, ARCH-003 and ARCH-004 of round 1 were looked at again. None is unsafe in
  this phase: with R1-11 the rule that ends is on the screen, only the sentence about public projects is missing.
- **Lenses.** No I/O, no new dependency, no change outside the package and the spec folder since round 1, no secret or
  machine path. The amber mark is the library's own status.

## Test quality

- `red-fix-1.log`: 33 failed tests, all with `ERR_ASSERTION`, each for a missing behaviour of its finding.
- After the red commit only `covered.test.mjs` changed: three tests were added, no line was removed. The fix note names the
  one for the sentence about an invisible change. That test fails without the sentence and if it is always said (tried).
- No test is skipped, focused or without an assertion. The stronger US2-7 test has every field with both values (R1-06).
- The random sequences for messages keep their own record, but take "the tabs are there" as "seen", like the code. So they
  could not find R2-02.
- 16 mutations of the fix round in a disposable clone, each with the test files that belong to it: 9 were caught. Of the
  7 others one changes nothing (`last` is also dropped on closing); the other six are in R2-07.

## Checks run

Candidate 720be3570eca0dde52b62c8046d7a1c585fd67b5, in clean clones, Node 22.24.0 (CI pins 22.22.2), Chromium
159.0.8154.112, 4 cores.

| Command | Result |
|---|---|
| `pnpm --filter @ocelle/studio-rules check` | pass, 131 s with probes beside it: types, 303 logic and 285 browser tests, none skipped |
| `pnpm test:scripts` | pass, 1656 tests |
| `pnpm lint`, `lint:styles`, `lint:no-io`, `lint:data-driven` | pass |
| `pnpm manifest:check` | pass |
| `pnpm hygiene` | pass |
| `pnpm test:no-io`, `test:data-driven`, `test:terminology` | pass |
| `pnpm vendor:check` | pass |
| `tdd-check.sh 3` | pass, run again in a clone because the committed result names 2fc47dd85f2f4c57897389bee9b9aeacc4baf0b0 |
| `architecture-check.sh phase-status 3` | not ready: 1 blocking finding, no operator decision due |
| `pnpm test:story-flow` | not run: no tooling changed |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | not run: no Rust or Cargo file changed |
| `gate-proof` legs, `contract` and mission-shell suites | not run: none of their files changed |
| Pixel comparison | not run: plan D11. No new pictures were looked at in this round |
| WebKit or another engine, a real screen reader | not run: only Chromium is available; announcements were read from the live regions |

## Earlier findings

| Round 1 | Now | Evidence |
|---|---|---|
| ARCH-001 | resolved for the sequence it names | The held-back message and the own one are both there and announced; tests in both files. The order in which the other result comes second is R2-02 |
| ARCH-002 | resolved | Warning for marks and for fields that only Kiblet names, for each part, also without another difference. The names and left-out links are ARCH-005 and R2-01 |
| R1-01 | partly resolved | One update and offline: yes. One after the other with the tabs there: R2-02 |
| R1-02 | resolved | Closes only its own message, focus on the tab. Side effect: R2-03 |
| R1-03 | resolved | The sentence only after `signed-out`; four cases tested |
| R1-04 | resolved | Silent behind the modal, once after closing, for "out of date" and the reading state; caught by mutation |
| R1-05 | resolved | Projects, whose part and links are shown, also after going on |
| R1-06 | resolved | Every field with both values |

Notes: R1-07, R1-08, R1-10 and R1-13 are done. R1-09 is done for a held key. R1-12 is done in part, as its fix note says.
