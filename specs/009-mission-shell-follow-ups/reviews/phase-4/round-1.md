---
phase: 4
round: 1
reviewer: reviewer-renata
verdict: approved
base: d04fc9de287600aa45595f867cbf288aaa39d0ad
head: f15e0977af951dea3ad041b8d7ee4455ceeb6a98
tdd_check: exempt
lenses: [a11y, ci-perf, docs-hygiene, svelte]
---

# Phase 4 review, round 1

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | note | other | ci-perf | gates/plants/stylelint/plant.json:156-167 | The second entry reuses the same overlay, so the stylelint proof leg now runs `pnpm lint:styles` with that plant twice (the leg ran 92 s in total here). That cost is what FR-011 asks for: a token specific to the payload beside the generic `property-allowed-list` one. | None. |
| R1-02 | note | docs-hygiene | docs-hygiene | specs/009-mission-shell-follow-ups/tasks.md:374-375,434-436 | The Phase 4 header and T035 still cite `shell-controller.ts:163-171`, `:363` and `:378`. On the base this code is at `:216-224`, `:444` and `:459`. `tdd-exempt.md` explains the move, and I confirmed it: these are the same statements. | None. Use current line numbers in later task text. |

No blocking findings.

## Contract fidelity

- **FR-007 / US3 scenario 1** (`controller.test.ts:712-727`): both tests start a new `rig('/missions')` and do not call the hosting tag first. Each asserts a starting value as a control, then the applied filter or the new destination. The four `via` entries of `src/intents/table.ts:53,54,61,67` are unchanged, and the existing session-state call is untouched (the diff to this file only adds lines).
- **FR-008 / US3 scenario 2** (`controller.test.ts:729-743`): Missions displays two keys. Only `getProject` is resolved, and `listMissions` is checked as unsettled. When the controller goes degraded, it shows `SHELL_COPY.banners['service-missing']` and not the without-data body. So the test pins `dataLoaded` (`src/controller/snapshot.ts:484-486`) on partial data.
- **FR-008 / US3 scenario 3, spec Edge Case "setClient twice quickly"** (`controller.test.ts:745-831`): old clients are built with `leakyClient`, so the guards at `shell-controller.ts:444` (`onChange`) and `:459` (`onState`) are actually reached after `detach()`. Each test also has a positive control through the new client in the same test, so a dead subscription cannot make it pass vacuously.
- **FR-011 / US5 scenario 2** (`gates/plants/stylelint/plant.json:156-167`): the existing `property-allowed-list` entry is unchanged. The new entry has the same overlay, `gate` `stylelint`, `ciCommand` `pnpm lint:styles` and `expectFailPattern` `#ff0000 is a literal`, which matches the payload `color: #ff0000` of `PlantStylelint.svelte.plant`. `runLeg` (`scripts/gate-proof/lib.mjs`) applies each entry on its own and checks that entry's token in its own planted output. It also checks that no token appears in the clean output. So the new token has its own proof, and the matcher implements the rule the plan describes, not a weaker one.
- **FR-012 / US6** (`packages/mission-shell/src/core/host.ts:14-21`, `kitty-specs/mission-shell-01M50D2J/contracts/shell-api.md:31-38`): both files carry the same added text. It names userinfo (`https://trusted@evil` opens `evil`), IDN and homograph hosts, and very long URLs. It says the shell checks only the scheme and the host handles each risk: full destination, punycode for IDN, and truncation for display only. The MUST and SHOULD obligations above the added text are unchanged.
- **Constitution I and II**: the change touches no Svelte component and no I/O path. **III**: no contract signature changes, only JSDoc. **VII**: the hygiene check reports 0 findings, and the evidence contains no sandbox paths. **VIII**: the change adds no behaviour, so a justified exemption applies (see below). **X**: all four phase commits since base are signed off and use conventional subjects.
- **Lenses**: *svelte*: no `.svelte` source, rune, intent-table entry or I/O changed. The intent table keeps every `via` entry. *a11y*: the phase changes no keyboard path, focus, ARIA or visuals, so nothing applies. *ci-perf*: see R1-01. No gate was skipped or loosened, and coverage still holds (`gate-proof coverage ok`). *docs-hygiene*: the prose is plain and accurate, with no private references, no sandbox paths and no bare legacy issue numbers. Hygiene reports 0 findings.
- **Tasks**: T029 to T036 are ticked and their work is present. Nothing outside the phase's Touches list changed apart from the tasks file and the phase's review evidence.

## Test quality

- `tdd-check.sh 4` gives `exempt`, kind `no-behaviour`, with no problems. The recorded check bound head `4363b88`, so I re-ran it myself on HEAD `f15e097` and got the same result. I checked the exemption: the phase changes no source behaviour. The diff to `src/` is JSDoc only. Every new test guards code that already existed on base, so no red commit could fail for missing behaviour. The exemption is justified.
- In place of red evidence, I repeated each mutation independently in a disposable worktree at `f15e097` and ran `npx vitest run --project logic test/logic/controller.test.ts`. None of them was committed, and I removed the worktree afterwards.
  - The `via` branch is removed from `resolveHandler`. Both `via` tests fail, with 2 failed and 66 passed.
  - `.some` becomes `.every` in `dataLoaded`. The partial-data test fails, with 1 failed and 67 passed.
  - The epoch check is dropped at `:444` only. The `onChange` test and the twice-quickly test fail, with 2 failed and 66 passed.
  - The epoch check is dropped at `:459` only. The `onState` test and the twice-quickly test fail, with 2 failed and 66 passed.
  - Both checks are dropped. All three epoch tests fail.

  These results match `tdd-exempt.md` exactly.
- No test is skipped, focused or conditional. No test asserts only a snapshot or only a mock. Every assertion is on the controller's observable snapshot or on the reads the client records. No existing test was changed or weakened: the diff to `controller.test.ts` adds lines only.

## Checks run

All on candidate `f15e0977af951dea3ad041b8d7ee4455ceeb6a98`:

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 4` | exempt (no-behaviour), no problems |
| `pnpm --filter @moes-media/mission-shell typecheck` | exit 0 |
| `pnpm --filter @moes-media/mission-shell test:logic` | exit 0, 18 files, 421 tests passed |
| `pnpm lint` | exit 0 |
| `pnpm lint:styles` | exit 0 |
| `npm run hygiene` (sync-check and `check-hygiene.mjs`) | exit 0, `hygiene: 0 finding(s)` |
| `node scripts/gate-proof.mjs leg --gate stylelint --out <scratch>` | exit 0, `stylelint proven (clean 0, planted 2)`, `patternMatched true`, `tokenAbsentFromCleanOutput true` |
| `node scripts/gate-proof.mjs coverage` | `coverage ok` |
| `node --test scripts/gate-proof` | 59 passed, 0 failed |
| Mutation runs (five, in a disposable worktree) | each fails the expected tests (see Test quality) |

My first try at the stylelint leg ran in the disposable worktree and failed because of my setup, not the candidate: pnpm refused to reinstall the symlinked `node_modules` without a TTY. That run does not count. The leg then ran in the main checkout on the same candidate and passed (row above). The shared Rust checks (`cargo fmt`, `clippy`, `cargo test`) were not run: this phase touches no Rust.

Architect Andy does not apply (`architecture-check.sh required`: `{"applicable":false}`).

## Earlier findings

This is round 1, so there are no earlier findings.
