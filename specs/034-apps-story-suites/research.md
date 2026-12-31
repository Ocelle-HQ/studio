# Research: Story test suites for apps/* and the desktop cargo legs

Sources read: `tooling/speckit/bin/story-suites.mjs`, `story-test.sh`, `.specify/extensions/story/scripts/`
(`common.sh`, `red.sh`, `tdd-check.sh`, `route.sh`), `tooling/speckit/bin/scope-check.sh`, spec/plan 014, the 032
branch (`claude/032-mission-ui-story-suite`, `story-suites.mjs`, `story-test.sh`), 016 at `ddae5e08` (plan, research
R1/R14, tasks T031, T095, notes), 017 at `9ce6ee97` (plan, tasks T001, T066). Sandbox facts: `xvfb-run` present,
`pkg-config --exists webkit2gtk-4.1` false.

## R1. Ownership and test files

- **Decision**: D1's table; `test_pathspec` gains `:(glob)apps/desktop/test/**` and `:(glob)apps/dashboard/web/test/**`.
- **Rationale**: mirrors `packages/mission-shell/test/**` (014); covers helpers and `launcher.ts` (017 T001 b, c1).
  Fixture directories read by Rust and TypeScript tests select both readers (constitution III).
- **Alternatives**: a `fixtures` pseudo-suite (rejected: it would run nothing); owning fixtures by `cargo` only
  (rejected: the TypeScript reader would go unjudged).

## R2. Shared input with the package absent

- **Decision**: a not-run record for `desktop` and `dashboard-web` only (D2), aligned with 032's shared-input skip.
- **Rationale**: without it, every `tooling/speckit/` or lockfile change exits 2 wherever the packages do not exist
  (SPEC-1-01), including `main` and this mission's own phases.
- **Alternatives**: dropping the suites from shared-input selection entirely (rejected: a lockfile change must still
  test the packages where they exist).

## R3. One TypeScript mapping module

- **Decision**: extract `MS_MAP` into `story-ts-map.mjs`; add a `tsc` parser.
- **Rationale**: three suites with the same vitest and typecheck rules; one code path keeps 014's rules identical and
  testable without heredocs. 016's desktop typecheck is `tsc --noEmit` (plan line 59); 017's is `svelte-check
  --fail-on-warnings` (plan line 68).
- **Alternatives**: running `pnpm run typecheck` and parsing human output (rejected: human formats change; 014 D5
  parses machine output for the same reason).

## R4. Integration leg mechanics

- **Decision**: existence check after overlay; binaries built with the cargo suite's `CARGO_TARGET_DIR`.
- **Rationale**: 017 T066 resolves both binaries from `$CARGO_TARGET_DIR/debug/`. The `tdd-check` runs are
  sequential, so one shared target dir serves each worktree's build in turn (cargo's own lock serialises any
  overlap).
- **Alternatives**: building once in the main checkout (rejected: the base and scaffold worktrees must test their own
  binaries).

## R5. Reading the leg-only fact

- **Decision**: a small TOML-table scan of `apps/desktop/src-tauri/Cargo.toml` for a `tauri` key in `dependencies`
  or `target.*.dependencies`, plus `apps/desktop/package.json` existence, read via `git show` in the flow.
- **Rationale**: the flow must judge the phase HEAD's tree without a worktree (2-01c); `cargo metadata` needs a
  checkout and is slower. Fixtures pin both conditions and neither.
- **Alternatives**: `cargo metadata --no-deps` on HEAD (rejected: needs a worktree per call).

## R6. Where the opt-in lives

- **Decision**: `reviews/phase-N/legs.json` written by the orchestrator's `legs.sh`, scope-check anchored.
- **Rationale**: committed, per phase, readable by `red.sh` and `tdd-check` alike; same pattern as `route.json`; the
  implementer cannot widen or narrow what judges its own phase (constitution IX).
- **Alternatives**: a line in `tasks.md` (rejected: prose, not machine-checked); an environment variable (rejected:
  not reproducible across runs, FR-010).

## R7. Leg prerequisites

- **Decision**: `pkg-config --exists webkit2gtk-4.1`, `build:minimal` via pnpm offline, the `frontendDist` bundle
  check, `xvfb-run` on `PATH`; all stubbed in tests.
- **Rationale**: 016 plan: Tauri needs webkit2gtk and a built frontend; `exit_paths` runs under `xvfb-run`.

## R8. Feature-only files

- **Decision**: D8's three forms, read from source, not from `legs.json`.
- **Rationale**: FR-020; 016's `tests/exit_paths.rs` (`#![cfg(feature = "e2e-faults")]`) and `src/faults.rs`
  (declared under the feature).
- **Alternatives**: compiling twice to diff targets (rejected: needs the Tauri toolchain in every phase).

## R9. Does 014 FR-016 cover a missing `tauri` on base? (FR-009)

- **Finding**: yes for paths and imports into `tauri` from overlaid test files (E0432, E0433 are in FR-016's list);
  no for unresolved macros ("cannot find macro", no code), errors outside test files, and a `--features e2e-faults`
  refusal (cargo error, no rustc code). Stated in plan D10 and the docs.

## R10. Absent package on base

- **Decision**: `packageRed` (plan D10), modelled on FR-016's amendment-5 rule for a crate the phase adds.
- **Rationale**: 017 phase 1 and 016 phase 3 add their packages in the scaffold.

## R11. FR-018 mapping (pins: 016 `ddae5e08`, 017 `9ce6ee97`; re-pinned at tasks)

| Item | Requirement(s) | Plan |
|---|---|---|
| 016 T031: `apps/desktop` vitest suite runs every `apps/desktop/test/**/*.test.ts` | FR-002, FR-006 | D1, D4 |
| 016 T031: `studio-desktop` leg, `build:minimal` first, webkit2gtk present | FR-009 | D7 |
| 016 T031: `e2e-faults` leg under `xvfb-run` | FR-009 | D7 |
| 016 T031: how a phase opts in, in the header and `docs/development-workflow.md` | FR-010 | D6 (quotable wording) |
| 016 R1/Notes "default-members scope" | replaced by FR-008 (2-01, 2-01b, 2-01c) | D5 |
| 016 phase 6 T095 (`src/faults.rs`) | FR-020 | D7, D8; phase 6 must opt in to both legs (SPEC-3-01) |
| 017 T001 mapping `apps/dashboard/web/**` → unit + typecheck | FR-003 | D1, D4 |
| 017 T001 fixtures select `cargo` and the web suite | FR-007 | D1 |
| 017 T001 `test_pathspec` matches `launcher.ts` | FR-006 | D1 |
| 017 T001 (a) scaffold-added modules or files, package absent on base | FR-011, FR-012 | D10 |
| 017 T001 (b) helpers under `test/**` | FR-006 | D1 |
| 017 T001 (c1) integration leg builds both binaries in every worktree | FR-004 | D4 |
| 017 T001 (c2) no integration test file is not 2, config or not | FR-004 | D4 |
| 017 T001 (c3) dormant e2e spec: typecheck only, logged | FR-005 | D4 |
