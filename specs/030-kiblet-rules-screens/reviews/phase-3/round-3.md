---
phase: 3
round: 3
reviewer: reviewer-renata
verdict: approved
base: b72633df1c69dc535bcc0f7018bc15e4f8497fb7
head: 74f9537a6befed6c755afd3406597bfac4b67e1a
tdd_check: pass
lenses: [security, lit, a11y, visual, docs-hygiene]
architecture_receipt: architecture-3.json
architecture_digest: sha256:6394b0738090ae8a4f0d3d5d9a5333f1bf1042fb444a7333266873b2d6e3656b
---

# Phase 3 review, round 3

## Findings

No blocking finding. Lines are those of the candidate.

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R3-01 | note | contract-fidelity | security | packages/studio-rules/src/logic/publicreach.ts:13 | A rest of ARCH-006. The flag of the rule's own project is known only if the preview names that project. If it does not (an empty preview, or only a part for later projects), the details alone count: with `docs-site` private in `view.projects`, the modal says "The project is public" and the yes carries the statement. The modal goes back to this also after the person went on with "docs-site is private now", if such a preview follows; row 11 then says that the rule changed, but not that the project counts as public again. Tried in the browser; a test expects the first case. FR-014 asks for a project that is public. It is a note because it needs a preview that does not name the project it was made for, the modal says what the yes carries, and it is not new with this fix round. | Keep the own project's flag from `view.projects` in the snapshot also when the preview does not name it, or write in data-model.md that Kiblet's preview always names it and what the screen does otherwise. Decide it with ARCH-009, which changes the same function. |
| R3-02 | note | docs-hygiene | a11y | specs/030-kiblet-rules-screens/spec.md:60 | US1-4 says that a short message stays until the person closes it "or the next one replaces it". The code now keeps two messages side by side until the person does something, which round 2 asked for because of FR-018. This rule, and its limit of about 0.3 s when a tile is opened right after a message appears, are only in the code and in the fix note. | Write the rule and the limit into data-model.md, "Session", when phase 4 adds its messages. |
| R3-03 | note | docs-hygiene | docs-hygiene | packages/studio-rules/src/defaults/words.ts:202 | The new constant `TEXT_FIELD` stands between `FIELD_NAMES` and its comment, so that comment now stands at the wrong constant. | Move the constant above that comment. |
| ARCH-008 | note | other | architecture | packages/studio-rules/src/elements/studio-rules-screen/proposal-parts.ts | Andy's note: if the rule's own project is not public any more, the sentence that another project is public or private now can show a name with a hidden character without a warning. Only "Go on with the new state" is offered there, and no yes covers that name. | Decided: start of phase 4, with a case for changed flags. |
| ARCH-009 | note | other | architecture | packages/studio-rules/src/logic/publicreach.ts | Andy's note: a project that is not in the list counts as private also for what is lost, so the modal does not say that public projects may lose the version in force. | Decided: start of phase 4, with R1-11. |

## Contract fidelity

- **The yes and the public statement (FR-014).** `asNow()` is used by the row, by the intent and by what is shown. Followed
  for the flags `true`, `false` and `null`, with the preview there, being read and unread. A private project never becomes
  public by it. A flag that changes leads to row 11 first. `preview: null` without the statement is what
  contracts/intents.md asks for. The one gap is R3-01.
- **Warnings (FR-009, FR-010).** Names of projects, links that are left out, the confirmation and the unknown state now
  count. The warning of a part stands before its names. A text is left out of it only if the rule shows the same text in
  the same field, where the first warning already names it. The rest is ARCH-008.
- **Messages (FR-018).** Two results 0, 30, 150, 300 and 600 ms apart, with and without a modal, with and without motion:
  in all 20 runs each is announced once and both are visible.
- **States of the whole screen (plan D15, US7-4, US7-6).** Offline and an ended sign-in, with and without an answer on its
  way: announced once in total, the focus is on the heading of the state after closing, and a state that comes again is
  announced again.
