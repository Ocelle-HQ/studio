# Research: Story test suites for apps/* and the desktop cargo legs

Sources read: `tooling/speckit/bin/story-suites.mjs`, `story-test.sh`, `.specify/extensions/story/scripts/`
(`common.sh`, `red.sh`, `tdd-check.sh`, `route.sh`), `tooling/speckit/bin/scope-check.sh`, spec/plan 014, the 032
branch (`claude/032-mission-ui-story-suite`, `story-suites.mjs`, `story-test.sh`), 016 at `ddae5e08` (plan, research
R1/R14, contracts/ci.md, tasks T031, T035, T044, T072, T095, notes), 017 at `9ce6ee97` (plan, tasks T001, T066),
`pnpm-workspace.yaml`. Facts of the designing environment (the Linux cloud session, probed 2026-12-31): `xvfb-run`
on `PATH`, `pkg-config --exists webkit2gtk-4.1` false, pnpm 11.18.0.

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

## R3. One TypeScript mapping module and the fixed typecheck

- **Decision**: extract `MS_MAP` into `story-ts-map.mjs`; add a `tsc` parser. The runner runs a fixed argv per suite
  and variant and only checks that the package's script is the expected text (plan D3); the desktop typecheck carries
  one named suppression; the full variant runs when `apps/desktop/src/main.ts` exists at the phase HEAD.
- **Rationale**: three suites with the same vitest and typecheck rules; one code path keeps 014's rules identical and
  testable without heredocs. 016's plan prose says `tsc --noEmit` (plan line 59), but its T044 and contracts/ci.md
  at `ddae5e08` run `typecheck`/`typecheck:full` through `apps/desktop/scripts/typecheck.mjs`, a Node wrapper that
  tolerates unresolved `@spec-kitty/*` specifiers inside `packages/mission-ui`; a raw `tsc` reports those outside
  `test/**`, which FR-002 makes 2. The operator chose (PLAN-ARCHITECTURE-1-001 (b)) to run raw `tsc` and carry that
  tolerance as a named, tested suppression (FR-002 amended), and (PLAN-SECURITY-1-001 (a)) to fix the argv in the
  runner: the judged tree's `package.json` is written by the implement role in the judged phase, so flags such as
  `--noCheck`, `--listFilesOnly` or a tsconfig without `test/` must not reach the run; mission-shell already fixes its
  flags in tooling (story-test.sh `SVELTE_CHECK_FLAGS`, held equal to the script by a test). 016 T035 defines both
  `typecheck` and `typecheck:full` in phase 3 and runs `typecheck:full` from phase 5, which adds `src/main.ts`, so the
  variant follows that file (PLAN-CORRECTNESS-1-002 (a)). 017's typecheck is `svelte-check --fail-on-warnings` (plan
  line 68). The exact desktop script texts and tsconfig names are copied from 016 at the tasks re-pin.
- **Alternatives**: running `pnpm run typecheck` and parsing human output (rejected: human formats change; 014 D5
  parses machine output for the same reason); reading the script and allowlisting flags (rejected by the operator,
  PLAN-SECURITY-1-001 option b); a machine mode of 016's wrapper (rejected by the operator, PLAN-ARCHITECTURE-1-001
  option a).

## R4. Integration leg mechanics

- **Decision**: existence check after overlay; binaries built with the cargo suite's package set
  (`cargo build --locked --offline --workspace --bins`, `--exclude studio-desktop` when leg-only) and
  `CARGO_TARGET_DIR`.
- **Rationale**: 017 T066 resolves both binaries from `$CARGO_TARGET_DIR/debug/`. The `tdd-check` runs are
  sequential, so one shared target dir serves each worktree's build in turn (cargo's own lock serialises any
  overlap). Probe (squad round 1, empty target dir): after `cargo test --workspace --locked --offline --no-run`,
  `cargo build --locked --offline -p studio-dashboard -p studio-stub` recompiled 14 units (tokio, hyper, axum, serde,
  …) in about 12 s, because resolver 2 (root `Cargo.toml`) unifies `studio-core`'s tokio and hyper features
  differently for that `-p` set; `--workspace --bins` after the cargo suite rebuilt only `studio-desktop`'s binary.
  The `studio-stub` build of the desktop legs uses the same command for the same reason.
- **Alternatives**: building once in the main checkout (rejected: the base and scaffold worktrees must test their own
  binaries).

## R5. Reading the leg-only fact

- **Decision**: a small TOML-table scan of `apps/desktop/src-tauri/Cargo.toml` for a `tauri` key in `dependencies`
  or `target.*.dependencies`, plus `apps/desktop/package.json` existence, read via `git show` in the flow.
- **Rationale**: the flow must judge the phase HEAD's tree without a worktree (2-01c); `cargo metadata` needs a
  checkout and is slower. Fixtures pin both conditions and neither.
- **Alternatives**: `cargo metadata --no-deps` on HEAD (rejected: needs a worktree per call).

## R6. Where the opt-in lives

- **Decision**: `reviews/phase-N/legs.json` written by the orchestrator's `legs.sh` from the phase's `**Legs**:` line
  in `tasks.md`; run as the `story-legs` command, a `legs` workflow step and an ocelle-run step after `route.sh`;
  denied to the implement role by scope-check (`legs_record`, as `route_record`); `tdd-check` applies HEAD's record to
  every run and lists differing red commits as information.
