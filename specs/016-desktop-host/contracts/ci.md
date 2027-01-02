# Contract: gates and workflows (016)

Under the operator's F1 decision (plan.md "Decisions at the plan gate"), everything that does not need the
`mission-ui` bundle is an active gate now; the end-to-end run and the installer bundle step are dormant gates in
`gates/dormant.json` with their plants until #9–#14 let `mission-ui` build. Under the F2 decision, `desktop` is a
required gate on every pull request with a desktop-only pinned rust-cache; its budgets are set from measured numbers
in phase 3 and recorded in `docs/ci.md`.

## `Gate: rust` (job `rust`, changed)

`ciCommand` (the gate step and every plant in `gates/plants/rust/plant.json` agree exactly; the cheap cross-target
checks run before clippy and the test suite, so their plants fail early):

```text
cargo fmt --all --check
&& RUSTFLAGS='-D warnings' cargo check -p studio-core --all-targets --frozen --target x86_64-pc-windows-msvc
&& RUSTFLAGS='-D warnings' cargo check -p studio-core --all-targets --frozen --target aarch64-apple-darwin
&& cargo clippy --workspace --exclude studio-desktop --all-targets --frozen -- -D warnings
&& cargo test --workspace --exclude studio-desktop --frozen
```

pnpm-free, no apt, timeout 5 min. The three existing plants change their `ciCommand` to this string. New plants:

