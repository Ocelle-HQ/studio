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
partial data and the epoch guards (S2 (a)). Small hygiene items: remove the self-checking control, add a stylelint
plant entry with a payload-specific token (the existing entry stays), document the `openExternalLink` residual
risks. Every proof runs in the active `mission-shell` gate (`svelte-check` over `src/**` and `test/**`, plus the Node `logic` vitest project); nothing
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

**Performance Goals**: none new; no extra renders (the chrome rule is computed in the existing snapshot pass; the
latch is updated in the existing condition-change paths before their `emit()`).

**Constraints**: browser `unit` project, `unit-tests`, `visual` and `storybook-build` gates are dormant
(`gates/dormant.json`); every requirement is proved by type checking or logic tests. Public surface changes are
additive. Event and element names stay `sk-*` (the `studio-*` rename is #6; this mission lands before it or is
rebased onto it).

**Scale/Scope**: about 10 source files and 7 test files in one package, one added plant entry (the existing
`PlantStylelint.svelte.plant` entry is kept, so the overlay has two entries), two contract documents and the README.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Note |
|---|---|---|
| I. Screens perform no I/O | Pass | Shell-only change; no screen gains I/O. |
| II. Explicit host and app boundaries | Pass | `routeChanged` gains an optional, documented argument; `ShellOptions` becomes an explicit declared contract. |
| III. Rust and frontend contracts stay compatible | Pass | No `contracts/` change (fixture alignment deferred by triage 009). |
| IV. Accessibility, keyboard, visual regression | Pass | The banner latch keeps the snapshot's banner title and body unchanged by navigation within a degraded episode, so the notice has no text change to announce (improvement); logic tests pin the snapshot text only. The announcement itself is not verified in this mission: the banner renders `sk-notice` only in the dormant browser project; it is verified when the banner moves to Ocelle (#9–#14). No visual change; visual gate dormant and not needed. |
| V. Ocelle conventions | Pass | No styling change; view edit only removes a derived rule. |
| VI. Naming | Pass | Existing `sk-*` names kept; the new exported type name `MountedShell` carries no prefix (the `routeChanged` change argument is an inline type, research R9). |
| VII. Public-repository hygiene | Pending (dependency) | Not a Pass yet. `node scripts/check-hygiene.mjs` exits 1 on this branch with `private-repo-ref` findings, and every one of them is the bare operator id in a markdown flow record of this feature (the Operator column of `approvals.md`, the triage record's `decided_by`, review notes); the flow adds more such lines as it runs (each gate row of `approvals.md`, any `accepted_by` of an operator acceptance). The rule, not a count, decides: a finding is covered only if it is `private-repo-ref` for the bare id, occurring with no reference form, in a markdown flow-record path inside triage 011's scope; any other finding blocks. Operator decision on PLAN-DOCS-HYGIENE-1-001, option (b): such findings are covered by the hygiene exception of triage 011 (`triage/011-hygiene-operator-id-exception.md`; its spec is operator-approved at 0e8dd5b on its own branch, not on main), and the records are not reworded. Triage 011's approved scope ("Allow in flow records", spec FR-002) is decided by file path only: the bare id is accepted in markdown flow records, that is `triage/NNN-*.md`, `*.md` at the top level of `specs/NNN-*/` or `ops/NNN-*/`, and `*.md` under `reviews/` and `checklists/` of those directories; everywhere else (including `contracts/`, other subdirectories and non-markdown files) it stays a finding, and an organisation or repository reference form of the id (followed by `/`, preceded by `/`, or followed by `.` and a letter or digit) stays a finding everywhere, records included. Every current finding meets that rule (path and form checked in fixes-2.md and in the analysis at 1627a2c); no record of this feature uses a reference form. Triage 011 is approved but not landed; if its landed rule no longer covers a finding, that finding's rewording is planned then. This branch depends on triage 011 landing on main, and on main being merged into this branch, before this branch lands; a passing hygiene run on that merged commit is required then and is cited here. Issue references follow Risks ("Issue references"). |
| VIII. Test-first | Pass (dependency: mission 014) | Phases 1–3 start with a red commit (type test or logic test). Phase 4 adds tests for behaviour that already exists (no behaviour change): `tdd-exempt.md` kind `no-behaviour`, with mutation evidence recorded per test (each test fails against a named mutation). The story tooling must see this feature's tests: today `story-test.sh` (the story `test_command`) runs only `*.test.mjs` and cargo, so `red.sh` would record no red commit and `tdd-check.sh` would fail Phases 1–3 (analysis I1 (1627a2c)). Operator decision (a) on analysis I1 (1627a2c), relayed by the orchestrator 2026-12-21: a separate mission, triage 014 (mission, class `governance-security`, branch `claude/tooling-story-test-suites`), adds the mission-shell `svelte-check` and vitest `test:logic` suites to `story-test.sh` (a type-test failure counts as a test failure, exit 1) and fixes the worktree setup used by `red.sh` and `tdd-check.sh`. Implementation of this feature does not start until mission 014 is on main and main is merged into this branch (tasks.md T000). How that merge is done is operator decision (a) on analysis finding I1 (2bc88bb) (2026-12-21, relayed by the orchestrator), the operator's recorded exception to the `ocelle-run` rule "never merge `main` during a run" (`.claude/skills/ocelle-run/SKILL.md` step 4.1): the lane orchestrator itself runs `git merge --signoff origin/main` (never a rebase), outside any delegated step, only after mission 014 is on main, and before `base.sh 1`; no implementer agent ever merges. `ocelle-run` step 4.1 is then read as "no merge commit after the fold base": every phase fold starts at or after `reviews/phase-1/base.sha`, which follows the merge. The landing fold (`/ocelle-land` step 7) starts at `reviews/phase-1/base.sha` (or a later remap commit of a phase fold), never at the PR base, because `fold-history.sh` refuses a range that holds a merge commit; `/ocelle-land` does not read plan.md, so that base is also written in the PR body and the run summary (Risks "Merge of main before Phase 1"). After the merge, T000 checks that `story-test.sh` runs the mission-shell suites; if it does not, stop and ask the operator. `red.sh` and its recorded `red-commits` are then the red evidence; `reviews/phase-N/evidence.md` stays a supplementary record. |
| IX. Independent review | Pass | Review per phase by reviewer-renata with the class lenses. |
| X. Signed-off commits | Pass | All commits `git commit -s`, conventional. |

Post-design re-check: I–VI and IX–X pass; VIII passes once mission 014 is merged (its row); VII is pending on triage
011 as stated in its row.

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
│   ├── controller/shell-controller.ts     # typed IntentCommands and typed field reads; banner episode state (closed in detach); replace at each call site
│   ├── controller/snapshot.ts             # chromeOf gets the degraded rule; buildSnapshot uses the latched flag
│   ├── core/host.ts                       # routeChanged(route, change?) and its JSDoc; safeRouteChanged(host, route, replace); openExternalLink JSDoc
│   └── intents/table.ts                   # unchanged handlers, now type-checked against typed commands
└── test/
    ├── shell/entry.test.ts                # exact keys and mutual equality of ShellOptions; MountedShell literal shape + ReturnType
    ├── binding.test.ts                    # typed samples; self-check control removed
    └── logic/
        ├── intent-types.test.ts           # NEW: @ts-expect-error per command detail (rename guard)
        ├── chrome.test.ts                 # NEW: table of US2 scenario 1, project and mission layouts
        ├── banner-latch.test.ts           # NEW: latch per episode, whole connection.copy, setClient case
        ├── route-changed.test.ts          # NEW: replace per call site, including navigate re-selection
        ├── host.test.ts                   # safeRouteChanged callers (:115, :120, :124) pass replace
        └── controller.test.ts             # :328 chrome under service-missing; via hop alone; partial data; epoch guards (leakyClient)
gates/plants/stylelint/plant.json          # second PlantStylelint.svelte.plant entry, `#ff0000 is a literal`
kitty-specs/mission-shell-01M50D2J/contracts/
├── connection-presentation.md             # CP-1 A2 (:25-28) rewritten: latch
└── shell-api.md                           # routeChanged signature and call sites (:38-40); openExternalLink risks
```

**Structure Decision**: one package (`packages/mission-shell`), its tests, one added plant entry and the mission-shell
contract documents. No other package changes; `packages/mission-ui` is read for types only.

## Phases

Each phase is one implement → review unit (`tasks.md`). Order matters: Phase 1 first (before #6 renames the events).

| Phase | Requirements | Red evidence | Touches |
|---|---|---|---|
| 1. Typed surface | FR-001, FR-002, FR-003, FR-004, FR-010 | `typecheck` fails on the `shell.MountedShell` import in `entry.test.ts` and on the typed-detail tests in `intent-types.test.ts`. The rename probes (a local rename of `query` in `SkSearchDetail`, and separately of `filter` in `SkFilterChangeDetail`, each failing `typecheck` in `src/controller/shell-controller.ts`; research R1; SC-001) are not red evidence: at the red commit the controller's field reads are still untyped, so neither can fail there. They are the phase's completion proof, run and recorded in T010 after the typing (T008). The exact-keys and mutual-equality checks of `ShellOptions` are regression guards (green before the change), not red evidence; "declared, not derived by `Omit`" is verified by review (research R2) | options.ts, mount.ts, shell.ts, shell-controller.ts (IntentCommands and typed field reads), entry.test.ts, intent-types.test.ts, binding.test.ts, README (:34) |
| 2. Snapshot owns the degraded rules | FR-005, FR-006 | `test:logic` fails: chrome table rows for degraded conditions on a project-layout and a mission-layout destination; `controller.test.ts:328`; the latch scenarios that today's code gets wrong (whole `connection.copy`): navigation within an episode, and a switch between the two degraded conditions with a data change (degrade with nothing loaded, load data within the episode, then switch; the latched without-data copy of the new condition is expected). The `setClient` case and the recovery case (US2 scenario 4) pass before the change, because `buildSnapshot` picks the body from `dataLoaded(input)` on every build (`snapshot.ts:485`): they are regression guards (green at red), not red evidence, proven by the Phase 2 mutations "episode kept open in `detach()`" (the `setClient` case fails) and "episode kept open when the condition leaves the degraded set" (the recovery case fails); the mutation "body from `dataLoaded(input)` every time" fails the navigation case | snapshot.ts, shell-controller.ts (episode state, transitions in attach/onChange/onState, close in detach), MissionShell.svelte, chrome.test.ts, banner-latch.test.ts, controller.test.ts (`:328` `chrome.status` becomes `'ready'`, `chrome.errorMessage` empty), README (`:149-151` rewritten), connection-presentation.md (`:25-28` rewritten) |
| 3. routeChanged replace | FR-009 | `test:logic` fails: each call site's `replace` value, including `navigate` re-selecting the current destination (`true`) | host.ts (signature, JSDoc `:20-22`, `safeRouteChanged` with required `replace`), shell-controller.ts, route-changed.test.ts, host.test.ts (`:115`, `:120`, `:124` pass `replace`), README (`:60`, `:113-126`, `:169`), shell-api.md (`:38-40`) |
| 4. Tests, plant and docs | FR-007, FR-008, FR-011, FR-012 | `tdd-exempt.md` kind `no-behaviour`; for each new test a mutation run recorded (break hop, `.some`→`.every`, drop the epoch check at `:363`, drop it at `:378`, one run each) showing it fails; stylelint proof leg green with both plant entries matched | controller.test.ts (via, partial data, epoch guards with `leakyClient`), plant.json (second entry added, first kept), host.ts JSDoc, shell-api.md |

FR-013 (test-first, gates green) applies to every phase.

## Risks

- **#6 rename in flight**: Phase 1 and the rename both edit `shell-controller.ts`, `intents/table.ts` and
  `binding.test.ts`. Land Phase 1 first or rebase onto #6.
- **#10 and #14 rebuild the view**: the only view edit is deleting the three derived lines; keep it that small.
- **Binding test is type-checked only**: reviewers must not count it as run-time evidence (spec Edge Cases).
- **Plant token**: must be absent from a clean run and free of quotes (`scripts/gate-proof/lib.mjs:235`, `:545`). The
  second entry adds one `pnpm lint:styles` run (about 7 s) to the stylelint proof leg, inside its 4-minute timeout.
- **Issue references**: `scripts/hygiene/rules.mjs` (`:134`, `:247-248`) rejects a bare `#N` under `kitty-specs/`,
  and `legacy-refs.mjs` maps legacy `#9`–`#11` to the old screen missions, so a bare `#9-#14` is ambiguous. Edits to
  the two `kitty-specs/mission-shell-01M50D2J/contracts/` documents write `studio#N`; code and test comments write
  `Studio #N`. Run `node scripts/check-hygiene.mjs` before each docs commit.
- **Hygiene dependency (triage 011)**: until triage 011's hygiene exception is on main and main is merged into this
  branch, the hygiene check reports operator-id findings in this feature's flow records (Constitution Check VII), and
  the flow keeps adding them (gate rows of `approvals.md`, `accepted_by` of an operator acceptance). Judge them by
  rule, not by count: a finding is covered only if it is `private-repo-ref` for the bare id, with no reference form,
  in a markdown flow record inside triage 011's path scope (`triage/NNN-*.md`; `*.md` at the top level of
  `specs|ops/NNN-*/`; `*.md` under their `reviews/` and `checklists/`); any other finding blocks. Triage 011's spec is
  operator-approved (0e8dd5b, path rule unchanged) but not landed: re-check the findings against its landed rule, and
  plan the rewording of any finding it no longer covers. New flow records of this feature keep the id bare and out of
  `contracts/`. This branch does not land before that; the passing run on the merged commit is cited in row VII.
