---
triage: 009
issues: [28, 30]
decision: mission
class: feature
areas: [frontend, a11y, ci-perf, docs-hygiene]
target: "mission-shell-follow-ups"
in_scope: [28, 30]
out_of_scope: []
semver: minor
spec_prompt: "Harden packages/mission-shell per triage 009: an explicit ShellOptions with an exact-keys type test and an exported MountedShell type (#30); the degraded chrome rule moved into chromeOf (#30); typed intent commands so a renamed detail field fails svelte-check (#30), and binding-test samples typed by the exported detail types (#28); a decision on routeChanged push or replace (#30); the degraded banner body latched or the re-announce recorded as accepted (#30); logic tests for the via hop, partial data and the epoch guards (#30); the self-checking control removed (#28); a payload-specific stylelint plant token (#28); the openExternalLink residual risks documented (#30). Leave the picker clock to #17, the fixture alignment, the --ocelle-* plant context to #9 and the navigation model as deferred, as the record says."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-21T15:40:48Z
---
# Triage 009: mission-shell follow-ups (typed intents, explicit options, snapshot chrome rule, test gaps)

## Issues read

Each item was checked against the current code. `HEAD..origin/main` is empty: this branch already contains
05ce681 (PR 53), and `git diff origin/main HEAD` touches none of `packages/`, `apps/`, `contracts/` or
`gates/plants/stylelint`. So every finding below holds on `origin/main` as well. The checks are on the code only;
no test was run here because the working tree has no `node_modules`.

A fact that decides much of the scope: on main, the `unit-tests`, `typecheck` (workspace-wide), `visual` and
`storybook-build` gates are **dormant** (`gates/dormant.json`). `packages/mission-ui` still imports `@spec-kitty/*`,
which PR 53 removed from the lockfile. The active `mission-shell` gate runs only `svelte-check` (whose `tsconfig.json`
includes `test/**/*.ts`) and the Node `logic` project. A browser test such as `test/binding.test.ts` or
`test/shell/*` mounts mission-ui elements. It is type-checked in CI, but it cannot run until #9-#14 move mission-ui
to Ocelle.

### #28 (enhancement, open): mission-shell test quality

| Item | State | Evidence |
|---|---|---|
| Self-checking control | **Open.** Deletion can be done now. A replacement that exercises the binding is blocked on #9-#14. | `test/binding.test.ts`, first `it`: sets and removes `loadingmore` itself. A replacement must run in the browser project, which is dormant. |
| Untyped samples | **Open and doable now.** | `samples: Record<string, unknown>` for `sk-search`, `sk-load-more` and `sk-filter-change`. `SkSearchDetail` and `SkLoadMoreDetail` (`sk-missions-screen.ts`) and `SkFilterChangeDetail` (`sk-filter-toggle-group.ts`) are exported. Because `svelte-check` covers `test/**`, a typed sample makes a renamed detail field fail the active `mission-shell` gate, even while the test itself cannot run. |
| Generic plant token | **Partly doable now.** A payload-specific token can be done now. The `--ocelle-*` context is **blocked on #9**. | `gates/plants/stylelint/plant.json`, last entry: `expectFailPattern: "property-allowed-list"` for `PlantStylelint.svelte.plant` (`color: #ff0000`). `stylelint.config.mjs` still allows only `var(--sk-*)` (`TOKEN_VALUE`), and no `--ocelle-*` token exists in `packages/` yet. The stylelint gate is active on main. |

