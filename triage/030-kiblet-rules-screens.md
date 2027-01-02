---
triage: 030
issues: [190]
decision: mission
class: governance-security
areas: [lit, frontend, a11y, visual, security, ci-perf, docs-hygiene]
target: "kiblet-rules-screens"
in_scope: [190]
out_of_scope: [187, 188, 189, 191]
semver: minor
spec_prompt: "Mission per triage 030 for #190 (epic #187): build the Rules screens RUL-02-04 and RUL-06-12 (mosaic with three tabs, one modal per item, add and change forms) as studio- Lit elements on @ocelle/* only, with TypeScript view types and made-up fixtures in the screens' package, data in through properties and one exact studio- intent per action out; no password field, no I/O, and no change under crates/, apps/desktop, apps/dashboard, Cargo files or packages/mission-shell (generated typings included); extend the manifest gate narrowly, test-first with a plant, so studio- events are accepted and sk- stays enforced for existing elements; the plan proposes one isolated way to show and test only these screens (stories, browser tests, axe, visual) that gives usable red/green evidence and never reports a dormant gate as passed; missing library elements become recorded component gaps."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-30T02:56:30Z
---
# Triage 030: The Rules screens, a mosaic with one modal per rule

## Issues read

- **#190** (open; labels accessibility, enhancement, ocelle; no comments, no sub-issues, no linked pull request): show
  the rules as a mosaic and open each one in a modal, with fixture data. It lists the required behaviour, five
  acceptance criteria and the verification.
- **#187** (open epic; no comments): names #190 as its part that can start now. Rust code and the Tauri wiring are on
  hold. The link is in the text only: GitHub records no parent for #190.
- **#188** (open): the operator decided on 30 December 2026 that the password is typed in a small window of the desktop
  host, outside the webview, and that the loopback dashboard gets no Rules section in the first version.
- **#189** and **#191** (open): the wire format with the Rust side, and the desktop connection. Both come later.
- Operator note: screens only, with made-up data; nothing under `crates/`, `apps/desktop`, `apps/dashboard`, Cargo
  files or `packages/mission-shell` changes; the mosaic and the modal are approved, layout and words; only
  `@ocelle/*` elements and `studio-` names; a missing library element becomes a recorded component gap; the plan must
  propose a clean way to show and test only the new screens.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| `docs/design/rules/` | design | input | The approved layout and wording. Its README lists where the prototype is not the design. |
| #188 | issue | decided input | No screen has a password field. Its amendment text does not block fixture screens. |
| #189 | issue | follow-up | Makes the wire format and the Rust side; the view types of #190 may change there. |
| #191 | issue | follow-up | Connects a real Kiblet. On hold. |
| #14, #77 | issues | later consumer | The frame and the sidebar that will hold the Rules entry. #190 only supplies the number of waiting items. |
| #9 | issue | neighbour | Moves the older screens to `--ocelle-*` tokens. The new screens start on them and do not wait. |
| #69, `gates/dormant.json` | issue, config | constraint | Browser tests, Storybook, visual and the workspace typecheck are dormant until #9 to #14. |
| `scripts/check-manifest.mjs` | gate | blocks as is | Refuses every event that does not start with `sk-`. |
| `scripts/typings.mjs` | generator | conflicts with the scope | Writes every mission-ui element into `packages/mission-shell/src/generated/elements.d.ts`. |
| `tooling/speckit/bin/story-suites.mjs` | flow tooling | blocks as is | No suite covers mission-ui tests. |

No spec, op or earlier triage covers these screens, so there is nothing to fold into.

## Facts checked

Checked at `9ca7df99`. The first three were run on a throwaway copy with one small `studio-` element in mission-ui.

1. **The manifest gate refuses the required names.** It failed with `event 'studio-probe-open' must start with 'sk-'`.
   This gate is active in CI and the constitution (VI) requires `studio-` for new code, so the gate must change. A
   separate package does not avoid it: by its source, the gate scans `packages/*/src` and refuses an event that the
   mission-ui manifest does not declare.
2. **A new mission-ui element changes the shell.** `scripts/typings.mjs` added it to the generated typings of
   mission-shell. `pnpm manifest:check` fails when that file is stale. With the file updated, svelte-check fails in
   `src/intents/coverage.ts` until the shell's intent table has a row for the event; without the element it is clean.
   This conflicts with "nothing under `packages/mission-shell` changes".
3. **Stylelint** accepted `gap: var(--ocelle-space-4)` and refused `color`, as intended (project CSS is layout only).
   No need to change it was found. This was not a full check of every property the screens may use.
4. **The story flow gives no evidence for these tests.** For a changed `packages/mission-ui/test/*.test.ts`,
   `story-suites.mjs` selects `mission-shell` and lists the test as `uncovered`. `docs/development-workflow.md`
   ("Known limitations") says that is an unusable result (exit 2), so no phase could show red before green.
5. **What CI runs.** Active: hygiene, rust, contract, mission-shell, eslint, stylelint, no-io, data-driven, manifest,
   vendor and supply-chain, with their proof. Dormant: typecheck, storybook-build, unit-tests and visual. A green CI
   therefore says nothing about the behaviour, accessibility or look of the new screens.
