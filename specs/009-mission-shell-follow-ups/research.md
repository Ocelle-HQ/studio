# Research: Mission-shell follow-ups

Facts were read from the code on this branch (paths under `packages/mission-shell` unless stated). Operator answers
S1–S3 are quoted in `reviews/spec/check-1-fixes.md`.

## R1. Where intent details get their types

- **Decision**: type the `IntentCommands` methods (`shell-controller.ts:62-92`) with the detail types the screens
  export (`SkSearchDetail`, `SkLoadMoreDetail`, `SkFilterChangeDetail` and every other detail a command consumes,
  through the same imports `src/generated/elements.d.ts` already uses). The `INTENT_TABLE` handlers
  (`(c, d) => c.search(d)`) stay as they are: `d` is already typed by `Handler<MissionUiIntents[T][E]>`, so once the
  commands take typed details, a renamed field is a type error at the handler.
- **Rationale**: one place (the command signatures) instead of destructuring in ~25 table entries; the run-time
  lookup (`IntentLookup`, `shell-controller.ts:149-153`) stays untyped by design.
- **Proof**: `test/logic/intent-types.test.ts` holds, per typed command, a positive call and a `@ts-expect-error` call
  with a wrong field name (the pattern of `test/port-coverage.test.ts`: every `@ts-expect-error` has a positive
  twin). It is type-checked by `svelte-check`; at run time it only constructs, never calls, so it passes in `logic`.
- **Alternatives**: destructure fields in the table (more edits, same guarantee); generate command types from
  `MissionUiIntents` (overreach).

## R2. Explicit ShellOptions

- **Decision**: `src/ui/options.ts` declares `interface ShellOptions { client; host?; mode; route?; scheduler?; clock?;
  copy? }` with the same types as `ShellControllerOptions` (`shell-controller.ts:42-55`) minus `afterRender`.
  `test/shell/entry.test.ts` (already type-checked) asserts
  `expectTypeOf<keyof ShellOptions>().toEqualTypeOf<'client' | 'host' | 'mode' | 'route' | 'scheduler' | 'clock' | 'copy'>()`
  and that `ShellOptions` is assignable to `Omit<ShellControllerOptions, 'afterRender'>` (so the two cannot drift).
- **Alternatives**: keep `Omit` plus a key test (still derived; the spec asks for a declaration).

## R3. MountedShell export

- **Decision**: `export type { MountedShell } from './ui/mount'` in `src/shell.ts`; remove the private duplicate
  `ShellExports` (`mount.ts:19-23`) in favour of `Pick<MountedShell, …>`. `entry.test.ts:36-41` changes from an
  object-literal comparison to `toEqualTypeOf<MountedShell>()`. README table row (`README.md:34`) lists it. Runtime
  keys (`entry.test.ts:12`) are unchanged: a type export adds no runtime key.

## R4. The degraded chrome rule in chromeOf

- **Decision**: `chromeOf(input)` (`snapshot.ts:304`) applies the rule now in `MissionShell.svelte:101-105`: when
  `input.condition` is `service-missing` or `contract-mismatch`, an `error` status becomes `ready` and
  `errorMessage` becomes empty; otherwise unchanged. The view reads `snapshot.chrome.status` and
  `snapshot.chrome.errorMessage` directly.
- **Proof**: `test/logic/chrome.test.ts`, table-driven over the 8 rows of spec US2 scenario 1, through the controller
  snapshot (as `controller.test.ts:328` already does), so `chromeOf` stays unexported.
- **Note**: "no project open" (`SHELL_COPY.noProjectOpen`) is an `error` with a null condition: unchanged.

## R5. The banner latch (S1 (a))

- **Decision**: the controller keeps `bannerEpisode: { dataLoaded: boolean } | null`.
  - Starts when the condition enters `service-missing` or `contract-mismatch` while no episode is open; records
    `dataLoaded(input)` at that moment.
  - Persists while the condition stays in that set, including a switch between the two (the title and body follow
    the new condition; only the with-data or without-data choice is latched: orchestrator interpretation, confirmed
    by spec check 2).
  - Ends when the condition leaves the set (`null`, `connecting`, `reconnecting`, `live-updates-off`).
  - `buildSnapshot` (`snapshot.ts:485`) passes the latched flag to `bannerCopy` instead of `dataLoaded(input)` while
    an episode is open. A new `SnapshotInput` field carries it (data-model.md).
