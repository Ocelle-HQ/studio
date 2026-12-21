# Implementation Plan: Mission-shell follow-ups

**Branch**: `claude/w1-design-c-shell` | **Date**: 2026-12-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/009-mission-shell-follow-ups/spec.md` (spec gate approved by the operator,
`approvals.md`). Triage: `triage/009-mission-shell-follow-ups.md` (class `feature`, areas frontend, a11y, ci-perf,
docs-hygiene).

## Summary

Tighten `packages/mission-shell` so that three kinds of silent run-time breakage become `svelte-check` failures
(explicit `ShellOptions`, exported `MountedShell`, typed intent command details and binding samples); move the
degraded chrome rule from the view into the snapshot and latch the degraded banner body per episode (operator answer
S1 (a)); add an optional `{ replace }` to `ShellHost.routeChanged` (S3 (a)); and add logic tests for the `via` hop,
partial data and the epoch guards (S2 (a)). Small hygiene items: remove the self-checking control, make the stylelint
plant token payload-specific, document the `openExternalLink` residual risks. Every proof runs in the active
`mission-shell` gate (`svelte-check` over `src/**` and `test/**`, plus the Node `logic` vitest project); nothing
relies on the dormant browser project. Design decisions: [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 5 and Svelte 5 (runes), Node 22.22.2 (`.nvmrc`)

**Primary Dependencies**: `@moes-media/mission-ui` (types only, through `src/generated/elements.d.ts` and the package
index), vitest (projects `logic` and `unit`), svelte-check, stylelint (repo `stylelint.config.mjs`)

**Storage**: N/A

**Testing**: `pnpm --filter @moes-media/mission-shell typecheck` (svelte-check, `--fail-on-warnings`, includes
`test/**/*.ts`, so `expectTypeOf` and `@ts-expect-error` are real checks) and
`pnpm --filter @moes-media/mission-shell test:logic` (vitest `logic` project, `test/logic/**/*.test.ts`, Node). This
pair is exactly the CI `mission-shell` gate (`.github/workflows/ci.yml` step `gate`). Plus `pnpm lint` (eslint) and
`pnpm lint:styles` (stylelint), both active.

**Target Platform**: the shell runs in the dashboard browser bundle and the Tauri webview (hosts #20, #21, not built
yet).

**Project Type**: library package inside a pnpm workspace.

**Performance Goals**: none new; no extra renders (the latch and the chrome rule are computed in the existing
snapshot pass).

**Constraints**: browser `unit` project, `unit-tests`, `visual` and `storybook-build` gates are dormant
(`gates/dormant.json`); every requirement is proved by type checking or logic tests. Public surface changes are
additive. Event and element names stay `sk-*` (the `studio-*` rename is #6; this mission lands before it or is
rebased onto it).

**Scale/Scope**: about 10 source files and 6 test files in one package, one plant entry, two contract documents and
the README.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Note |
|---|---|---|
| I. Screens perform no I/O | Pass | Shell-only change; no screen gains I/O. |
| II. Explicit host and app boundaries | Pass | `routeChanged` gains an optional, documented argument; `ShellOptions` becomes an explicit declared contract. |
| III. Rust and frontend contracts stay compatible | Pass | No `contracts/` change (fixture alignment deferred by triage 009). |
| IV. Accessibility, keyboard, visual regression | Pass | The banner latch removes a re-announcement on navigation (improvement); no visual change; visual gate dormant and not needed. |
| V. Ocelle conventions | Pass | No styling change; view edit only removes a derived rule. |
| VI. Naming | Pass | Existing `sk-*` names kept; new type names (`MountedShell`, `RouteChange`) carry no prefix. |
| VII. Public-repository hygiene | Pass | Docs and tests only add text; hygiene gate runs on every commit. |
| VIII. Test-first | Pass | Phases 1–3 start with a red commit (type test or logic test). Phase 4 adds tests for behaviour that already exists (no behaviour change): `tdd-exempt.md` kind `no-behaviour`, with mutation evidence recorded per test (each test fails against a named mutation). |
| IX. Independent review | Pass | Review per phase by reviewer-renata with the class lenses. |
| X. Signed-off commits | Pass | All commits `git commit -s`, conventional. |

Post-design re-check: unchanged, all pass.

## Project Structure

### Documentation (this feature)

```text
specs/009-mission-shell-follow-ups/
├── spec.md
├── plan.md              # this file
├── research.md          # decisions R1–R11
├── data-model.md        # types and the banner-episode state
├── quickstart.md        # how to verify each phase locally
├── contracts/
│   └── shell-surface.md # the public surface after this mission
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
packages/mission-shell/
├── README.md                              # surface table (:34), Routes (:113-126), Host interface (:156-178), banner latch
├── src/
│   ├── shell.ts                           # + export type MountedShell
│   ├── ui/options.ts                      # explicit ShellOptions
│   ├── ui/mount.ts                        # MountedShell exported, private ShellExports duplicate removed
│   ├── ui/MissionShell.svelte             # reads chrome.status / chrome.errorMessage only (lines 101-105 go)
│   ├── controller/shell-controller.ts     # typed IntentCommands; banner episode state; replace at 5 call sites
│   ├── controller/snapshot.ts             # chromeOf gets the degraded rule; buildSnapshot uses the latched flag
│   ├── core/host.ts                       # routeChanged(route, change?); safeRouteChanged passes it; openExternalLink JSDoc
│   └── intents/table.ts                   # unchanged handlers, now type-checked against typed commands
└── test/
    ├── shell/entry.test.ts                # exact keys of ShellOptions; MountedShell import
    ├── binding.test.ts                    # typed samples; self-check control removed
    └── logic/
        ├── intent-types.test.ts           # NEW: @ts-expect-error per command detail (rename guard)
        ├── chrome.test.ts                 # NEW: table of US2 scenario 1
        ├── banner-latch.test.ts           # NEW: latch per episode
        ├── route-changed.test.ts          # NEW: replace per call site
        ├── controller.test.ts             # via hop alone; partial data
        └── connection.test.ts             # epoch guards (or controller.test.ts, whichever holds the fake client)