6. **The shared setup cannot be reused as it is.** `packages/mission-ui/src/index.ts` registers all older elements, and
   the shared Storybook preview imports `@spec-kitty/*`, which no longer exists.
7. **The library has** `ocelle-action-row`, `ocelle-dialog`, `ocelle-tabs`, `ocelle-facts`, `ocelle-notice`,
   `ocelle-pill-tag` and the form elements in `vendor/ocelle`. Whether a large tile is possible was not checked.

## Decision and class

**Decision: `mission`, class `governance-security`, semver `minor`.**

- Mission: new user-visible behaviour, new public elements and events, several user stories and an open design question
  (how to show and test the screens in isolation).
- The product part alone would be `feature`. The work cannot land without changing an active required gate (fact 1), and
  usable evidence probably needs a change in `tooling/speckit/` (fact 4). `classes.json` puts anything that decides what
  may merge under `governance-security`, and in doubt the heavier class applies.
- Not `cross-runtime-contract`: nothing in `contracts/` or on the Rust side changes, and no host uses the events yet.
  The types describe what a screen shows. #189 takes up the contract.
- Not `architectural`: no responsibility moves between screen, shell, host and core. If the plan chooses a new package,
  that is a package-structure decision, which the plan must say; this class already includes the landing review and
  Architect Andy's reviews.

Areas: `lit` (the screens), `frontend` (Storybook or lint configuration), `a11y`, `visual`, `security` (a required gate
and flow tooling), `ci-perf` (the gate's plant and any new check) and `docs-hygiene` (gap records and docs).

This class does not add the `testability` lens that `feature` has. The plan review should still ask whether each
requirement can fail a test first.

Minimum agent calls (`review-plan.mjs`): 20 for one phase, 3 for each extra phase.

**Lighter alternative for the operator:** split the work. A small `governance-security` mission first changes the gate
and the test route; the screens then follow as a `feature` mission. The product review gets lighter, but there are two
missions, and the screens wait for the first.

## Scope

In scope (#190):

- The mosaic with the tabs waiting, approved and questions, the modals, the confirmations, the add and change forms, and
  the empty, loading, error and offline states: RUL-02 to RUL-04 and RUL-06 to RUL-12.
- The view types and made-up fixtures, in the screens' package and outside `contracts/`. They include long text,
  markup, right-to-left text and invisible characters.
- One bubbling, composed `studio-` intent per action, with the identifier of the version on the screen.
- The narrow manifest gate change, with a failing test and a plant first. `sk-` stays required for existing elements.
- One isolated way to show and test only these screens, and what the story flow needs to record red and green from it.
- Component gaps, recorded for the design library.

Out of scope: `crates/`, `apps/desktop`, `apps/dashboard`, Cargo files and `packages/mission-shell`, generated files
included; any password field or connection form (RUL-01, RUL-05); I/O; the sidebar entry; the wire format (#189);
search, filters, earlier versions, projects and keys, and approving several rules at once; moving older screens to
Ocelle; re-activating the shared dormant gates.

## Risks and open questions

- **Q1 (plan): how do the new elements stay out of the shell?** (a) Give them their own entry and manifest, which the
  gate checks and `typings.mjs` does not read. (b) Leave them out of the shell typings by an explicit list that ends when
  the shell hosts them. (c) Allow the generated file and the intent rows to change. Recommended: (a) or (b). Option (c)
  breaks the operator's boundary and needs their explicit yes.
- **Q2 (plan): where do the screens live?** In mission-ui with a separate entry, or in a new `@ocelle/studio-*` package.
  Neither may import the older elements.
- **Q3 (plan, operator): how are the screens shown and tested, and does CI run it?** The proposal must cover a type
  check, browser tests, axe and visual baselines. Without a CI job the results are local evidence only and must be
  reported so. A new job needs its plant and proof entry and adds CI time. Recommended: one small job for these screens
  only, if its measured cost is acceptable.
- **Q4 (operator, when it comes up): the large tile.** If the library cannot make it, the normal tile is used and the gap
  is recorded, as #190 says. The result then differs from the approved picture.
- **Q5 (spec): what do the screens do when a fresh proof is needed?** RUL-05 is outside the screens. The spec should say
  that an approval only sends its intent, and which waiting or refused state the screen can show afterwards.
- **Risk: a weaker gate.** Accepting any prefix, or skipping the new elements, would hide real errors. The tests must show
  that a wrong prefix, an undeclared event and a stale manifest still fail.
- **Risk: a yes to something not seen.** Invisible characters, a changed version and a lost answer need tests with exact
  payloads, including that closing the modal sends nothing.
- **Risk: a browser for the tests.** #69 records that the pinned Chromium could not be downloaded in the flow's
  environment, and none was found in the default Playwright cache during this triage. Check this before the plan relies
  on browser tests.
- **Risk: record numbers.** 028 is used on another branch and 029 is expected for #188 (#61), so this record is 030.
- Not run: the older tests, Storybook, the visual checks and the full CI gate set.
