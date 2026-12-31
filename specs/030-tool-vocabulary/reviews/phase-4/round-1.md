---
phase: 4
round: 1
reviewer: reviewer-renata
verdict: approved
base: 8e08cc7e3cfa3188ab7277f9d31b692d2ce5d9de
head: 404be7c279eb29521de86f618429bc7c0e4cf481
tdd_check: pass
lenses: [contract, svelte]
architecture_receipt: architecture-1.json
architecture_digest: sha256:3268445630a88109cff3652a5bfe08b4c3c9e543644b4e247dc3821ae259be49
---

# Phase 4 review, round 1

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | note | test-quality | contract | packages/mission-shell/src/core/late-results.ts:247 | FR-026 says a project-independent request is always issued with none. The code enforces it, but no test pins it: in a disposable worktree, replacing line 247 with a read of `binding.projectId` for every binding left all 156 phase 4 tests green. The `ProjectBinding` type forbids `projectId` on `{ projectBound: false }`, so TypeScript callers cannot reach the gap, but a JS or cast caller could. | Optional: add a case that issues `{ projectBound: false, projectId: P1 }` (cast) and expects `{ requestId }` only. |
| R1-02 | note | test-quality | contract | packages/mission-shell/test/logic/host-settings.test.ts:483 | The test title says "step 4 before the host: no member is not-available only after the location check passes", while its comment and assertion show the opposite (step 2, member presence, comes before step 4). The assertion is correct; the title misleads. | Optional: rename to say that step 2 answers `not-available` before step 4 is reached. |
| R1-03 | note | boundary-io | contract | eslint.config.mjs:75 | Andy's ARCH-014 (note, remedy optional): the boundary patterns match extension-less specifiers only, so `../client/settings-fixture.js` passes lint. FR-007 still holds through the transitive walker of `settings-boundary.test.ts`. | Optional follow-up outside this mission, as ARCH-014 says. |

No blocking finding.

## Contract fidelity

- **Entry points (contract § Entry points and failures, plan D8, D12).** `src/settings/host-settings.ts` implements the
  seven signatures of the README table one for one. Order checked against the README steps 1 to 7: `precheck`
  (lines 59-63) does capability then member presence; apply decodes the PatchDetail (line 133), fills `projectId` from the
  envelope only for scope `project` (lines 136-139), validates the filled patch (line 140), then applies the
  `tools.edit-path` location rule (line 144); `callAndValidate` (lines 69-84) guards only the host call and runs
  `validateResult` outside the catch with the shell's resolved capabilities and the issued envelope. The answer is
  rebuilt from the issued envelope (lines 50-54), so `requestId`/`projectId` are always the envelope's, as the README
  requires. `safeCapabilities` (lines 90-99) awaits inside the try (sync throw and rejection both caught) and drops
  the label by returning only `capabilities` (FR-009, FR-010). No module state, no logging.
