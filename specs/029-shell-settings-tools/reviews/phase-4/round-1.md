---
phase: 4
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 0171f7d0e0441a85afa2cf9df7dbe789ca3a7c6f
head: 0d898dd30e6bbcf9b93cf9023dc855d6e63ed815
tdd_check: pass
lenses: [svelte, lit, a11y, visual]
architecture_receipt: architecture-1.json
architecture_digest: sha256:64f806e23b3976a2ba94ab7d7c4b3da2bfe5020aa62a199291b5f99627b8ba0a
---

# Phase 4 review, round 1

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| ARCH-001 | blocking | test-quality | architecture | packages/mission-shell/test/shell/intents.test.ts:365 | (Architect Andy) The intent sweep `intents.test.ts` still pins the pre-phase table: 40 pairs, 23 event names and 9 hosting tags at lines 365-368, and 40 counted at line 438. It has no EXPECTATIONS entry for the five `studio-external-tools-screen` pairs. So the R5-10 non-vacuity guard fails as soon as #14 re-runs it, and the new pairs have no mounted-shell sweep case. I confirmed it on HEAD: the file is not in the phase diff and has no `studio` match, while `INTENT_PAIRS` now has 45 pairs. | (Andy's remedy) In the phase fix loop, amend `intents.test.ts` to the new table (45 pairs, 28 events, 10 hosting tags, 45 counted). Add one EXPECTATIONS entry per `studio-external-tools-screen` pair that asserts `settingsIntent` or `openDiagnostics`. Record it in the phase evidence as an amended test, as was done for `typings.test.mjs`, and name the sweep in `handoff-14.md`'s re-run list so #14 runs it. |
| R1-01 | note | a11y | a11y | packages/mission-ui/src/elements/studio-external-tools-screen/studio-external-tools-screen.ts:451 | Each row head holds `ocelle-status-indicator label=<status label>` (line 451) and `ocelle-pill-tag` with the same text (line 452). A labelled indicator is exposed as an `img` with that name (vendor `ocelle-status-indicator.js`, `expose(accessibleName(label))`). `ocelle-disclosure` names its `<summary>` from the slotted `summary` content, so I expect the row header's accessible name to read the status twice, for example "Git Available Available". I did not measure this in an accessibility tree; it comes from reading the vendor source. `render.test.ts:162-170` pins the indicator's `label` to the pill text. | Consider leaving the indicator unlabelled (decorative) while the pill carries the text, and amending the render test to assert that instead. Confirm with the summary's computed name. Not required for acceptance. |
| R1-02 | note | contract-fidelity | lit | scripts/manifest-rules.mjs:14 | `eventPrefixProblem` accepts the bare name `studio-`, with nothing after the prefix (my probe), as it accepted `sk-` before this phase. Nothing ties the prefix to the element's tag either: an `sk-*` element may now declare a `studio-*` event. Neither breaks R12 or constitution VI as written. | None required. A later tightening could require at least one character after the prefix. |

## Contract fidelity

- **Events (contracts/external-tools-screen.md § Events).** The element dispatches only the five 030 intents, at
  `studio-external-tools-screen.ts:348-373`. Each uses a literal name and the detail `intentDetail` returns. No detail
  is built at the dispatch site. `intentDetail` (`external-tools-row.ts:274-284`) builds each payload in the table
  from 030's constants: `SCHEMA_VERSION`, `SCOPES`, `LOCATION_FIELD_PREFIX`/`SUFFIX` and `SOURCE_KINDS`. My
  `scanDispatches` run over the element finds exactly those names and no problem. The six `ocelle-*` events are
  stopped at the render root (lines 83-90, 215-227). There is no `studio-open-setup-guidance` in the manifest or the
  table.
- **Rendering rules.** Controls are gated by `offerAction` (`offeredControls`), Rescan by `tools.scan`, and paths by
  `tools.edit-path`. The flags match the contract: busy for a control's own pending request, disabled behind a gate.
  Focus after a result goes to the draft field after Apply and to the Automatic segment after Reset, and stays on
  Browse after a cancelled browse. Notices are rendered without `announce`, failures are not set as the form input's
  `error`, and one polite live region is cleared before each text. The live region is driven by
  `requestAnimationFrame` rather than timers, which `lint:no-io` accepts. The copy table matches § Copy row for row:
  leads, sentences, status keys and labels, impact over 030's `viewingImpact`, the files-only sentence through the
  `specify` tool constant, and the presentation texts.
- **Shell wiring.** `table.ts` maps the four forwarded intents to `settingsIntent`, which passes them undecoded to
  `port.intent`. `studio-open-diagnostics` goes to `openDiagnostics` (`shell-controller.ts:908-914`), which navigates
  only after `port.decodeDiagnostics` succeeds and while the offer includes `diagnostics`. The `toolsIntentNames`
  type-level check pins the keys to 030's `IntentName`. `HostingTag` gains the tag. `MissionShell.svelte` renders the
  element from `snapshot.settings.tools` (Svelte 5 `$derived`) and otherwise keeps `<Screen>`. So the intent table
  maps every studio-* event the screen sends (svelte lens).
