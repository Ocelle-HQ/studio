---
phase: 2
round: 1
reviewer: reviewer-renata
verdict: approved
base: 3ba8c91376318cc36ad074e19746d41baa867014
head: f9783bad901ce9d27cec9ae8dd1fb19987649672
tdd_check: pass
lenses: [security, lit, frontend, a11y, visual, ci-perf, docs-hygiene]
architecture_receipt: architecture-1.json
architecture_digest: sha256:a6b5e93ef97ae95e26d1cd2a615b1027c4fd933712eadbe3026e0f3cae4a7888
---

# Phase 2 review, round 1

## Findings

No blocking finding.

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | note | test-quality | lit | packages/studio-rules/src/elements/studio-rules-screen/studio-rules-screen.ts:38 | No test holds the copy listener or `exactTextStyles` on the real element: with either removed, both browser test files still pass. They use the gallery's sample element, which adds its own listener and styles. The screen shows no text from Kiblet yet, so nothing is wrong for a person today. No task of phase 3 names such a test. | In phase 3, with the first rule text on the screen: copy a text with a hidden character from `studio-rules-screen` itself, and assert that its line breaks are shown. |
| R1-02 | note | test-quality | frontend | packages/studio-rules/src/elements/studio-rules-screen/exact-text.ts:75 | Five parts of the copying and marking code can be removed without a failing test: the check for a selection beyond this root, the check that literal text is selected, the line break between two blocks, the joining of layout white space, and `dir="ltr"` on a mark in brackets. The test "a selection beside the text is copied by the browser itself" passes without the check it names, because it trims the result. | In phase 3, add a case for each: two fields of a rule, a selection with one end outside the screen, a right-to-left text that begins with a hidden character in a tile. Make the named test tell the two ways of copying apart. |
| R1-03 | note | contract-fidelity | frontend | packages/studio-rules/src/elements/studio-rules-screen/exact-text.ts:73 | "Select all" while nothing in the screen has the focus gives the marks and ordinary spaces instead of no-break spaces: the event does not reach the shadow root. FR-012 has no such exception. The listener follows plan D5, which puts it on the shadow root, so this is a limit of the approved plan and not a fault of the code. The package's README states the copying without the limit. After a click in the text, "Select all" copied the text correctly. | In phase 3, either cover this way of copying or record the limit with the ones of research R7 and in the README. |
| R1-04 | note | other | security | stylelint.config.mjs:1107 | E-47 is matched by the end of the path, so a file `studio-rules-screen/exact-text.ts` in another package's `src/elements/` passes too (tried in `packages/mission-ui`). All earlier exceptions are matched in the same way, and both plants of plan D5 hold. | None for this phase. |
| ARCH-001 | note | other | architecture | packages/studio-rules/src/elements/studio-rules-screen/exact-text.ts:47 | Andy's note: the older form of `getComposedRanges` is not covered. Confirmed with a stand-in for that form in Chromium: the listener throws, so the browser's own copy is not replaced. Not blocking: no host uses the element yet, research R7 records other engines as untested, and the element shows no text from Kiblet in this phase. | Fix it in phase 3, starting with a failing test that uses such a stand-in, as the orchestrator plans. A real webview is still to be tested with #191. |
| ARCH-002 | note | other | architecture | tooling/speckit/test/story-test-fixtures.test.mjs:389 | Andy's note: the green commit changes a flow test that no task names. The reason is in the commit message, no assertion changed, and `pnpm test:story-flow` passes at the candidate. | Name the file in the phase's report. |

## Contract fidelity

- **Hidden characters (FR-008, FR-011, data-model.md).** `pieces()` follows the table: the properties, the three blank
  signs, the 13 visible signs, line feed, tab, carriage return, ordinary emoji without tag characters, and unusual spaces
  beside another space. The names, `plainText()` and the shortening at 280 units follow plan D5. Texts of 50,000 to
  100,000 units took 0.2 s or less.
- **Literal text (FR-007, FR-012).** Every piece is a Lit text binding. Boxes, `dir` and marks are as in D5. Own probes
  of copying gave the original characters for a backwards selection, a selection over two lines, a text with spaces and
  line feeds at both ends, and the fallback without `getComposedRanges`. The limits are R1-03 and ARCH-001.