- **Rationale**: committed, per phase, readable by `red.sh` and `tdd-check` alike; same pattern as `route.json`; the
  implementer cannot widen or narrow what judges its own phase (constitution IX). `scope-check.sh`'s `anchors` are
  denied to the review role only, so the record needs its own glob in the implement role's denied list. `tasks.md` is
  approved by the operator, so the legs a phase runs are an operator-approved fact, not the orchestrator's choice.
  Red-commits are append-only, so an equality check between HEAD's record and each red commit's would leave a phase
  that needs a leg after its first red commit no recovery (operator decision on PLAN-FRESH-1-004 (a)).
- **Alternatives**: a line in `tasks.md` (rejected: prose, not machine-checked); an environment variable (rejected:
  not reproducible across runs, FR-010).

## R7. Leg prerequisites

- **Decision**: `pkg-config --exists webkit2gtk-4.1`, a defined `build:minimal` script, the `frontendDist` directory
  cleared then `pnpm --config.offline=true --config.verify-deps-before-run=false --filter ./apps/desktop
  --fail-if-no-match run build:minimal`, the bundle check, a `studio-stub` build, and `xvfb-run` on `PATH` for both
  legs; stubbed in `test:scripts`, the pnpm argument shape checked against the real pnpm in `test:story-flow`.
- **Rationale**: 016 plan: Tauri needs webkit2gtk and a built frontend; 016's contracts/ci.md runs `cargo build -p
  studio-stub --frozen && xvfb-run -a cargo test -p studio-desktop --frozen`, which the operator chose to match in
  FR-009 (PLAN-ARCHITECTURE-1-007 (b)). Probe with pnpm 11.18.0 (squad round 1): `pnpm --offline --filter
  ./apps/desktop run build:minimal` exits 1 (`Unknown option: 'offline'`); without a matching package `run` exits 0
  ("No projects matched the filters"), and with a package lacking the script it exits 0 too, hence
  `--fail-if-no-match`, the script check and the config-form offline flags (as `story-setup.sh` passes
  `--config.verify-deps-before-run=false`). Clearing `frontendDist` first makes the bundle check prove this run built
  it.
- **Not run**: no real run of either leg is possible in the designing environment (no webkit2gtk-4.1, probed
  2026-12-31); it is recorded as not run in the phase 5 evidence (`reviews/phase-5/notes.md`) and in this section.
  016 T031 records the first real run.

## R8. Inputs of `e2e-faults`

- **Decision**: D8's four textual rules over the end commit and the range's diff, not `legs.json`; no attribute
  shape excluded.
- **Rationale**: FR-020 as amended (operator decision on PLAN-SECURITY-1-003 (a)): a single-arm `any(feature =
  "e2e-faults")`, `cfg_attr`, `#[path]`, inline modules and item-level gates in always-compiled files all escape an
  attribute-shape parser; 016 T072 puts `#[cfg(all(feature = "e2e-faults", not(debug_assertions)))] compile_error!`
  in `src/lib.rs`. A textual match fails closed. 016's `tests/exit_paths.rs` (`#![cfg(feature = "e2e-faults")]`),
  `src/faults.rs` (declared under the feature) and `src/lib.rs` (the guard) are inputs.
- **Alternatives**: compiling twice to diff targets (rejected: needs the Tauri toolchain in every phase); closing the
  attribute shapes only (rejected by the operator, option b).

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
| 016 T044/T035 `typecheck.mjs` wrapper, `typecheck`/`typecheck:full` | FR-002 (suppression) | D3; precondition for T031: the wrapper runs exactly the runner's fixed `tsc` argv and filters only unresolved `@spec-kitty/*` diagnostics in `packages/mission-ui/**`; `typecheck:full` from the phase that adds `src/main.ts` |
| 016 contracts/ci.md desktop gate (stub build, `xvfb-run`) | FR-009 | D7 |
| 016 T072 release guard in `src/lib.rs`, the feature in `Cargo.toml` | FR-020 | D8 rule 1: from then on every phase that changes `src/lib.rs` or the crate's `Cargo.toml` opts in to `e2e-faults` (sent to the hosts lane) |
| 016 tasks: phases 3 to 6 name their legs | FR-010 | D6: a `**Legs**:` line per phase section (sent to the hosts lane) |
| 016 leg-only `studio-desktop` and root manifest or path-dependency changes | FR-008 (kept) | D5, D7: CI's regression scope, logged in every run without a leg |
| 017 T001 mapping `apps/dashboard/web/**` → unit + typecheck | FR-003 | D1, D4 |
| 017 workspace membership (`pnpm-workspace.yaml` lists `apps/*`, which does not match `apps/dashboard/web`; 017 at its pin never mentions the file) | FR-003, FR-004 | D2, D9: 017 must add `apps/dashboard/web` to `pnpm-workspace.yaml` (sent to the hosts lane, checked at T001); until then the suite is 2, `could not start: not a pnpm workspace package` |
| 017 T001 fixtures select `cargo` and the web suite | FR-007 | D1 |
| 017 T001 `test_pathspec` matches `launcher.ts` | FR-006 | D1 |
| 017 T001 (a) scaffold-added modules or files, package absent on base | FR-011, FR-012 | D10 |
| 017 T001 (b) helpers under `test/**` | FR-006 | D1 |
| 017 T001 (c1) integration leg builds both binaries in every worktree | FR-004 | D4 |
| 017 T001 (c2) no integration test file is not 2, config or not | FR-004 | D4 |
| 017 T001 (c3) dormant e2e spec: typecheck only, logged | FR-005 | D4 |