- **Manifest gate (R12).** I checked the extraction into `scripts/manifest-rules.mjs` against the diff: `scanSource`
  moved verbatim, with `failures` renamed to `problems`. Only the prefix regex widened, to `(sk|studio)-`. I probed
  the boundary with my own valid and invalid cases in a scratch script, without committing them:
  - refused: `studio_x`, `Studio-x`, `xstudio-y`, `studio` and `ocelle-button-activate`;
  - refused: template-literal, element-access, two-argument and variable-held dispatches;
  - accepted: a literal and an `as Event` cast;
  - the gate is not weaker than its rule (R1-02 is a note).
- **Kiblet rule (lit/svelte lenses).** Apply and Reset fire only from a press on that row's control. No intent comes
  from a timer, start-up or loop. `willUpdate` reacts to row state without dispatching anything.
- **Scaffold deviation.** The scaffold declares one property, `status`, so the generated typing passes lint. It is
  recorded in the scaffold commit and the evidence and has no behavioural effect. I accept it.

## Test quality

- **Red (tdd-check on HEAD 0d898dd3: pass, problems []).** The red commit `00a3e19b` exits 1. The final tests:
  - on base exit 2, for missing relative modules only (FR-018);
  - on the scaffold `e2e837c4` exit 1;
  - on HEAD exit 0.

  The logic files fail on the scaffold's `not implemented` throws or on their assertions. I found no module, syntax
  or setup error in `red-phase.log`. `check-manifest.test.mjs` fails on the `studio-x` plant. The scaffold adds
  signatures only: every function throws, the element renders nothing, and the commit has no test file.
- **Tests changed after red** (`git diff 00a3e19b..HEAD`). There are two replacements, each with a reason in the
  `e914810f` body:
  - `events.test.ts:106-117`: the old positive control contradicted the contract's "every `ocelle-*` event is
    stopped". It now dispatches from the host, and a new test asserts that an inner Ocelle event is stopped. This is
    stricter.
  - `a11y.test.ts:87-96`: the old reading of the inner control's text was always empty, because the text is in a
    `<slot>`. `buttonName` now also asserts that there is no inner `aria-label` and that a default slot exists. This
    is stricter.

  Two more files changed and neither is a loosening. `settings-story-catalogue.test.mjs` is extended in green, as
  T045 plans. `typings.test.mjs` was amended in the red commit to the new counts, with the reason recorded.
- **No weak patterns.** The new files have no `skip`, `only`, `todo`, snapshot, conditional assertion or swallowed
  error. Every test asserts observable output, such as payloads, DOM, focus, live-region text and route
  notifications. Positive controls are present: the event list, the desktop tab-through and the literal dispatch.
- **Coverage.**
  - US3 AS1/AS2: the degraded rows give three distinct labels and impacts.
  - US4: editing, Test and Apply gates, Browse, Reset, focus.
  - US5 AS1: a dashboard tab-through with 0 mutating or probing controls.
  - SC-005: element cases.
  - FR-039: decode and offer paths in `settings-intent-table.test.ts`.
  - Keyboard: Enter, Space, Enter on the header.
  - Error paths: every code by kind, the decode refusal, and cancelled, stale and capability-missing.

  The mounted-shell sweep of the new pairs is missing (ARCH-001).

## Checks run

All checks ran on candidate `0d898dd30e6bbcf9b93cf9023dc855d6e63ed815` (clean tree apart from the tdd-check evidence
this round rewrote):

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 4` | pass (head 0d898dd3, problems []) |
| `pnpm --filter @moes-media/mission-shell test:logic` | pass: 38 files, 1019 tests |
| `pnpm --filter @moes-media/mission-shell typecheck` | pass: svelte-check 0 errors, 0 warnings |
| `pnpm lint` | pass |
| `pnpm lint:no-io` | pass |
| `pnpm lint:data-driven` | pass |
| `pnpm lint:styles` | pass |
| `pnpm manifest:check` | pass (manifest gate ok; `elements.d.ts` current) |
| `pnpm test:scripts` | pass: 1598, 0 fail |
| `npm run hygiene` | pass: 0 findings, sync-check in sync |
| `node --test scripts/typings.test.mjs` | pass: 13 |
| `tooling/speckit/bin/architecture-check.sh phase-status 4` | exit 2: 1 blocking finding (ARCH-001), digest bound above |
| Quickstart phase 4: `pnpm --filter @moes-media/mission-shell exec vitest run --project unit` on the five `studio-external-tools-screen.*.test.ts` | not run: the `unit` project fails to start in this container (Vite resolve error in its Svelte plugin path, exit 1, no tests collected), as the evidence records |
| The same five files with a scratch-only Vitest config (same `test/setup/browser.ts`, Playwright with the installed Chromium headless shell, no Svelte plugin; not committed) | pass: 5 files, 78 tests |
| Mounted-shell External tools flows, story review, SC-004 measured on SET-S-12/SET-S-26, visual baselines | not run: `@spec-kitty/elements` absent, `unit-tests`, `storybook-build` and `visual` dormant. This not-run list is in plan.md Phases row 4, approved by the operator (`approvals.md`, plan rows) |

## Earlier findings

None: this is the first round of phase 4.