Acceptance 1 ("renaming a detail field fails the binding test") can be met at type-check level now. At run time it
waits for the unit-tests gate to come back (#9-#14). Acceptance 2 can be met now.

### #30 (enhancement, open): mission-shell follow-ups

| Item | State | Evidence |
|---|---|---|
| Explicit `ShellOptions` | **Open.** | `src/ui/options.ts`: `Omit<ShellControllerOptions, 'afterRender'>`. `MountedShell` is declared in `src/ui/mount.ts` but not exported from `src/shell.ts`. Exporting it adds public surface to `./shell`. |
| Chrome error rule in the snapshot | **Open.** | `MissionShell.svelte` lines 101-105 derive `chromeStatus` and `chromeError` from `degraded`. `chromeOf` (`src/controller/snapshot.ts`) does not know the degraded state. |
| Typed intent details | **Open.** The issue's diagnosis needs one correction. | `INTENT_TABLE` handlers are typed by detail (`Handler<MissionUiIntents[T][E]>`). However, every `IntentCommands` method in `shell-controller.ts` takes `detail: unknown`, so the type is lost at the command boundary. The fix is there, or in the table by destructuring the typed fields, as the issue says. |
| Push or replace | **Open. A design question.** | `core/host.ts`: `routeChanged?(route: string)`. The README documents the replace rule for the canonical and default routes. Refresh fires `safeRouteChanged` for `artifacts` and `ops` (`shell-controller.ts` ~line 686). |
| Navigation model | **Deferred by the issue itself.** | `src/ui/navigation.ts`. "Revisit if a non-Svelte consumer appears": none exists, and none is planned in an open issue. |
| Degraded banner re-announce | **Open.** | `dataLoaded` (`snapshot.ts`) is recomputed per destination, so `bannerCopy` switches between the loaded and the `degradedWithoutData` body on navigation. The banner is `sk-notice` with `announce`. The latch can live in the snapshot and be tested in the `logic` project. |
| `via` hop unreachable | **Open.** | `resolveHandler` follows `via`. `bindIntents` listens only on `HostingTag`s, so shipped wiring never passes a nested tag. `controller.test.ts` line 657 calls `intent('sk-filter-toggle-group', …)`, but right after the hosting call with the same value, so a broken hop survives. |
| Partial data `.some` | **Open.** | `snapshot.ts` `dataLoaded` uses `.some`. The tests (`controller.test.ts` line 331, `connection.test.ts` lines 296 and 303) cover the "none" and "all" cases only. |
| `afterRender: () => tick()` | **Open. Blocked on #9-#14** for any test proof. | `test/shell/copy.test.ts` lines 3-5 record that it is verified by inspection. A proof needs a mounted Svelte shell (browser project, which is dormant). |
| Epoch guards | **Open.** | `shell-controller.ts` `onChange` and `onState` return on `mine !== epoch`. No logic test makes a released client emit after `setClient`. |
| Picker story clock | **Belongs to #17.** | `story-support.ts`: `FIXED_INSTANT = '2026-09-22T12:00:00Z'`. #17 already lists "Fix the picker story clock (#30)" with the baseline regeneration. The visual gate is dormant. |
| Fixture inconsistency | **Open, deferred** (see Scope). | `contracts/fixtures/mission-status.fixtures.json`: every `listing*` fixture names `01JZCB3C…QT`, and no `MissionDetail` fixture does. `story-client.ts` line 75 `retarget`s the listing. That file is read by `crates/kitty-core` (`contract.rs`, `kitty-fake-service`), by `crates/kitty-stub` tests and by about ten mission-ui test and fixture files. |
| `openExternalLink` docs | **Open.** | The JSDoc in `core/host.ts` names only the scheme check. The contract text is in `kitty-specs/mission-shell-01M50D2J/contracts/shell-api.md` and `intent-map.md`. |

No item of either issue is already done or obsolete.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #6 | issue, open | ordering | Renames the `sk-*` events and elements to `studio-*`. The typed intent details and typed samples should land **before** #6, so that the rename is checked by the compiler. If #6 lands first, use the new names. Not a blocker. |
| #9 | issue, open | blocks part of #28 | The `--ocelle-*` context of the stylelint plant waits for the token mapping and the new stylelint allow list. |
| #9-#14 | issues, open | blocks runtime proofs | They make mission-ui importable again, which re-activates the `unit-tests` gate that runs `binding.test.ts` and `test/shell/*`. Until then, the binding-test changes are type-checked only, and the `afterRender` proof cannot exist. |
| #10, #14 | issues, open | adjacent | #10 swaps `sk-notice` for an Ocelle element, and #14 rebuilds `sk-mission-shell` on the Ocelle frame. The chrome rule and the banner latch belong in the snapshot so that they survive both. The view-side `chromeStatus` and `chromeError` lines in `MissionShell.svelte` are the only view change. |
| #17 | issue, open | takes over one item | It owns the picker story clock (it says so) and the baseline regeneration that any visible fixture change needs. |
| #29 | issue, open | sibling | mission-ui follow-ups (focus, forced-colours flake). There is no file overlap with this group, but it shares the dormant-gate constraint. |
| #20, #21 | issues, open | consumers | The desktop and dashboard hosts implement `ShellHost`. A `routeChanged` change (push or replace) is a host contract change. It is additive if optional, and no host exists yet. |
| Triage 008 | record | none | Covers #26 and #51 (`scripts/contract/`), and listed #28 and #30 as a separate group. |
| PR 53 / 05ce681 | PR, merged | context | Made the `mission-shell` gate run `svelte-check` and `test:logic`, and reactivated eslint and stylelint. That is what makes the type-level and logic-level items verifiable in CI now. |
| PR 47 (this branch's base) | PR, open | none | Speckit governance. It does not touch `packages/mission-shell`. |

There are no specs, ops or other triage records for `packages/mission-shell`.

## Decision and class

**Decision: mission.** Most items alone are op-sized, but together the group has:

- **new public surface:** an exported `MountedShell` type, an explicitly declared `ShellOptions`, and possibly an
  optional argument on `ShellHost.routeChanged`;
- **open design questions:** push or replace and whether Refresh fires `routeChanged`; latch the banner body or
  accept the re-announce; delete or test the `via` hop; where the typed detail lives (`IntentCommands` or the table);
- **a user-visible accessibility behaviour change:** what the degraded banner announces on navigation.

**Class: feature.** All of it is one runtime (TypeScript and Svelte in `packages/mission-shell`), plus one gate plant
expectation and docs. The areas are `frontend` and `a11y` (`packages/**`), `ci-perf` (`gates/plants/stylelint/plant.json`)
and `docs-hygiene` (README, JSDoc, `kitty-specs/.../contracts/*.md`).

Considered and not chosen (see Risks):

- `architectural`: the chrome rule moves within the shell (view to controller), not across the screen, shell, host or
  core boundary.
- `cross-runtime-contract`: possible only through the fixture alignment, which is deferred.
- `governance-security`: the plant change makes the stylelint proof more specific, but does not change what the gate
  accepts.

## Scope

In scope (one mission, phased so that each phase stays inside the active `mission-shell`, `eslint` and `stylelint`
gates):

1. **Types and surface (#30, #28).** Declare `ShellOptions` explicitly and add an exact-keys type test. Export
   `MountedShell` from `./shell` and update the README surface table. Type the `IntentCommands` details, or
   destructure them in the table. Type the binding samples with `SkSearchDetail`, `SkLoadMoreDetail` and
   `SkFilterChangeDetail`. Red first: a type test or a `@ts-expect-error` that a renamed field breaks.
2. **Snapshot rules (#30).** Move the degraded chrome rule into `chromeOf`, so that the rendered output stays equal and
   the view keeps no rule. Decide the banner latch and pin it in a logic test, or record the re-announce as accepted.
3. **Logic test gaps (#30).** The `via` hop, tested on its own or deleted together with its type. Partial data, so
   that `.some` to `.every` fails. The epoch guards, so that a released client's change and state are ignored.
4. **Host routing (#30).** Decide on `{ replace }` for `routeChanged` and on Refresh. If changed, it is optional and
   additive, with the README and `shell-api.md` updated.
5. **Test and gate hygiene (#28).** Delete the self-checking control; a binding-exercising replacement waits for #9-#14.
   Change the stylelint plant's `expectFailPattern` to a payload-specific text (for example the literal `#ff0000`, after
   confirming stylelint's message contains it).
6. **Docs (#30).** Extend the `openExternalLink` JSDoc and the contract with the residual risks: userinfo, IDN and
   homographs, very long URLs.

Left out, with where each goes:

- **Picker story clock:** #17 owns it (stated in #17) with the baseline regeneration. The visual gate is dormant.
- **`--ocelle-*` context of the stylelint plant:** #9, when the allow list changes.
- **A binding-exercising control, and a test proof of the `afterRender` flush:** both need the browser project. They
  wait for #9-#14 to re-activate `unit-tests`. Until then they stay recorded as known gaps.
- **Fixture alignment (`ArtifactListing` versus `MissionDetail`):** `contracts/fixtures` is read by the Rust core, the
  stub tests and about ten mission-ui tests. It also changes story and visual output whose gates are dormant. It
  belongs with #17's baseline regeneration, or in its own `cross-runtime-contract` triage. It should not be done
  blind here.
- **Navigation model in the snapshot:** deferred by the issue until a non-Svelte consumer exists.

#28 and #30 stay open after this mission with these residual items, or the operator moves the items into #9 and #17.

## Risks and open questions

- **Class (operator check).** `feature` is proposed. If the operator reads moving the chrome rule from view to
  controller as a boundary move, re-triage as `architectural` (adds the `fresh` lens and a landing review). If the
  fixture alignment is pulled back in, the mission becomes `cross-runtime-contract` (adds `rust-host` and `contract`).
- **Unverifiable at run time.** The binding-test edits pass `svelte-check` only, because the browser project cannot
  run until #9-#14. A phase reviewer must not count "binding test green" as evidence. The run-time half of #28
  acceptance 1 stays open.
- **Ordering with #6.** If the #6 rename PR is in flight at the same time, the typed-detail phase and the rename both
  edit `intents/table.ts`, `shell-controller.ts` and `binding.test.ts`. Land this phase first, or rebase it onto #6.
- **Ordering with #10 and #14.** The `MissionShell.svelte` view lines and `ConnectionBanner.svelte` are rebuilt there.
  Keep this mission's view edits minimal (removing the derived chrome rule) to avoid conflicts.
- **Plant token.** The proof leg matches `expectFailPattern` against the gate output. The new text must appear in
  stylelint's message for the plant and nowhere in a passing run. Confirm with `pnpm lint:styles` on the planted tree.
- **`routeChanged` change.** A second argument is additive for TypeScript hosts. Hosts that do not exist yet (#20,
  #21) are the only consumers. The spec must say whether a host that ignores `replace` is still correct.
- **Branch base.** This branch is based on the unmerged PR 47. The mission's work touches only `packages/mission-shell`,
  `gates/plants/stylelint` and docs, so it should branch from `origin/main`.