- **Capability/entry-point pairing.** Destructuring of `CAPABILITIES`, `FAILURE_CODES`, `ENTRY_POINTS`, `SCOPES`
  (lines 44-47) relies on table order; each pairing is pinned by the entry-point-order tests (a swap fails; my M7 and
  Andy's swaps confirm).
- **Late-result helper (FR-026, data-model § Late-result helper state).** `accept` (late-results.ts:251-262) applies
  rules 1 to 4 in order, drops an unknown subject, and settles only on acceptance, whatever the outcome. `issue` forces
  none for a project-independent binding (line 247; see R1-01).
- **Fixture host (FR-011, FR-030, § Host enforcement).** `createSettingsFixtureHost` enforces its own declared set
  (`not-permitted`), refuses a location patch without `tools.edit-path`, omits `device` and observation `location`
  without it, and decodes the published fixtures at load so drift fails at import.
- **Boundary (FR-007, D12).** Two patterns and one ignore added to `SHELL_BOUNDARY_PATTERNS` (eslint.config.mjs:74-76,
  467); the ignore covers only `client/settings-fixture.ts`. `testing.ts` is the only export site of the fixture host;
  `shell.ts` re-exports exactly the D12 names (pinned by `settings-surface.test.ts`).
- **host.ts (T032).** Seven optional members with `import type` only; pre-existing members and wrappers unchanged
  (diff adds lines only; the SC-003 signature guard pins them).
- **Scaffold deviation.** The scaffold `c5c98cb6` also carries T032 (type-only members). I read its diff: types and
  `throw new Error('not implemented')` bodies only, no test file. The deviation is stated in `evidence.md` and is sound.
- **Scope.** Changed files are the routed paths, the feature's review files, the task ticks of T026-T037 only, and
  `reviews/phase-3/evidence.md` line 5 (phase 3 R1-02 fix, stated in evidence).

Lens `contract`: no contract, schema or fixture file changed; the TypeScript side consumes the same published
fixtures the Rust side pins; drift fails at import of `./testing`. Lens `svelte`: no Svelte component changed;
svelte-check clean; `pnpm lint:no-io` clean; the shell reaches the host only through `ShellHost`; no mount path
references the new members (guard test). Architect Andy: receipt `architecture-1.json`, phase-status `ready: true`,
0 blocking, 0 operator decisions; ARCH-014 is a note (R1-03).

## Test quality

- Red commit `07431a31` holds only the four test files; no test file changed between it and HEAD
  (`git diff --name-only 07431a31..HEAD -- packages/mission-shell/test` is empty).
- `red-phase.log`: every failure is `Error: not implemented` from a scaffold body or an assertion that the behaviour is
  absent (shell.ts name list, positive boundary control, empty `settingsFixtures`); no syntax, import or type error
  (svelte-check exit 0). The 15 tests passing on the scaffold are the guards the tasks name.
- `tdd-check.json` (re-run by me on HEAD `404be7c2`): `pass`; final tests on base exit 2 (missing relative modules),
  on scaffold exit 1, on head exit 0.
- No `skip`/`only`/`todo`; the conditional expressions in tests are fixture guards or ternaries preceded by an
  explicit `ok` assertion. Console spies and an unhandled-rejection listener are asserted in `afterEach`.
- Acceptance coverage: US2 scenarios 1-4, US5 scenarios 1, 2, 4, 5, 7-13 and FR-009/FR-010/FR-030 each have a named test.
- My mutation probes (disposable worktree, removed): dropping rule 3 fails 1 test; dropping the settled check fails 2;
  never settling fails 2; filling `projectId` for every scope fails 14; validating with all capabilities fails 1;
  removing the capability check fails 15; not awaiting `capabilities()` fails 8; the R1-01 mutation survives.

## Checks run

All on candidate `404be7c279eb29521de86f618429bc7c0e4cf481` (code identical to `eeb283a6`; later commits change only
review files), node v22.24.0 (the repo's engine field wants 22.22.2; pnpm warns, no failure), pnpm 11.18.0.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 4` | pass (exit 0); `tdd-check.json` and `check-*.log` refreshed for this head |
| `pnpm --filter @moes-media/mission-shell exec vitest run --project logic host-settings late-results settings-boundary settings-surface` | exit 0, 4 files, 156 tests |
| `pnpm --filter @moes-media/mission-shell test:logic` | exit 0, 23 files, 603 tests |
| `pnpm --filter @moes-media/mission-shell typecheck` | exit 0, svelte-check 0 errors, 0 warnings |
| `pnpm lint` | exit 0 |
| `pnpm lint:no-io` | exit 0 |
| `pnpm lint:data-driven` | exit 0 |
| `pnpm contract:check` | exit 0, contract gate ok |
| `npm run hygiene` | exit 0, sync-check in sync, 0 findings |
| `tooling/speckit/bin/architecture-check.sh phase-status 4` | exit 0, ready, 0 blocking |

Not run: the mission-ui package-wide typecheck (dormant, #9 to #14), the mission-shell browser `unit` project and the
mission-ui vitest projects (#69), as the plan states; cargo (no Rust file changed); `node --test` script suites (no
script changed).

## Earlier findings

None: this is the first round of phase 4.
