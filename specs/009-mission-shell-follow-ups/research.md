# Research: Mission-shell follow-ups

Facts were read from the code on this branch (paths under `packages/mission-shell` unless stated). Operator answers
S1–S3 are quoted in `reviews/spec/check-1-fixes.md`.

## R1. Where intent details get their types

- **Decision**: type the `IntentCommands` methods (`shell-controller.ts:62-92`) with the detail types the screens
  export (`SkSearchDetail`, `SkLoadMoreDetail`, `SkFilterChangeDetail` and every other detail a command consumes,
  through the same imports `src/generated/elements.d.ts` already uses), **and** type the field reads in the command
  implementations. Today the implementations read every field through `text(detail: unknown, name: string)`
  (`shell-controller.ts:142-145`, used at `:617-643`); typing only the parameter would leave `text(d, 'query')` valid
  after `query` is renamed, so the guarantee would be false. The field name MUST be tied to the detail type at the
  read site (a generic or distributive `keyof` accessor, or typed property access; the mechanism is the implementer's),
  so that renaming a field in a screen's exported detail type is a type error in `shell-controller.ts` itself. The
  `INTENT_TABLE` handlers (`(c, d) => c.search(d)`) stay as they are: `d` is already typed by
  `Handler<MissionUiIntents[T][E]>` (`table.ts:57`), so they check the call against the typed command.
- **Rationale**: one place (the command signatures and their reads) instead of destructuring in ~25 table entries;
  the run-time lookup (`IntentLookup`, `shell-controller.ts:149-153`) stays untyped by design.
- **Proof**: `test/logic/intent-types.test.ts` holds, per typed command, a positive call and a `@ts-expect-error` call
  with a wrong field name (the pattern of `test/port-coverage.test.ts`: every `@ts-expect-error` has a positive
  twin). It is type-checked by `svelte-check`; at run time it only constructs, never calls, so it passes in `logic`.
  The phase's completion proof (tasks.md T010, after the typing of T008) also includes local renames, one at a time,
  of `query` in `SkSearchDetail` and of `filter` in `SkFilterChangeDetail`, each failing `typecheck` in
  `src/controller/shell-controller.ts` (not only in test files); the runs are recorded with the phase evidence. They
  are not Phase 1 red evidence: at the red commit the controller's field reads are still untyped
  (`text(detail: unknown, name)`), so neither rename can fail there.
- **Alternatives**: destructure fields in the table (more edits, same guarantee); generate command types from
  `MissionUiIntents` (overreach).

## R2. Explicit ShellOptions

- **Decision**: `src/ui/options.ts` declares `interface ShellOptions { client; host?; mode; route?; scheduler?; clock?;
  copy? }` with the same types as `ShellControllerOptions` (`shell-controller.ts:42-55`) minus `afterRender`.
  `test/shell/entry.test.ts` (already type-checked) asserts
  `expectTypeOf<keyof ShellOptions>().toEqualTypeOf<'client' | 'host' | 'mode' | 'route' | 'scheduler' | 'clock' | 'copy'>()`
  and the mutual equality
  `expectTypeOf<ShellOptions>().toEqualTypeOf<Omit<ShellControllerOptions, 'afterRender'>>()`. One-way
  assignability is not enough: every `ShellControllerOptions` member besides `client` and `mode` is optional, so a new
  optional controller option would still accept `ShellOptions`. With mutual equality, a member added to or removed
  from either side, or a type changed on either side, fails `svelte-check`, so the two cannot drift.
- **Red evidence and review**: `options.ts:5` is today `Omit<ShellControllerOptions, 'afterRender'>`, whose keys are
  already the seven above, so the exact-keys assertion and the mutual equality are green before the change. They are
  regression guards, not Phase 1 red evidence. That `ShellOptions` is declared and not derived by `Omit` (FR-001) is
  verified by review of `options.ts`. Phase 1 red comes from the `MountedShell` import (R3) and the typed details (R1).
- **Alternatives**: keep `Omit` plus a key test (still derived; the spec asks for a declaration).

## R3. MountedShell export

- **Decision**: `export type { MountedShell } from './ui/mount'` in `src/shell.ts`; remove the private duplicate
  `ShellExports` (`mount.ts:19-23`) in favour of `Pick<MountedShell, …>`. `entry.test.ts:36-41` keeps its
  object-literal shape check, retargeted to `expectTypeOf<shell.MountedShell>().toEqualTypeOf<{ setRoute…; setClient…;
  setCopy…; destroy… }>()` (this import is the Phase 1 red evidence), and adds
  `expectTypeOf<ReturnType<typeof shell.mountShell>>().toEqualTypeOf<shell.MountedShell>()` beside it. The ReturnType
  check alone would be a tautology (`mount.ts:30` declares `mountShell(...): MountedShell`); the literal is what pins the
  shape. README table row (`README.md:34`) lists it. Runtime keys (`entry.test.ts:12`) are unchanged: a type export
  adds no runtime key.

## R4. The degraded chrome rule in chromeOf

- **Decision**: `chromeOf(input)` (`snapshot.ts:304`) applies the rule now in `MissionShell.svelte:101-105`: when
  `input.condition` is `service-missing` or `contract-mismatch`, an `error` status becomes `ready` and
  `errorMessage` becomes empty; otherwise unchanged. The view reads `snapshot.chrome.status` and
  `snapshot.chrome.errorMessage` directly.
- **Proof**: `test/logic/chrome.test.ts`, table-driven over the 8 rows of spec US2 scenario 1, through the controller
  snapshot (the way `controller.test.ts:317-333` reads `snapshot.chrome`), so `chromeOf` stays unexported. `chromeOf`
  computes status and error separately in `case 'project'` (`snapshot.ts:309`) and `case 'mission'` (`:321`), so the
  degraded rows run on one project-layout and one mission-layout destination each; the rule placed in only one case
  fails a row. Mutations (quickstart step 2): delete the rule from the project case only, then from the mission case
  only; each fails.
- **Existing test changed**: `controller.test.ts:328` asserts `chrome.status` `'error'` under `service-missing` (the
  view's derivation did not exist in the snapshot). Under R4 it becomes `'ready'`, and the test also asserts
  `chrome.errorMessage` is empty. This edit is part of Phase 2.
- **Note**: "no project open" (`SHELL_COPY.noProjectOpen`) is an `error` with a null condition: unchanged.

## R5. The banner latch (S1 (a))

- **Decision**: the controller keeps `bannerEpisode: { dataLoaded: boolean } | null`, as per-client state like the
  rest of the client wiring (FS2-01).
  - Starts when the condition enters `service-missing` or `contract-mismatch` while no episode is open; records
    `dataLoaded(input)` at that moment.
  - Persists while the condition stays in that set, including a switch between the two (the title and body follow
    the new condition; only the with-data or without-data choice is latched: orchestrator interpretation, confirmed
    by spec check 2).
  - Ends when the condition leaves the set (`null`, `connecting`, `reconnecting`, `live-updates-off`), and in
    `detach()` (`shell-controller.ts:327-335`), so `setClient` and `destroy` close it. `setClient` runs detach, attach
    and emit with no build in between, and a presenter created with a degraded `initial` (`connection.ts:124-131`) is
    degraded at once; without the close in `detach`, client A's latched with-data body would carry to client B.
  - **Where transitions are evaluated**: when the condition can change, not in `build()`. That is in `attach()`
    after the presenter is created (a client that is already degraded starts an episode), and in the presenter's
    `onChange` path and `onState` (`:349`, `:377-384`), before `emit()`. `build()` stays free of state changes:
    `emit()` skips `build()` when there are no listeners (`:287`) and logic tests call `snapshot()` unsubscribed
    (`controller.test.ts:317-333`), so a latch updated in `build()` would depend on call order.
  - `buildSnapshot` (`snapshot.ts:485`) passes the latched flag to `bannerCopy` instead of `dataLoaded(input)` while
    an episode is open. A new `SnapshotInput` field carries it (data-model.md).
- **Proof**: `test/logic/banner-latch.test.ts` compares the whole `snapshot().connection.copy` (title and body), not
  only the body: degrade with nothing loaded → navigate to a destination with data → copy unchanged; recover → degrade
  again with data → copy is the loaded variant; switch condition within episode: degrade with nothing loaded, load
  data during the episode (for example by navigating to a destination with data), then switch between
  `service-missing` and `contract-mismatch` → copy of the new condition, without-data variant (today's code picks the
  with-data body from `dataLoaded(input)`, so this case fails at the Phase 2 red commit); client A degraded with data
  → `setClient(B)` with B degraded and nothing loaded → copy is the without-data variant (fails if the episode
  outlives `detach`). The navigation and switch cases are red evidence. The `setClient` and recovery cases pass
  against today's code (`buildSnapshot` recomputes `dataLoaded(input)` on every build, `snapshot.ts:485`): they are
  regression guards, not red evidence, proven by mutations. Mutations (three): compute from `dataLoaded(input)` each
  time → the navigation and switch cases fail; drop the close in `detach` (episode kept open in `detach()`) → the
  `setClient` case fails; episode kept open when the condition leaves the degraded set → the recovery case fails.
- **What is not verified here**: the banner renders `sk-notice` (`ConnectionBanner.svelte:22`) only in the dormant
  browser `unit` project (`gates/dormant.json`). The tests pin the snapshot text, so the notice has no text change to
  announce; that a screen reader announces it once is verified when the banner moves to Ocelle (#9–#14).
- **Docs**: rewrite, not append. CP-1 A2 (`connection-presentation.md:25-28`, today "When no data has been loaded
  yet") and the README banner passage (`README.md:149-151`, today "only when data is on screen") both key the body on
  the current state; both are rewritten so the with-data or without-data choice is made when the degraded episode
  starts, kept across navigation and across a switch between the two degraded conditions, and reset on recovery or
  when the client is replaced.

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

- **Decision**: two logic tests in `controller.test.ts`, one per guard (`shell-controller.ts:363` in `onChange`,
  `:378` in `onState`). `detach()` releases client `a`'s listeners before `attach(b)` (`:327-335`), and the fixture's
  unsubscribe and `off` really drop them (`fixture.ts:233-250`), so with plain fixture clients the guards are
  unreachable and a mutation would not fail. Client `a` is therefore a `leakyClient` (`controller.test.ts:66`, today
  used only for destroy at `:152-175`), which keeps delivering after unsubscribe. The tests assert observable effects:
  - `onChange` guard: after `setClient(b)`, `a` delivers a stream change and a `resync`; client `b`'s recorded reads
    stay empty. Positive control in the same test: the same change delivered by `b` records reads. (Under the
    mutation the change path issues reads on `b`.)
  - `onState` guard: after `setClient(b)`, `a.setState('reconnecting')` and a scheduler advance past the grace time;
    `snapshot().connection` is unchanged.
- **Mutation evidence**: remove `mine !== epoch` at `:363` only, run, see the `onChange` test fail; restore; remove it
  at `:378` only, run, see the `onState` test fail. Each run is recorded separately in `tdd-exempt.md`.

## R9. routeChanged replace (S3 (a))

- **Decision**: `routeChanged?(route: string, change?: { readonly replace: boolean }): void` in `core/host.ts:20-22`;
  `safeRouteChanged(host, route, replace: boolean)` (`:69-75`) takes `replace` as a required third parameter and always
  passes `{ replace }`, so no call site can omit it. Its existing two-argument callers in
  `test/logic/host.test.ts` (`:115`, `:120`, `:124`) gain an explicit `false` (`typecheck` covers `test/**`, so they
  would otherwise fail), and the `:124` assertion stays on the route alone. Call sites (`shell-controller.ts`):
  - `:481` navigate → `false` when it moves to another destination, `true` when it re-selects the current destination
    (operator decision on PLAN-CORRECTNESS-1-004, option (a)). `navigate` calls `show(next)`, which computes `same`
    (`:460`) and re-reads the destination's data (`:469`); `navigate` then announces the unchanged route. A
    re-selection is a re-read like Refresh, so it is a replace. `navigate` compares `formatRoute(destination)` before
    and after `show` (or `show` returns `same`; the mechanism is the implementer's).
  - `:491` setRoute normalise → `true`; `:669` setClient (both branches) → `true`; `:686` Refresh → `true` (the call
    stays where it is, right after `explicitRefresh`; its timing does not change: spec check 2 note SPEC-2-01);
    `:742` initial mount → `true`.
- **Proof**: `test/logic/route-changed.test.ts` with a fake `ShellHost` recording `(route, change)` for each row of
  spec US4 scenario 1, including the re-selection row (navigate to the destination already shown → `{ replace: true }`,
  with the same route); plus a type test that a host declaring `routeChanged(route: string)` (one parameter) is still
  a valid `ShellHost`.
- **Docs**: name and rewrite every passage that describes `routeChanged`:
  - `README.md:60`: the mount example `routeChanged: (route) => { /* push … */ }` becomes
    `(route, change) => …` choosing replace or push from `change?.replace`.
  - `README.md:113-126` (Routes): the two host-side heuristics (`:119-126`) are replaced by the `replace` table of
    spec US4 scenario 1.
  - `README.md:169` (Host interface table): the signature becomes `routeChanged(route, change)`.
  - `core/host.ts:20-22` JSDoc and `shell-api.md:38-40`: today they name only navigation and canonicalisation; both
    list every call site of the US4 table (navigation, re-selection, setRoute normalise, setClient, Refresh, initial
    mount) with its `replace` value.
- **Alternatives**: a named exported `RouteChange` type (more surface; inline object type suffices).

## R10. Stylelint plant token

- **Decision** (operator decision on PLAN-CI-PERF-1-001, option (a)): keep the existing entry
  (`gates/plants/stylelint/plant.json:145-155`, `expectFailPattern` `property-allowed-list`, the only `.svelte` entry
  of the file) unchanged, because it is the Phase 0 WP02 proof that `property-allowed-list` runs on `.svelte` (D15),
  and add a second entry with the same overlay (`PlantStylelint.svelte.plant` →
  `packages/mission-shell/src/PlantStylelint.svelte`), `gate` `stylelint`, `ciCommand` `pnpm lint:styles` and
  `expectFailPattern` `#ff0000 is a literal`. Stylelint prints
  `Use var(--sk-*), 0, auto, inherit, currentColor or transparent (#ff0000 is a literal).` for the plant (rule
  `scale-unlimited/declaration-strict-value`), the text has no quotes (`scripts/gate-proof/lib.mjs:545`), and it
  cannot appear in a clean run (`:235`).
- **Cost**: one more `pnpm lint:styles` run in the stylelint proof leg, about 7 s measured locally, inside the leg's
  4-minute timeout (`.github/workflows/ci.yml` proof-leg matrix, `stylelint: timeout: 4`).
- **Alternatives**: `Unexpected hex color` (contains no payload; rejected); replacing the `property-allowed-list`
  pattern (retires the D15 proof; rejected by the operator).

## R11. openExternalLink residual risks

- **Decision**: extend the JSDoc (`core/host.ts:9-14`) and `shell-api.md:26-32` with: userinfo in the URL
  (`https://trusted@evil`), IDN and homograph hosts, very long URLs; the shell checks only the scheme; the host shows
  the full destination (punycode for IDN) before opening and truncates for display without truncating the URL it
  opens. Docs only.