- **Story tooling dependency (mission 014)**: the story `test_command` (`tooling/speckit/bin/story-test.sh`) does not
  run the mission-shell `svelte-check` or vitest suites today, so `red.sh` cannot record this feature's red commits and
  `tdd-check.sh` would fail Phases 1–3 (Constitution Check VIII). Triage 014 (mission, branch
  `claude/tooling-story-test-suites`) adds those suites and fixes the worktree setup; it lands first. Implementation
  does not start until mission 014 is on main and main is merged here, and the merged `story-test.sh` is checked to run
  the mission-shell suites (tasks.md T000). If mission 014 lands with a different shape (for example a type error still
  classed as exit 2), stop and ask the operator before Phase 1.
- **Merge of main before Phase 1 (operator decision (a) on analysis I1 (2bc88bb), 2026-12-21)**: the operator's recorded
  exception to the `ocelle-run` rule "never merge `main` during a run". The lane orchestrator runs `git merge --signoff
  origin/main` itself (never a rebase), outside any delegated step, only after mission 014 is on main, and before
  `base.sh 1`; no implementer agent ever merges (a delegated `implement` step would also fail `scope-check.sh`, since
  the merge brings in files such as mission 014's `triage/*` record). The merge commit then sits before
  `reviews/phase-1/base.sha`, so phase folds are unaffected. The landing fold must start at `reviews/phase-1/base.sha`
  (or a later remap commit of a phase fold), never at the PR base: `fold-history.sh` refuses a range that holds a merge
  commit. `/ocelle-land` does not read plan.md or tasks.md (its step 0 reads `triage.ref`, `approvals.md`, the run
  summary and the phase reviews, and its step 7 otherwise folds from the PR base, which `fold-history.sh` rejects with
  exit 2). So the landing-fold base (phase 1's `base.sha`, or a later remap commit of a phase fold, named by commit)
  must also be written in the PR body and in the run summary (`summary.sh --commit`), where the landing pass reads it.
  If the merged `story-test.sh` does not run the mission-shell suites, stop and ask the operator.

## Complexity Tracking

No constitution violations. Row VII is pending on a dependency (triage 011), not waived: triage 011's path-scoped
exception (bare operator id in markdown flow records under `triage/NNN-*.md` and `specs|ops/NNN-*/` top level,
`reviews/` and `checklists/`; reference forms still findings everywhere) covers every finding that meets that rule,
and its operator-approved spec (0e8dd5b) keeps that path rule; it may still change before it lands. Row VIII depends
on mission 014 landing first (operator decision (a) on analysis I1 (1627a2c)); no TDD check is relaxed or waived for
Phases 1–3.