- **Proof**: `test/logic/banner-latch.test.ts`: degrade with nothing loaded → navigate to a destination with data →
  body unchanged; recover → degrade again with data → body is the loaded variant; switch condition within episode →
  body of the new condition, same variant. Mutation: compute from `dataLoaded(input)` each time → fails.
- **Docs**: CP-1 A2 (`connection-presentation.md:25-28`) gains "the choice is made when the degraded episode starts
  and kept until it ends"; README banner section the same.

## R6. via hop (S2 (a))

- **Decision**: keep the hop and all four `via` entries (`intents/table.ts:53, 54, 61, 67`). New test in
  `controller.test.ts`: a fresh controller on Missions, `intent('sk-filter-toggle-group', 'sk-filter-change',
  { filter: 'active' })` with no prior hosting call, then assert the filter is applied. Second case:
  `sk-shell-nav-item` `sk-navigate` resolves through `sk-mission-shell`. Mutation: make `resolveHandler`
  (`shell-controller.ts:163-171`) ignore `via` → both fail.
- **Note**: the existing call at `controller.test.ts:657` stays (it is a control for query persistence).

## R7. Partial data

- **Decision**: a logic test on a destination with at least two displayed keys where only one is loaded asserts the
  "loaded" banner body (`dataLoaded` = true, `snapshot.ts:470-472`). Mutation `.some` → `.every` fails it.

## R8. Epoch guards

- **Decision**: a logic test with two fake clients: `setClient(b)`, then client `a` emits a change and a state;
  the snapshot does not change. Mutation: remove `mine !== epoch` (`shell-controller.ts:363`, `:378`) → fails. Two
  tests, one per guard.

## R9. routeChanged replace (S3 (a))

- **Decision**: `routeChanged?(route: string, change?: { readonly replace: boolean }): void` in `core/host.ts:20-22`;
  `safeRouteChanged(host, route, replace)` (`:69-75`) always passes `{ replace }`. Call sites
  (`shell-controller.ts`): `:481` navigate → `false`; `:491` setRoute normalise → `true`; `:669` setClient
  (both branches) → `true`; `:686` Refresh → `true` (the call stays where it is, right after `explicitRefresh`; its
  timing does not change: spec check 2 note SPEC-2-01); `:742` initial mount → `true`.
- **Proof**: `test/logic/route-changed.test.ts` with a fake `ShellHost` recording `(route, change)` for each row of
  spec US4 scenario 1; plus a type test that a host declaring `routeChanged(route: string)` (one parameter) is still a
  valid `ShellHost`.
- **Docs**: README Routes (`:113-126`) and `shell-api.md:38-40`.
- **Alternatives**: a named exported `RouteChange` type (more surface; inline object type suffices).

## R10. Stylelint plant token

- **Decision**: `expectFailPattern` of the `PlantStylelint.svelte.plant` entry
  (`gates/plants/stylelint/plant.json:145-155`) becomes `#ff0000 is a literal`. Stylelint prints
  `Use var(--sk-*), 0, auto, inherit, currentColor or transparent (#ff0000 is a literal).` for the plant (rule
  `scale-unlimited/declaration-strict-value`), the text has no quotes (`scripts/gate-proof/lib.mjs:545`), and it
  cannot appear in a clean run (`:235`).
- **Alternative**: `Unexpected hex color` (contains no payload; rejected).

## R11. openExternalLink residual risks

- **Decision**: extend the JSDoc (`core/host.ts:9-14`) and `shell-api.md:26-32` with: userinfo in the URL
  (`https://trusted@evil`), IDN and homograph hosts, very long URLs; the shell checks only the scheme; the host shows
  the full destination (punycode for IDN) before opening and truncates for display without truncating the URL it
  opens. Docs only.