- **Manifest check.** The four rules and the package table match contracts/manifest-check.md; the results for mission-ui
  keep their rules and exit codes. The drift line now names the file. Own cases: an event with a name that is not a
  literal, an undeclared `studio-` event and `new Event` failed; a declared and sent `studio-` event passed.
- **E-47.** Other values of both properties, `word-break`, a colour and a length failed in the file itself.
- **Types.** `types.ts` has the fields of data-model.md and contracts/intents.md.
- **Test scripts.** `test:logic` and `test:browser` exit 1 with a reason when there is no test file.
- **Constitution.** No I/O in `src/`; the clipboard is written only in the person's own copy event. The progress bar,
  notice and marks are library elements. `axe-core` 4.14.1 is an exact development dependency and is not shipped.
- **Scope.** All 14 tasks are ticked and their work is present. The one changed file outside their paths is that of
  ARCH-002. Every commit is signed off.
- **Lenses a11y and visual.** `screen-reading` was looked at in dark at 390 pixels; the sample page with marks in light.
  axe with `target-size` found nothing on the story or on the sample page, in light and dark.

## Test quality

- The scaffold has no test file. Its stubs of the package's modules do nothing beyond returning their input or an empty
  value; the gallery and test support are those of T011.
- In the red log all five files of the package and `manifest-rules.test.mjs` fail by assertions, exit 1, none is 2. The
  cases that pass there are the ones the tasks name, and cases without a mark.
- No test file of this phase changed after the red commit. `story-test-fixtures.test.mjs` changed as in ARCH-002; four of
  its cases failed in the red run because the new package had no test in that fixture.
- In the check's own red run `terminology.test.mjs` failed too: another test file had planted and removed a source file at
  that moment. It is not part of this phase, and it passes at the candidate.
- No skipped, focused or assertion-free test.
- 23 mutations in a disposable clone: 13 were caught, among them each part of the hidden-character rules, the zone of
  dates, the prefix rule and the package match. Of the ten that survived, seven are in R1-01 and R1-02. The other three:
  the check for form fields, which the check for literal text also covers; the reading state shown for every `status`,
  whose other states come in phase 3; and `announce` on the notice, which T030 tests.

## Checks run

Candidate f9783bad901ce9d27cec9ae8dd1fb19987649672, in clean clones (the mission-shell typecheck and `phase-status` in the checkout itself), Node 22.24.0 (CI pins 22.22.2), Chromium 159.0.8154.112.

| Command | Result |
|---|---|
| `pnpm --filter @ocelle/studio-rules check` | pass, 20 s: types, 88 logic and 34 browser tests, none skipped |
| `pnpm test:scripts` | pass, 1656 tests |
| `pnpm test:story-flow` | pass, 65 tests |
| `pnpm manifest:check` | pass |
| `pnpm lint`, `lint:styles`, `lint:no-io`, `lint:data-driven` | pass |
| `pnpm test:no-io`, `test:data-driven`, `test:terminology` | pass |
| `pnpm hygiene` | pass, 0 findings |
| `pnpm vendor:check` | pass |
| `gate-proof.mjs leg --gate manifest` | proven, 7 plants, 34 s |
| `gate-proof.mjs leg --gate stylelint` | proven, 17 plants, 136 s |
| `pnpm typecheck` (whole workspace) | exit 2, a dormant gate (`gates/dormant.json`): two mission-ui tests import a file that does not exist. The same two errors at the base commit. `studio-rules` passes |
| `pnpm --filter @moes-media/mission-shell typecheck` | pass |
| `architecture-check.sh phase-status 2` | ready, no blocking finding |
| `tdd-check.sh 2` | not run again by this review. The committed result says pass for 407732e1e692497093e5ac384c37e6ebd83b718c; the commits after it add only files in `reviews/phase-2/` |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | not run by this review: no Rust or Cargo file changed. The recorded head run of `tdd-check` has the cargo suite passing |
| `contract` suite, mission-shell logic tests | not run by this review: no file of theirs changed. The recorded head run has both passing |
| `supply-chain/check.mjs --online` | pass, 0 entries, 63 crates. `axe-core` 4.14.1 is 44 days old and its integrity equals the registry's |
| Copying in WebKit or another engine | not run: only Chromium is available |

## Earlier findings

None: this is the first round.
