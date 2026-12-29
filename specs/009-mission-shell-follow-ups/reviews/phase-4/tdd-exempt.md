---
kind: no-behaviour
reason: Phase 4 (T029-T036) changes no behaviour. It adds three groups of logic tests in packages/mission-shell/test/logic/controller.test.ts for behaviour that already exists (the via hop, partial data, the two epoch guards with leakyClient), a second stylelint plant entry in gates/plants/stylelint/plant.json (the first kept unchanged), and the openExternalLink residual-risk docs in packages/mission-shell/src/core/host.ts (JSDoc only) and kitty-specs/mission-shell-01M50D2J/contracts/shell-api.md. A red commit is impossible because the new tests pass on the existing code. Instead, each test's mutation run is recorded below in this file, and the stylelint proof leg is recorded green with both PlantStylelint.svelte.plant entries matched.
---

# Phase 4: TDD exemption (no-behaviour)

The new tests guard behaviour that is already on the branch, so they are green when written. Their proof is that
each one fails when the behaviour it guards is broken. Every mutation below was applied to the phase's working tree
by itself, run with `npx vitest run --project logic test/logic/controller.test.ts` from `packages/mission-shell`,
and then reverted (`git status` showed only the phase's own files afterwards). Every run had 68 tests; the
unmutated run passes all 68.

Line numbers: tasks.md and research R6–R8 cite `shell-controller.ts:163-171`, `:363` and `:378`. Phases 1–3 moved
that code, so on this phase's base it is at `resolveHandler` `:216-224`, the `onChange` guard `:444` and the
`onState` guard `:459`. These are the same statements: `if (destroyed || mine !== epoch) return;` in `onChange` and in
`onState`. The partial-data function is `dataLoaded` in `src/controller/snapshot.ts:484-486` (cited as
`snapshot.ts:470-472`).

## New tests (T030–T032)

| Group | Test |
| --- | --- |
| via hop (FR-007, R6) | `sk-filter-toggle-group sk-filter-change applies the filter on a fresh controller with no prior hosting-tag call` |
| via hop (FR-007, R6) | `sk-shell-nav-item sk-navigate navigates through sk-mission-shell on a fresh controller` |
| partial data (FR-008, R7) | `Missions with the project loaded and the missions list unanswered: degraded shows the with-data banner body` |
| epoch guards (FR-008, R8) | `onChange: a stream change and a resync from the old client issue no read through the new one; the same change from the new client does` |
| epoch guards (FR-008, R8) | `onState: reconnecting from the old client, past the grace time, leaves the connection unchanged; the new client still drives it` |
| epoch guards, spec Edge Cases | `setClient twice quickly: only the newest client applies; the middle client is ignored like the first` |

The old client in the epoch tests is a `leakyClient` (`controller.test.ts:66`), so it keeps delivering after
`detach()` and the guards can be reached at all (research R8). The `onChange` and `onState` tests each include a
positive control: the same change or state, delivered by the new client, does issue a read or show reconnecting. The
four `via` entries of `src/intents/table.ts` and the existing `sk-filter-toggle-group` call in the session-state test
are unchanged.

## Mutation runs (T035)

### 1. `resolveHandler` ignores `via`

Mutation: removed the `typeof entry === 'object' … entry.via` branch of `resolveHandler`, so a `via` entry resolves
to `undefined`.

```text
     × sk-filter-toggle-group sk-filter-change applies the filter on a fresh controller with no prior hosting-tag call
     × sk-shell-nav-item sk-navigate navigates through sk-mission-shell on a fresh controller
      Tests  2 failed | 66 passed (68)
```

Both `via` tests fail. Reverted.

### 2. `.some` → `.every` in `dataLoaded`

Mutation: `displayedKeys(input.destination).some(` → `.every(` in `src/controller/snapshot.ts`.

```text
     × Missions with the project loaded and the missions list unanswered: degraded shows the with-data banner body
      Tests  1 failed | 67 passed (68)
```

The partial-data test fails. Reverted.

### 3. Epoch check removed in `onChange` only (`:444`)

Mutation: `if (destroyed || mine !== epoch) return;` → `if (destroyed) return;` at `shell-controller.ts:444`
only. `:459` was left as it is.

```text
     × onChange: a stream change and a resync from the old client issue no read through the new one; the same change from the new client does
     × setClient twice quickly: only the newest client applies; the middle client is ignored like the first
      Tests  2 failed | 66 passed (68)
```

The `onChange` test fails, and so does the twice-quickly test, which covers both guards. The `onState` test passes.
Reverted.

### 4. Epoch check removed in `onState` only (`:459`)

Mutation: `if (destroyed || mine !== epoch) return;` → `if (destroyed) return;` at `shell-controller.ts:459`
only, after the `:444` mutation was reverted.

```text
     × onState: reconnecting from the old client, past the grace time, leaves the connection unchanged; the new client still drives it
     × setClient twice quickly: only the newest client applies; the middle client is ignored like the first
      Tests  2 failed | 66 passed (68)
```

The `onState` test fails, and so does the twice-quickly test. The `onChange` test passes. Reverted.

## Stylelint plant (T033) and gate proof leg (T035)

`gates/plants/stylelint/plant.json` keeps the `property-allowed-list` entry for `PlantStylelint.svelte.plant`
unchanged. It gains a second entry with the same overlay (`PlantStylelint.svelte.plant` →
`packages/mission-shell/src/PlantStylelint.svelte`), `gate` `stylelint`, `ciCommand` `pnpm lint:styles` and
`expectFailPattern` `#ff0000 is a literal`. The file now has 15 entries.

`node scripts/gate-proof.mjs leg --gate stylelint --out <scratch dir>` on the phase's tree:

```text
gate-proof: stylelint proven (clean 0, planted 2, 94803 ms)
fragment: cleanExit 0, plantedExit 2, patternMatched true, tokenAbsentFromCleanOutput true
```

`patternMatched` is `planted.every((p) => p.matched)` (`scripts/gate-proof/lib.mjs:286`), and the leg fails on any
token it does not find. A green leg therefore means all 15 entries matched, both `PlantStylelint.svelte.plant`
entries included, and that neither token appears in the clean run. Direct check: with that overlay applied by hand,
`pnpm lint:styles` exited 2 and printed both tokens for the planted file (afterwards the file was removed):

```text
packages/mission-shell/src/PlantStylelint.svelte
  1:34  ×  Use var(--sk-*), 0, auto, inherit, currentColor or transparent (#ff0000 is a literal).  scale-unlimited/declaration-strict-value
  1:34  ×  Unexpected property "color"                                                             property-allowed-list
```

## Docs (T034)

The `openExternalLink` JSDoc in `packages/mission-shell/src/core/host.ts` and the same passage of
`kitty-specs/mission-shell-01M50D2J/contracts/shell-api.md` now name the residual risks: userinfo
(`https://trusted@evil`), IDN and homograph hosts, and very long URLs. They state that the shell checks only the
scheme and that the host handles each risk where it shows the destination: the full destination, IDN hosts in
punycode, and truncation only for display, never of the URL it opens. The MUST and SHOULD obligations are unchanged.

## Quickstart (T036)

On the phase's tree: `pnpm --filter @moes-media/mission-shell typecheck` exit 0;
`pnpm --filter @moes-media/mission-shell test:logic` exit 0 (18 files, 421 tests); `pnpm lint` exit 0;
`pnpm lint:styles` exit 0; `node scripts/check-hygiene.mjs` exit 0 with `hygiene: 0 finding(s)`.