- **US1, US2, US7 and the tasks.** T024 to T038 are ticked and their work is there. For US1, US2 and US7 the changes of
  this round were read against the scenarios, and the full suites ran; the earlier rounds compared the rest. Nothing is
  missing that is not deferred by name. Two presses of "Try again", "Check the address" and "Sign in again" still send two
  events (R1-09), which touches no yes.
- **Deferred points.** R1-11, ARCH-008, ARCH-009, the first cut of plan D10 and the rest of R1-12 open phase 4; ARCH-004
  goes to phase 5. None is unsafe in this phase.
- **Lenses.** No I/O, no new dependency, no secret or machine path. Nothing outside the package and the spec folder
  changed since base.

## Test quality

- `red-fix-2.log`: 26 failed tests, all with `ERR_ASSERTION`.
- After the red commit 66ee1c3 no test line was removed; 66 lines were added in three files.
- The random sequences for messages now follow "what was there when the person last did something", with a record of their
  own. The new ones for the statement reach a yes with and without it more than 100 times each.
- No test is skipped, focused or without an assertion.
- 27 mutations of the fix round in a disposable clone, each with the test files that belong to it: all were caught. They
  cover the names, the left-out links, the confirmation, the state, the messages, the flags, the preview in the yes, the
  keys and the place of an announcement.
- `covered.test.mjs` puts a hidden character in one text after the other, but with flags that do not change. So it cannot
  find ARCH-008.

## Checks run

Candidate 74f9537a6befed6c755afd3406597bfac4b67e1a, in clean clones, Node 22.24.0 (CI pins 22.22.2), 4 cores.

| Command | Result |
|---|---|
| `pnpm --filter @ocelle/studio-rules check` | pass, 143 s: types, 321 logic and 307 browser tests, none skipped |
| `pnpm test:scripts` | pass, 1656 tests |
| `pnpm lint`, `lint:styles`, `lint:no-io`, `lint:data-driven` | pass |
| `pnpm manifest:check` | pass |
| `pnpm hygiene` | pass |
| `pnpm test:no-io`, `test:data-driven`, `test:terminology` | pass |
| `pnpm vendor:check` | pass |
| `tdd-check.sh 3` | pass, run again in a clone because the committed result names 553f780a0d9218e6e0afdd0df0abdbcd9eeb8a94; only review files changed since |
| `architecture-check.sh phase-status 3` | ready, no blocking finding |
| `pnpm test:story-flow` | not run: no tooling changed |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | not run: no Rust or Cargo file changed |
| `gate-proof` legs, `contract` and mission-shell suites | not run: none of their files changed |
| Pixel comparison | not run: plan D11. No new pictures were looked at; the operator's answer is for 4a736de |
| WebKit or another engine, a real screen reader | not run: only Chromium is available; announcements were read from the live regions |

## Earlier findings

| Round 2 | Now | Evidence |
|---|---|---|
| ARCH-005 | resolved | Public and private names count and the warning is before them; caught by mutation |
| ARCH-006 | resolved for a preview that names the project | After "Go on" nothing says that it is public, and the yes has no statement and no preview; eight mutations caught. The rest is R3-01 |
| ARCH-007 | resolved | The orchestrator has named what opens phases 4 and 5 |
| R2-01 | resolved | Left-out links count, once if the rule has the same one; the confirmation has the warning, also if only Kiblet names the text |
| R2-02 | resolved | The 20 runs above, the new tests and the random sequences; three mutations caught. The limit in the fix note is acceptable: it needs an action of the person within 0.3 s, and the message was on the screen |
| R2-03 | resolved | Each message keeps its element; caught by mutation |
| R2-04 | resolved | See the states of the whole screen above; four mutations caught |
| R2-05 | resolved | "its state" is in the warning; caught by mutation |
| R2-06 | resolved | Links are compared with `equal()`; caught by mutation |
| R2-07 | resolved | All six places have a test |