gates/plants/stylelint/plant.json          # expectFailPattern of PlantStylelint.svelte.plant
kitty-specs/mission-shell-01M50D2J/contracts/
├── connection-presentation.md             # CP-1 A2: latch
└── shell-api.md                           # routeChanged signature; openExternalLink risks
```

**Structure Decision**: one package (`packages/mission-shell`), its tests, one plant entry and the mission-shell
contract documents. No other package changes; `packages/mission-ui` is read for types only.

## Phases

Each phase is one implement → review unit (`tasks.md`). Order matters: Phase 1 first (before #6 renames the events).

| Phase | Requirements | Red evidence | Touches |
|---|---|---|---|
| 1. Typed surface | FR-001, FR-002, FR-003, FR-004, FR-010 | `typecheck` fails on the new type tests (exact keys, `MountedShell` import, `@ts-expect-error` on wrong detail) | options.ts, mount.ts, shell.ts, shell-controller.ts (IntentCommands), entry.test.ts, intent-types.test.ts, binding.test.ts, README |
| 2. Snapshot owns the degraded rules | FR-005, FR-006 | `test:logic` fails: chrome table rows for degraded conditions; latch scenarios | snapshot.ts, shell-controller.ts, MissionShell.svelte, chrome.test.ts, banner-latch.test.ts, README, connection-presentation.md |
| 3. routeChanged replace | FR-009 | `test:logic` fails: each call site's `replace` value | host.ts, shell-controller.ts, route-changed.test.ts, README, shell-api.md |
| 4. Tests, plant and docs | FR-007, FR-008, FR-011, FR-012 | `tdd-exempt.md` kind `no-behaviour`; for each new test a mutation run recorded (break hop, `.some`→`.every`, drop epoch check) showing it fails; stylelint proof leg green with the new token | controller.test.ts, connection.test.ts, plant.json, host.ts JSDoc, shell-api.md |

FR-013 (test-first, gates green) applies to every phase.

## Risks

- **#6 rename in flight**: Phase 1 and the rename both edit `shell-controller.ts`, `intents/table.ts` and
  `binding.test.ts`. Land Phase 1 first or rebase onto #6.
- **#10 and #14 rebuild the view**: the only view edit is deleting the three derived lines; keep it that small.
- **Binding test is type-checked only**: reviewers must not count it as run-time evidence (spec Edge Cases).
- **Plant token**: must be absent from a clean run and free of quotes (`scripts/gate-proof/lib.mjs:235`, `:545`).

## Complexity Tracking

No constitution violations.