| Plant | Fails at | `expectFailPattern` |
|---|---|---|
| a workspace member missing from the expected list of `crates/studio-workspace-check/tests/members.rs` (the overlay edits that list; `Cargo.toml` and `Cargo.lock` stay valid under `--frozen`) | `cargo test` (`studio-workspace-check`) | `plant_member_rust` |
| a `[[bin]]` added to a default member | `cargo test` (`studio-workspace-check` release-outputs test, R14) | `plant_release_bin_rust` (phase 1); from phase 3 (T114) `("studio-core", "plant_release_bin_rust")`, a text only the release-outputs assertion prints (cargo's `Running unittests src/bin/plant_release_bin_rust.rs` line matches the old one) |
| a Windows-only warning in `studio-core` | cross-target check (Windows) | `plant_windows_rust` |
| a `studio-core` test file using `std::os::unix` without its `cfg` gate | cross-target check (`--all-targets`) | `plant_unix_test_rust` |

Cross-target proof of the library (R15, "Since 006, phase-1 probe"): the checks above need the `studio-core`
library to compile for both targets, which it does only after phase 1's T113 (`ChildGuard::pgid()` on every target).
The `cargo test` step also runs `crates/studio-workspace-check/tests/cross_target.rs`, which checks that library for
both targets with the same `RUSTFLAGS`, so in the same target directory it reuses the artifacts of the checks above.

Timing: the cross-target checks add an estimated 60–90 s cold (re-estimated from the probe of R15; measured in phase 1,
with the `cross_target` test's own time noted). The rust job was 84 s (`docs/ci.md`), so it will pass the "revisit if
the rust job passes 2 minutes" line: phase 1 measures the job and its leg (clean run plus seven plants), re-sizes the
leg timeout (6 min today) to about 2× the measured p95, and records in `docs/ci.md` "Rust caching" whether the rust job
now takes a cache, with the numbers. Both the rust job and its proof leg run `cargo fetch --locked` over the whole
`Cargo.lock`, which phase 2 (`windows-sys`) and phase 3 (the Tauri tree) grow, so phase 3 re-measures the job and its
leg with the same method (T109) and records the numbers; a later phase that changes `Cargo.lock` repeats it. A p95 past
the job's 5-minute budget stops the run for a report (SC-006).

## `Gate: desktop` (job `desktop`, new, active from phase 3)

Environment: one composite action, `.github/actions/desktop-env/action.yml`, used by the `desktop` job, its proof-leg
matrix entry and (its apt part) the installer workflow's Linux job:

- the pinned toolchain (`rustup toolchain install`, which reads `rust-toolchain.toml` with both extra targets);
- `Swatinem/rust-cache` pinned to a 40-hex SHA with `shared-key: desktop` (one cache for the gate and its proof
  leg), default `cache-targets`, `cache-all-crates: false`, `save-if: github.ref == 'refs/heads/main'`;
- apt packages, one list checked against both `ubuntu-24.04` (gate, leg) and `ubuntu-22.04` (installer) names:
  `libwebkit2gtk-4.1-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`, `xvfb`, `llvm` (for `llvm-rc`, the
  Windows resource compiler `tauri_build` runs for `icons/icon.ico` in the `x86_64-pc-windows-msvc` check); with input
  `e2e: 'true'` also
  `webkit2gtk-driver` and `cargo install --locked tauri-driver --version 2.2.0` (dormant e2e gate only);
- `cargo fetch --locked` and a frozen pnpm install through `./.github/actions/node`, unless its input `node` is
  `'false'` (default `'true'`; the proof leg sets `'false'`, because the leg's own `./.github/actions/node` step
  already installs from the matrix entry).

`ci.yml`'s proof-leg job gains `desktop` in its `matrix.gate` list and this `include` entry (since mission 028 every
entry sets `jobs` and `deadline_ms`; `scripts/gate-proof/gate-proof.test.mjs` requires `jobs: 1` and `deadline_ms: ''`
for every gate but `hygiene`):

```yaml
- gate: desktop
  timeout: 60        # initial; re-sized from measured numbers (Budgets)
  pnpm: 'true'
  fetch: ''
  install: 'true'
  jobs: 1
  deadline_ms: ''
```

The desktop leg stays serial (`jobs: 1`, no worktree pool): the clean run and the planted runs follow one another over
the one shared `desktop` cache, which is the cost the operator accepted (F2 option A, Budgets). Its "Install the pinned
Rust toolchain" and "Fetch locked crates" conditions become `matrix.gate == 'rust' || matrix.gate == 'desktop'`, and a
step `uses: ./.github/actions/desktop-env` with `node: 'false'` runs `if: matrix.gate == 'desktop'`. `all` needs
`desktop`.

`ciCommand` (gate step and every plant in `gates/plants/desktop/plant.json` agree exactly, changed together in one
commit). Its final form, from phase 7:

```text
cargo fmt -p studio-desktop --check
&& pnpm --filter @ocelle/studio-desktop build:minimal
&& pnpm --filter @ocelle/studio-desktop typecheck:full
&& RUSTFLAGS='-D warnings' cargo check -p studio-desktop --release --frozen --target x86_64-pc-windows-msvc
&& RUSTFLAGS='-D warnings' cargo check -p studio-desktop --release --frozen --target aarch64-apple-darwin
&& cargo clippy -p studio-desktop --all-targets --frozen -- -D warnings
&& cargo clippy -p studio-desktop --all-targets --features e2e-faults --frozen -- -D warnings
&& cargo build -p studio-stub --frozen
&& xvfb-run -a cargo test -p studio-desktop --frozen
&& xvfb-run -a cargo test -p studio-desktop --features e2e-faults --frozen --test exit_paths
&& pnpm --filter @ocelle/studio-desktop test
&& node --test apps/desktop/e2e/run.test.mjs apps/desktop/scripts/check-release-binary.test.mjs
```

How it grows, phase by phase (each change to the gate step and every plant in one commit):

| Phase | Task | `ciCommand` change |
|---|---|---|
| 3 | T047, T048 | set: the final form with `typecheck` in place of `typecheck:full`, without the `exit_paths` line and without the last `node --test` line |
| 4 | T074 | insert `&& xvfb-run -a cargo test -p studio-desktop --features e2e-faults --frozen --test exit_paths` after the `cargo test -p studio-desktop --frozen` line |
| 5 | T090 | replace `typecheck` by `typecheck:full` |
| 6 | T111 | append `&& node --test apps/desktop/e2e/run.test.mjs` |
| 7 | T112 | add `apps/desktop/scripts/check-release-binary.test.mjs` to that `node --test` |

Phase 3 cannot carry the `exit_paths` line: `tests/exit_paths.rs` arrives in phase 4 (T060), and cargo exits with an
error when `--test` names a missing target, so the phase-3 gate step, its proof and its measurement run without it
(analysis I12); T074 adds it to the gate step and every plant in one commit and runs the gate's proof and coverage,
and T075 re-measures. The two Node tests (the e2e launcher's failures, the release-binary check of R10) are outside
the vitest project over `test/` and outside the hygiene gate's fixed `test:scripts` list, so this gate is their active
CI run while `desktop-e2e` and `desktop-bundle` are dormant.

- `build:minimal` builds the web entry in Vite mode `minimal` (`index.html` plus `src/minimal.ts`, no `mission-shell`
  or `mission-ui` import), which is what `frontendDist` holds in this gate (R2).
- Scripts and configs (operator-approved precondition of op 034, relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck; op 034's desktop suite never runs or parses these scripts: it requires each script
  text to equal its fixed pair, runs the paired `tsc` argv itself in `apps/desktop`, applies the suppression below
  itself and checks with `tsc --showConfig` that the tsconfig covers every test file): `apps/desktop/package.json` `typecheck` = `node
  scripts/typecheck.mjs`, which runs `tsc --noEmit -p tsconfig.json --pretty false`; `typecheck:full` = `node
  scripts/typecheck.mjs --full`, which runs `tsc --noEmit -p tsconfig.full.json --pretty false`.
  `apps/desktop/tsconfig.json` covers `src`, `test` and `e2e` without `src/main.ts`; `apps/desktop/tsconfig.full.json`
  extends it and adds `src/main.ts`. The wrapper `apps/desktop/scripts/typecheck.mjs` filters only one suppression:
  an unresolved `@spec-kitty/*` specifier in a diagnostic located in `packages/mission-ui/**`. It lands complete in
  phase 3's scaffold commit (operator decision OQ-1 a, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck), so
  the package script resolves from the scaffold on and runs exactly what op 034's desktop suite runs itself on the
  scaffold and at the red commit (the same argv and suppression).
- `typecheck` is `tsc --noEmit` over `src`, `test` and `e2e` except `src/main.ts`, the one module whose run-time
  imports reach `mission-ui`; `typecheck:full` includes it (with the ambient `*.svelte` declaration
  `apps/desktop/src/svelte-modules.d.ts`, R2). Phase 5, which adds `src/main.ts`, replaces `typecheck` by
  `typecheck:full` in this `ciCommand` (the gate step and every plant), so FR-001's web entry is typechecked by the
  active gate; the dormant `desktop-bundle` gate runs `typecheck:full` too. Type-only
  imports of the shell's `ShellHost` reach `mission-ui`'s root index, whose element files import `@spec-kitty/*`; the
  script (`apps/desktop/scripts/typecheck.mjs`) therefore fails on every diagnostic in an `apps/desktop` file and on
  every diagnostic elsewhere except an unresolved `@spec-kitty/*` module inside `packages/mission-ui` (the dormant
  `typecheck` gate's reason). Phase 3 confirms with a probe that the `mission-ui` types the decoder is checked against
  (`ProjectEntry`, `FolderEntry`) resolve fully.
- The cross-target checks are the macOS and Windows compile proof of `studio-desktop` on every change (operator
  decision D4, option a); they are `--release` so the `e2e-faults` release guard (R10) is compiled in them. Phase 3
  probes that Tauri checks for both targets on Linux; if it does not, the implementer stops and the operator decides.
- `exit_paths` launches the built app directly (pid known) under `xvfb-run`, with the `e2e-faults` hooks of R10; it
  is in the command from phase 4 (T074).

Plants (`gates/plants/desktop/`), with the phase that adds each:

| Plant | Fails at | `expectFailPattern` | Phase |
|---|---|---|---|
| a field added to one side's wire type | `cargo test` (`ipc_fixtures`) | `plant_wire_field_desktop` | 3 |
| a clippy warning in `studio-desktop` | first clippy | `plant_clippy_desktop` | 3 |
| a Windows-only warning in `studio-desktop` | cross-target check (Windows) | `plant_windows_desktop` | 3 |
| a decoder output type that no longer matches `mission-ui`'s `ProjectEntry` | `typecheck` (`typecheck:full` from phase 5) | `plant_types_desktop` | 3 |
| an added `connect-src` origin | `cargo test` (`csp`) | `plant_csp_desktop` | 4 |
| an added capability permission | `cargo test` (`capabilities`) | `plant_capability_desktop` | 4 |
| an `emit` call in `src-tauri/src` | `cargo test` (`no_event_emit`) | `plant_emit_desktop` | 4 |
| the navigation predicate widened to any `https:` URL | `cargo test` (`navigation`) | `plant_navigation_desktop` | 4 |
| `e2e-faults` added to `default` features | cross-target `--release` check (`compile_error!`) | `e2e-faults must not be enabled in a release build` | 4 |
| a clippy warning inside `#[cfg(feature = "e2e-faults")]` code | second clippy | `plant_faults_clippy_desktop` | 4 |
| `tauri-client.ts` no longer conforming to `MissionStatusClient` | `typecheck:full` | `plant_port_desktop` | 5 |
| `src/main.ts` passing the shell mount a `mode` that is not a `ShellMode` | `typecheck:full` | `plant_entry_desktop` | 5 |

Budgets: set from measured numbers in phase 3 (gate) and re-measured as each phase adds plants, each about 2× the
measured p95, recorded in `docs/ci.md`'s gate and budget tables. Estimate to be replaced: the gate step 8–12 min cold
and 4–6 min with the cache; the proof leg runs the clean run plus twelve planted runs, each recompiling only
`studio-desktop` (about 1.5–3 min each), so about 30–35 min with the cache and 40–45 min cold. The leg is on `all`'s
critical path (`all` needs `proof`, which needs every leg), so the measured leg sets the "Normal PR completion" row
of `docs/ci.md`, which phase 3 restates with the numbers (the 8-minute target no longer holds; the operator chose
this cost, F2 option A). Initial timeouts until measured: gate 20 min, leg 60 min.

Cache size: phase 3 records the measured compressed size of the `desktop` cache entry and how many such entries the
repository's 10 GB cache quota holds beside the existing ones, in `docs/ci.md` "Rust caching", with the rationale that
this job exceeds the 2-minute revisit line.

## Dormant gate `desktop-e2e` (added in phase 6, in `gates/dormant.json`)

Entry reason: needs the `mission-ui` bundle, which imports `@spec-kitty/*` until #9–#14. Re-activated in one pull
request as `docs/ci.md` "Dormant gates" describes (job `desktop-e2e` using `desktop-env` with `e2e: 'true'`, proof-leg
entry, `all` dependency).

```text
cargo build -p studio-stub --frozen
&& pnpm --filter @ocelle/studio-desktop e2e
```

The `e2e` script builds the full web entry and the app (`tauri build --debug --no-bundle --features e2e-faults`), runs
`tauri-driver` under `xvfb-run`, and exits non-zero when `tauri-driver`, `WebKitWebDriver`, the display, the stub
binary or any expected test is missing (an expected-test list in `apps/desktop/e2e/expected.json`; a missing or
skipped test fails). Plant (`gates/plants/desktop-e2e/plant.json`): the web entry issues a `fetch` to a loopback URL at
start, so the request-record and listener checks fail; `expectFailPattern` `plant_e2e_outside_request`.

## Dormant gate `desktop-bundle` (added in phase 7, in `gates/dormant.json`)

Same reason and re-activation rule. It is the Linux form of the installer bundle step:

```text
pnpm --filter @ocelle/studio-desktop typecheck:full
&& pnpm --filter @ocelle/studio-desktop build
&& pnpm --filter @ocelle/studio-desktop tauri build --bundles appimage
&& node apps/desktop/scripts/check-release-binary.mjs
```

`check-release-binary.mjs` fails if the built release binary contains the string `STUDIO_DESKTOP_E2E_` (R10). Plants:
`e2e-faults` enabled in the release build (fails at the `compile_error!`, pattern as above); the guard removed and the
feature enabled (fails at the binary check, `plant_release_binary_desktop`).

## `desktop-installers.yml` (new workflow, not a gate)

Triggers exactly: `push: branches [main]`, `workflow_dispatch`, `pull_request: paths [apps/desktop/**,
.github/workflows/desktop-installers.yml]` (FR-021). `concurrency: { group: desktop-installers-${{ github.ref }},
cancel-in-progress: ${{ github.event_name == 'pull_request' }} }`, as `ci.yml` does; no trigger changes.

Jobs:

- `build` (matrix `ubuntu-22.04` AppImage, `macos-14` `aarch64-apple-darwin` `.dmg`, `windows-2022` NSIS `.exe`):
  checkout, toolchain, on Linux the `desktop-env` apt step (same package list), frozen pnpm install, `pnpm --filter
  @ocelle/studio-desktop build`, `tauri build --bundles <kind>`, `check-release-binary.mjs`, upload the unsigned
  artifact. Actions pinned to SHAs. Permissions `contents: read`. Artifacts: `studio-desktop-linux-x86_64.AppImage`,
  `studio-desktop-macos-aarch64.dmg`, `studio-desktop-windows-x86_64-setup.exe`.
- `sign` (needs `build`): runs only `if: github.event_name == 'push' && github.ref == 'refs/heads/main'`, bound to a
  protected environment `desktop-signing`; downloads the unsigned artifacts and signs them (Apple import and
  notarization, Windows signtool), each signing step also skipped while its secret is absent. Branch-controlled code
  (`pnpm install`, `tauri build`) never runs in a job that can read a signing secret. This mission adds no secret and
  creates no environment.
- A vitest case `apps/desktop/test/installer-workflow.test.ts` parses the workflow and fails if a step that references
  a signing secret is outside the `sign` job or that job lacks the event/ref condition, or if the triggers differ from
  FR-021's list.

Landing (operator decision O1, option a, plan.md): the workflow file, this vitest case and the installer cost text in
`docs/ci.md` land in the pull request that re-activates `desktop-bundle`. Until then this mission lands only the
dormant gate, its plants, `check-release-binary.mjs` and this contract, and SC-005 is recorded as not run.

Cost: Linux ~12 min, macOS ~15 min, Windows ~15 min, about 42 runner-minutes per run (estimate, replaced by the
first measured run). `docs/ci.md` states runner-minutes per push to a pull request that touches `apps/desktop/**`,
per merged change (one `push` run) and that superseded pull-request runs are cancelled. No installer cache is added.

## `docs/ci.md` changes

Gate table (`desktop`, `rust` command), dormant list (`desktop-e2e`, `desktop-bundle`), "Run budget per change" (jobs
per run; the second workflow, its path filter and its runner-minutes per push and per merged change are added by the
`desktop-bundle` re-activation pull request, O1), "Performance
budgets" (the desktop gate and leg, measured; "Normal PR completion" restated on the `proof (desktop)` path), "Rust
caching" (the `desktop` shared cache, its size and quota share, the rust job re-evaluated against the 2-minute line).
