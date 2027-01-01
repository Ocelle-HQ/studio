# Phase 3 evidence: External tools session

Phase base: `bcc3fa2c09d96ee0b0e051256b4942b8880feb5a` (`base.sha`, phase 2 approved; `base.sh 3` re-run before any
change, same sha). Scaffold: `71e29e52` (`scaffold.sh 3`: `recorded` true, `tests_touched` false). Red commit:
`89f24497`. Implementation: `2f56fb54`.

## T052: scaffold

Signatures only: mission-ui `src/logic/external-tools-types.ts` (the nine view types of data-model "Where types live",
types only), mission-shell `src/settings/subjects.ts` (neutral values) and `src/settings/external-tools.ts`
(`not implemented` throws), the phase 3 members of `SettingsPort`, and inert implementations in
`createSettingsSession(host, options)`, which did not load `external-tools.ts` yet. Every pre-existing check passed
on the scaffold (`test:logic` 31 files and 732 tests, `typecheck` 0 errors, `lint`, `lint:no-io`, `lint:data-driven`),
030's `settings-surface.test.ts` unchanged.

Two choices made in the scaffold, for the reviewer:

- The phase 3 members of `SettingsPort` are **optional** members. The fake ports of the phase 1 and 2 tests
  (`settings-navigation`, `settings-offer`, `settings-overlays`, `settings-sidebar-model`) are typed `SettingsPort`
  and list only the offer members, so required members would have broken `typecheck` on files this phase may not
  amend (FR-004, SC-003). The controller calls each member only when it is present.
- `SettingsPort` gains **`toolsRoute(tool)`** beside the members of the data-model table. `ExternalToolsView.expandTool`
  is "the route tool, applied on the first accepted inventory and on in-section route changes" (data-model, FR-041),
  but the table's `enterTools(binding)` passes no tool and no member covers an in-section route change, which reads
  nothing (FR-035). The controller calls `enterTools(binding)` then `toolsRoute(tool)` on entry, and `toolsRoute(tool)`
  alone on a route change within the section. This is an internal TypeScript interface (no contract, no 030 surface).

## T031: red

`red.sh 3 phase` on `89f24497`: `tests_only` true, `red` true, `recorded` true, exit 1 (`red-phase.log`). The run set
was the mission-shell suite only (the phase range changes only mission-shell and mission-ui sources and mission-shell
tests): svelte-check exit 0, and the logic project exit 1 with exactly the five phase files failing, 74 tests, every
one on an `AssertionError` (no module, syntax, type or setup error; the 29 other logic files exit 0):

- `settings-tools-session.test.ts` 25, `settings-tools-intents.test.ts` 27, `settings-tools-stale.test.ts` 15: the
  inert scaffold makes no host call and shows the neutral view (for example `expected +0 to be 1`,
  `expected 'loading' to be 'error'`, `expected '' to be 'settings.read'`). Each release of a held answer first
  asserts the call was made (`held test calls: expected 0 to be greater than 0`), so a missing call fails on an
  assertion, not inside the test host. Every refusal test carries a positive control (a valid intent is sent, or the
  visit is loaded), so none passes on the inert scaffold.
- `settings-composition.test.ts` 5 (the new External tools cases: no reads, `settings.tools` absent) and
  `settings-module-graph.test.ts` 2 (`external-tools.ts` not reached from the session; `controller/snapshot.ts` has no
  type-only edge to the view types).

The red commit changes no file in `packages/mission-ui/test/` (`git diff --name-only bcc3fa2c..HEAD --
packages/mission-ui/test` is empty).

One red test was corrected in green, stricter and with every assertion kept (commit body of `2f56fb54`): the OQ-1 case
used the fixture host's dashboard inventory, whose rows list no `set-custom-path`, so its refusal would have been the
row's, not the capability's; it now answers the desktop rows without locations and asserts they list
`set-custom-path` and `reset-to-automatic`.

## T035: checks on the phase head

Tested candidate: `2f56fb54` (`feat(029-shell-settings-tools): phase 3 — external tools session`).

| Check (quickstart, CI-gated) | Result on `2f56fb54` |
|---|---|
| `pnpm --filter @moes-media/mission-shell test:logic` | pass: 34 files, 806 tests (030's `settings-surface.test.ts` unamended and passing) |
| `pnpm --filter @moes-media/mission-shell typecheck` | pass: 0 errors, 0 warnings |
| `pnpm lint` | pass |
| `pnpm lint:no-io` | pass |
| `pnpm lint:data-driven` | pass |
| `pnpm lint:styles` | pass |
| `pnpm manifest:check` | pass (manifest gate ok; `elements.d.ts` current) |
| `pnpm test:scripts` | pass: 1591 tests |
| `npm run hygiene` | pass: 0 findings (sync-check in sync) |

SC-008 diff (quickstart § Diff check): merge base with `origin/main` `650f6fc8a14ddf4d0241255f8a35c1b4977e75a1`;
`git diff --name-only 650f6fc8a14ddf4d0241255f8a35c1b4977e75a1...HEAD -- contracts/ packages/mission-ui/src/contract/
packages/mission-shell/src/core/host.ts` prints nothing (empty, as expected).

No pre-existing test changed in this phase: `settings-composition.test.ts` and `settings-module-graph.test.ts` gained
new `describe` blocks and one type import; no existing case or helper was edited.

## Supplementary and not run

Phase 3 has no supplementary browser test and no frame-level check (plan.md "Phases", phase 3: "—"). Nothing of this
phase is reported "not run" beyond the items quickstart already lists for other phases.

Carried to phase 4 (its tasks, not open items of this phase): `MissionShell.svelte` still creates the session as
`createSettingsSession(options.host ?? {})`, so in the mounted shell `diagnosticsLink` stays false until phase 4 passes
`inDevelopment`, and the External tools section renders its placeholder until phase 4 renders the screen from
`settings.tools`.
