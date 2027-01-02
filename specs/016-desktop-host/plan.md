# Implementation Plan: Desktop host, a Tauri 2 app over studio-core

**Branch**: `claude/w2-design-hosts-016` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/016-desktop-host/spec.md`, spec gate approved by the operator on
2026-12-22 (approvals.md, spec row: About, the link confirmation and the folder-missing message are native OS dialogs
and no new webview surface is added, FR-013/FR-014; relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck). Spec
check 2's notes SPEC-2-01 to SPEC-2-06 are carried into this plan as design decisions (research R9, R10, R11, R12,
R14, R15). Plan squad round 1's fixes and the operator's plan-gate decisions (below) are applied.

## Summary

`apps/desktop` becomes a Tauri 2 app: a native crate `studio-desktop` that owns one `studio-core` instance per open
project and serves the webview through Tauri commands (reads) and one Tauri Channel per subscription (raw changes plus
connection-state messages), and a web entry that registers the `mission-ui` elements, mounts the shell once in desktop
mode and implements `MissionStatusClient` over that IPC. OS-facing behaviour (About, licence files, link confirmation,
Open Folder…, folder-missing message, zoom, opener, clipboard) is native and reached through seams the Linux tests
replace. `studio-core` gains the Windows Job Object, `PATHEXT` handling and `ChangeStream::is_live`. The workspace gets
`default-members` without the desktop, a `studio-workspace-check` crate (#27) and cross-target checks in `Gate: rust`;
the desktop crate gets its own required `desktop` gate (the only gate that compiles, lints and tests it, including its
macOS and Windows cross-target checks). The real-webview end-to-end run and the installer bundle step are written in
this mission and registered as dormant gates until the Ocelle migration (#9–#14) lets `mission-ui` build; the
installer workflow itself lands with the bundle gate's re-activation (O1).

Design decisions are in [research.md](./research.md), the IPC contract in [contracts/ipc.md](./contracts/ipc.md), the
`studio-core` delta in [contracts/rust-api.md](./contracts/rust-api.md), the gate and workflow shape in
[contracts/ci.md](./contracts/ci.md), the types in [data-model.md](./data-model.md), the validation runs in
[quickstart.md](./quickstart.md).

**Blocking dependency (F1, decided, research R2, R22):** the web entry must register the `mission-ui` elements
(FR-001), but 19 files under `packages/mission-ui/src` (16 under `elements/`) still import `@spec-kitty/*`, which was
removed from the lockfile (#8; `gates/dormant.json`). No bundle that registers those elements can be built until
#9–#14 land. Everything that does not need that bundle is gated now; the bundle and the end-to-end run are dormant
gates.

## Technical Context

**Language/Version**: Rust 1.98.1 (`rust-toolchain.toml`, edition 2021, plus the targets `x86_64-pc-windows-msvc` and
`aarch64-apple-darwin`); TypeScript (workspace `tsconfig.base.json`), Node 22.22.2, pnpm 11.18.0.

**Primary Dependencies** (exact pins; the newest stable release at least 14 days old on 2026-12-22, research R4):
`tauri =2.13.0` (dev-dependency with feature `test` for `mock_builder`), `tauri-build =2.8.0`,
`tauri-plugin-dialog =2.9.0`, `tauri-plugin-clipboard-manager =2.5.0`, `tauri-plugin-opener =2.7.3` (all native-only:
no webview permission, R7); `url` (the version Tauri resolves, if eligible); `windows-sys =0.101.0` (Windows-only
dependency of `studio-core`, features in contracts/rust-api.md including `Win32_Security`); npm
`@tauri-apps/api 2.13.0`, `@tauri-apps/cli 2.13.0`; CI tool `tauri-driver 2.2.0` and the distribution's
`webkit2gtk-driver` (dormant e2e gate only). Transitive Cargo packages pass the 14-day rule by a phase-3 check (R4).
Existing: `studio-core`, `studio-stub`, `@moes-media/mission-shell`, `@moes-media/mission-ui`, Vite, vitest, Svelte
plugin.

**Storage**: one JSON file of recent projects (with each project's last-seen `Project`) in the app's data directory,
written atomically by the native side (R13). No browser storage.

**Testing**: `cargo test -p studio-desktop` (integration tests in `src-tauri/tests/` over `build_app` with
`tauri::test::mock_builder()` and recording Channels; the IPC fixture tests; CSP, navigation and capability tests;
stream lifecycle over a scripted `ChangeSource`; sessions over the real stub) and `exit_paths` launching the built app
under `xvfb-run` (R19); `cargo test -p studio-core` (PATHEXT resolver, reap decision table, `is_live`), Linux-runnable;
the vitest Node project in `apps/desktop` (real adapter over a scripted IPC transport, decoder, copy selection, host
session over a recording fake shell, history, refocus) reading the same `apps/desktop/ipc-fixtures/`; `tsc --noEmit`
over `src`, `test` and `e2e` (`typecheck` in phases 3 and 4, `typecheck:full`, which adds `src/main.ts`, from phase 5;
both through `apps/desktop/scripts/typecheck.mjs` with `tsconfig.json` and `tsconfig.full.json`; op 034's desktop
suite does not run that script: it checks the script text against its fixed pairs and runs the same `tsc` argv and
suppression itself, contracts/ci.md);
the Node tests `apps/desktop/e2e/run.test.mjs` and `apps/desktop/scripts/check-release-binary.test.mjs`, run by the
active `desktop` gate (contracts/ci.md); the end-to-end run of the built app under `xvfb-run` over W3C WebDriver
through `tauri-driver` (R8, dormant until #9–#14).

**Target Platform**: desktop app for Linux (x86_64, AppImage), macOS (Apple silicon only), Windows (x86_64).
Runtime tests on Linux CI only; macOS and Windows by cross-target compilation (`studio-core` in `Gate: rust`,
`studio-desktop` in `Gate: desktop`), Linux unit tests and installer builds ("not run in CI" otherwise, operator answer
Q4).

**Project Type**: desktop app (Tauri 2 native crate + Vite web entry) over a shared Rust core and shared web packages.

**Performance Goals**: no new runtime goal beyond the port's. CI: `desktop` gate and proof-leg budgets set from
measured numbers in phase 3 and recorded in `docs/ci.md` (F2 option A); estimate in contracts/ci.md (leg 30–45 min,
on `all`'s critical path); `Gate: rust` stays inside 5 minutes; the installer workflow's cost is estimated in contracts/ci.md and stated in
`docs/ci.md` by the `desktop-bundle` re-activation pull request that lands the workflow (O1, R16).

**Constraints**: the webview makes no network request and never navigates (FR-007, FR-008, FR-013); `Gate: rust`
stays pnpm-free and inside its 5-minute budget (FR-020); `packages/mission-ui` and `packages/mission-shell` unchanged
(FR-023); no secrets; no absolute user paths in fixtures, tests or evidence (constitution VII).

**Scale/Scope**: one window, one open project at a time; 13 IPC commands; 7 phases.

## Decisions at the plan gate

Operator decisions of 2026-12-22, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck. The operator allowed the
spec amendments D1, D2, D4, D5 and D6 require without re-recording the spec gate (spec.md "Plan-gate amendments").
The same list also records amendment A1, the F1/O1 deferral (operator decision of 2026-12-22, recorded after the
first tasks analysis, its findings I1 and I2): F1's criteria (research R22) and O1's FR-021, US7 scenario 4 and
SC-005.

- **F1 — `mission-ui` cannot be bundled while it imports `@spec-kitty/*`: option A as the operator worded it.** Gate
  now everything that does not need the bundle: the `desktop` gate builds a minimal web entry (R2) and runs every
  native, contract, adapter and host test, the exit-path tests and the cross-target checks. The end-to-end run
  (`desktop-e2e`, phase 6) and the installer bundle step (`desktop-bundle`, phase 7) are written now and registered
  in `gates/dormant.json` with their plants (contracts/ci.md), re-activated when #9–#14 land. Until then the criteria
  listed in research R22 (SC-001; SC-002's request-record and listener half; SC-003's running-app half; SC-008's
  data half; US1 scenarios 1, 2, 6; US5-2's built-bundle check) are recorded as not run in the review evidence and
  the README. SC-005 (the three unsigned installers) is deferred by O1, not F1, and is recorded beside them.
- **F2 — the `desktop` gate's cost: option A.** A required `desktop` gate on every pull request with a desktop-only
  pinned rust-cache shared by the gate and its proof leg; the budgets of the gate and its proof leg are set from
  measured numbers in the phase that adds it (phase 3) and recorded in `docs/ci.md`, including the restated
  "Normal PR completion" (R3, contracts/ci.md).
- **D1 (PLAN-CORRECTNESS-1-002): option a.** A native menu item Open Folder… calls the native folder picker and opens
  the project natively; the webview learns it through `studio_app_events`; there is no webview folder-picker command
  (R13, R18, contracts/ipc.md).
- **D2 (PLAN-FRONTEND-1-001): option a.** Each recent entry stores the last `Project` read while that project was open
  and returns it as `project` (`state: 'unavailable'` for a missing folder); the row shows last-seen data (R13). Spec
  FR-013 and US3-5 are amended to match (an allowed amendment): an entry whose project was never read successfully,
  for example one first opened while the service was missing, is listed without that data and cannot be opened from
  the list; this limit is recorded in quickstart §7, R22 and the phase-7 README limits.
- **D3 (PLAN-CONTRACT-1-009): option b.** `tooling/speckit/governance/classes.json` is unchanged here; the gap (the
  IPC fixtures and the web client match no review area) is recorded in R21 and contracts/ipc.md and is closed by
  issue #125, a separate governance-security change, before the first post-016 change to those files.
- **D4 (PLAN-CI-PERF-1-003): option a.** `cargo check -p studio-desktop --release` for `x86_64-pc-windows-msvc` and
  `aarch64-apple-darwin` in the `desktop` gate; phase 3 probes that Tauri checks for both targets on Linux and stops
  for an operator decision if it does not. The installer workflow keeps its FR-021 triggers.
- **D5 (PLAN-A11Y-1-002): option b.** Native menu items Zoom In, Zoom Out and Actual Size with accelerators, handled in
  Rust through the webview's `set_zoom`; no webview permission (R18).
- **D6 (PLAN-A11Y-1-005): option a.** About shows the name, version, licence name and a line pointing to the Notices
  item; `NOTICE` is read through that item in the system viewer (R12).
- **O1 (when `desktop-installers.yml` lands): option a.** `.github/workflows/desktop-installers.yml`, its vitest check
  `apps/desktop/test/installer-workflow.test.ts` and the installer cost text in `docs/ci.md` land in the pull request
  that re-activates the `desktop-bundle` dormant gate, not in this mission. Until then phase 7 lands only the dormant
  gate, its plants, `apps/desktop/scripts/check-release-binary.mjs` and the workflow's contract (contracts/ci.md), and
  SC-005 is recorded as not run (R16, R22).

## Decisions at the drift-main gate

Operator decisions of the drift-main gate, recorded at 2af74bf (relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck), after this branch took in `main` 36397b6:

- **G1: option a.** The follow-up op to 014 that adds the `apps/*` suites is op 034 (#225), not yet on `main`.
  Phases 1 and 2 run now; T031 keeps phase 3 from starting until op 034 is on `main` and in this branch (R1).
- **G2: option a.** The new crate is `studio-workspace-check`, the `studio-` prefix that constitution VI requires of
  every crate (R14; Constitution Check row VI).
- **G3: option a.** It concerns mission 017 only: 017 drops 016 as a prerequisite. It changes nothing in 016's
  artifacts, phases or tasks; it is listed here so that every drift-main decision in approvals.md has its entry.
- **G4: option a.** Out of scope: mission 030's `ShellHost` settings members and `studio_core::settings` are not
  implemented by this host; they land with #79 and #80 (spec Assumptions). Vocabulary difference, pending #217: this
  mission's degraded cause `supervisor-panicked` stays its own cause (FR-011, contracts/ipc.md), while 030 maps a
  supervisor panic to `crashing`.

## Decisions during the implementation

- **phase-1-scope: option a** (operator decision taken during phase 1, relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck). Phase 1's probe found the `studio-core` library failing `E0599` for both extra
  targets: `ChildGuard::pgid()` (`crates/studio-core/src/supervisor/process.rs`) is `#[cfg(target_os = "linux")]`,
  while `Supervisor::probe_owner` (mission 006) calls it on every target. Phase 1 fixes it: the `cfg` is removed, with
  no Linux behaviour change, as a second red/green pair before the test files are gated (R15, tasks T113, T009).
- **OQ-1: option a** (operator, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck). The complete typecheck
  wrapper lands in phase 3's scaffold (tasks T036); op 034's desktop suite checks the package script text against its
  fixed pairs and runs the paired `tsc` argv and the suppression itself, so wrapper and runner agree from the scaffold
  on (contracts/ci.md).
- **I19: option b** (operator, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck). One `chore(016)` commit adds
  `[features] e2e-faults = []` to the placeholder `studio-desktop` crate before `base.sh 3`, so phase 3's base declares
  the feature and the `e2e-faults` leg's final-tests-on-base run is usable (tasks phase 3 "Pre-base step").
- **Sonar: option a** (operator, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck). Phase 3 moves
  `studio-stub`'s `start_pid_and_child` to `tokio::fs` and `tokio::process` (SonarCloud rust:S7493, rust:S7487 on
  #127), with no behaviour change (tasks T116).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design (below the table).*

| Principle | Status | How |
|---|---|---|
| I. Screens perform no I/O | pass | All I/O is in `apps/desktop` (web adapter) and `apps/desktop/src-tauri`, `crates/studio-core`. `packages/*` unchanged (FR-023); the no-io gate is unaffected. |
| II. Host and app boundaries | pass | The webview reaches the service only through native commands and Channels; CSP `connect-src` allows only Tauri's IPC origins, with `form-action`, `base-uri` and `object-src` `'none'`, pinned by a test (R6); an `on_navigation` predicate keeps the window on the app's origins and new windows are denied (R6); capabilities grant only the 13 app commands to the main window and app origin, pinned exactly (R7); no credential reaches the webview. The folder listing's `valid` is an existence-only test of `.kittify/` and `kitty-specs/` that opens, reads or lists nothing under them (R13, contracts/ipc.md): spec 021 D3 (ii) rules that checking a `.specify/` or `.kittify/` marker exists is not reading state; it names `.kittify/`, and the `kitty-specs/` check is the same existence-only kind of check, parsing nothing, so the host reads no Spec Kitty project data itself. No responsibility moves across a boundary. |
| III. Contracts stay compatible | pass, with a recorded gap | The IPC payloads are a new cross-runtime contract (contracts/ipc.md) pinned in both directions by one hand-written fixture directory read by a Rust test and a TypeScript test (FR-006, R5), with change data tied to the service contract's examples. The port (`MissionStatusClient`) and `contracts/` are unchanged. Gap: later changes to `apps/desktop/ipc-fixtures/**` and `apps/desktop/src/client/**` are not routed to the contract area until #125 (D3, R21). |
| IV. Accessibility, keyboard, visual | pass (with recorded limits) | No new Studio UI element, story or baseline: About, the link confirmation and the folder-missing message are OS dialogs (spec gate, FR-013, FR-014). The native menu is defined per OS with submenus, mnemonics and accelerators, asserted by `tests/menu.rs` (R18); Zoom In, Zoom Out and Actual Size enlarge every screen (D5). One mounted shell with `setClient` keeps the shell's focus handling across switches (R11). `index.html` has `lang="en"` and a `<title>` (vitest). Recorded not run in CI: keyboard runs on the OS dialogs and keyboard operation of the native menu itself (FR-013, FR-014, FR-022, quickstart §7). |
| V. Ocelle design-system conventions | pass | No Studio CSS or element is added, and no stand-in for `@spec-kitty/*` (F1 option A, no exception). |
| VI. Naming | pass | Crates `studio-desktop` and `studio-workspace-check` (every crate carries the `studio-` prefix; G2), package `@ocelle/studio-desktop` (new code uses the new scope), commands prefixed `studio_`. |
| VII. Public-repository hygiene | pass | Fixture projects and stub scenarios use relative scratch roots; IPC fixtures use opaque relative locations; copy texts never echo variables other than the core's safe candidate path; evidence (cross-target probes, the `Cargo.lock` age list) is redacted with the existing tool; no signing secret added, and signing can run only on `main` in a protected environment (R16). |
| VIII. Test-first, evidence | pass | Every behaviour starts with a red test in `tests/` (Rust) or a vitest file, committed alone; the IPC fixtures are committed before either side's types. Behaviour that cannot run on Linux CI (Job Object, macOS exit hook, OS dialog and native-menu keyboard) is stated as not run, with its compile and unit evidence (FR-016, quickstart §7). The dormant gates never count as coverage, and the criteria of R22 are recorded as not run until #9–#14. |
| IX. Independent review | pass | Class `cross-runtime-contract`: review lenses contract, frontend, rust-host, security, ci-perf, a11y, docs-hygiene. Rust and TypeScript work sit in separate phases where practical so #52 path routing can pick an implementer; phase 3 holds both sides of the IPC contract because a contract change and its both-side tests belong in one phase. No profile is named. |
| X. Signed-off, conventional commits | pass | Unchanged. |
| Quality gates | pass | New required `desktop` gate with its plant directory, proof-leg entry (shared environment action) and `all` dependency; `Gate: rust` command changes with new plants and re-measured timing; two dormant gates (`desktop-e2e`, `desktop-bundle`) with plant directories in `gates/dormant.json`; the installer workflow is not a gate (contracts/ci.md). |

**Post-design re-check**: unchanged after squad round 1. The design adds no I/O to `packages/*`, no network origin, no
webview permission, no new shell or screen surface, and needs no principle-V exception. The one recorded gap
(principle III review routing) is the operator's decision D3 with follow-up #125.

## Project Structure

### Documentation (this feature)

```text
specs/016-desktop-host/
├── spec.md
├── plan.md              # this file
├── research.md          # Phase 0: decisions R1–R22
├── data-model.md        # Phase 1: entities, state machines
├── quickstart.md        # Phase 1: validation runs
├── contracts/
│   ├── ipc.md           # commands, Channel messages, fixtures (cross-runtime contract)
│   ├── rust-api.md      # studio-core delta (Windows Job Object, PATHEXT, ChangeStream::is_live)
│   └── ci.md            # gate commands, plants, dormant gates, installer workflow
└── tasks.md             # /speckit-tasks (not created here)
```

### Source Code (repository root)

```text
Cargo.toml                                   # default-members (no desktop); workspace deps tauri*, url, windows-sys
rust-toolchain.toml                          # targets x86_64-pc-windows-msvc, aarch64-apple-darwin
crates/
├── studio-core/
│   ├── Cargo.toml                           # [target.'cfg(windows)'] windows-sys
│   ├── src/discovery.rs                     # pathext_resolve (cfg-independent), Windows search
│   ├── src/supervisor/process.rs            # ChildGuard::pgid() on every target (phase 1); Job Object owned by
│                                            # the child guard, suspended start, reap_actions
│   ├── src/sse.rs                           # ChangeStream::is_live
│   └── tests/                               # common/ Unix helpers gated; Linux-only files gated; pathext.rs,
│                                            # reap_actions.rs new; workspace.rs removed
├── studio-stub/                             # per-project scenarios (malformed frame/data/body, unknown event,
│                                            # sequencing, pid-and-child)
└── studio-workspace-check/                  # NEW, publish = false: tests/members.rs (#27), tests/release_outputs.rs,
                                             # tests/cross_target.rs (studio-core library, both extra targets)
apps/desktop/
├── package.json                             # @ocelle/studio-desktop: build, build:minimal, typecheck(:full), test, e2e
├── index.html                               # lang="en", <title>; module script src/entry.ts
├── vite.config.ts, tsconfig.json, tsconfig.full.json   # tsconfig.full.json = tsconfig.json + src/main.ts
├── scripts/typecheck.mjs                    # tsc wrapper: filters only unresolved @spec-kitty/* in packages/mission-ui
├── src/
│   ├── minimal.ts                           # entry in mode minimal: mounts nothing (active gate)
│   ├── main.ts                              # entry in default mode: registers mission-ui, mounts the shell
│   ├── client/wire.ts, decode.ts            # wire types, encoder, decoder (failure = malformed)
│   ├── client/transport.ts                  # IpcTransport seam; production wrapper over @tauri-apps/api
│   ├── client/tauri-client.ts               # MissionStatusClient over IPC
│   ├── host/desktop-host.ts                 # ShellHost members over commands
│   ├── host/session.ts                      # one mounted shell, setClient, close on /projects (mount injected)
│   ├── host/history.ts                      # hash routes, push/replace, popstate (FR-010)
│   ├── host/refocus.ts                      # onWindowRefocus over visibilitychange/focus
│   └── copy/degraded-copy.ts                # one function (cause, os, arch, detail) → ShellCopyOverrides
├── test/                                    # vitest Node project (reads apps/desktop/ipc-fixtures)
├── e2e/                                     # WebDriver run of the built app; expected.json
├── scripts/check-release-binary.mjs         # fails on STUDIO_DESKTOP_E2E_ in a release binary
├── ipc-fixtures/                            # shared hand-written JSON fixtures (Rust and TS read them, no copy)
└── src-tauri/
    ├── Cargo.toml                           # studio-desktop; feature e2e-faults (off by default)
    ├── build.rs                             # tauri_build with the 13-command app manifest
    ├── tauri.conf.json                      # CSP, bundle targets and icons, resources (LICENSE, NOTICE, notices)
    ├── icons/                               # icon.png, .ico, .icns (committed placeholders), README.md
    ├── capabilities/main.json               # exact permission set
    ├── src/main.rs, lib.rs                  # build_app<R: Runtime>, release guard
    ├── src/wire.rs                          # wire types
    ├── src/session.rs                       # SessionManager, ProjectSession
    ├── src/commands.rs                      # studio_* commands, panic containment
    ├── src/stream.rs                        # ChangeSource seam, subscription task, supervisor (FR-024)
    ├── src/menu.rs                          # menu table, handle_menu, zoom
    ├── src/native.rs, link.rs               # NativeUi seam (async); WHATWG link parsing
    ├── src/navigation.rs                    # on_navigation predicate
    ├── src/recent.rs, folders.rs            # recent-projects store, folder listing
    ├── src/exit.rs                          # ExitCoordinator, signals
    ├── src/faults.rs                        # e2e-faults hooks only
    └── tests/*.rs                           # ipc_fixtures, csp, navigation, capabilities, no_event_emit,
                                             # stream_lifecycle, session, seams, folders, menu, exit, exit_paths,
                                             # release_features
.github/actions/desktop-env/action.yml       # NEW composite: toolchain, rust-cache, apt, fetch, pnpm install
.github/workflows/ci.yml                     # Gate: rust command; desktop gate + proof leg + all
.github/workflows/desktop-installers.yml     # NOT in this mission: lands with the desktop-bundle re-activation (O1)
gates/plants/rust/, gates/plants/desktop/    # active plants (contracts/ci.md)
gates/plants/desktop-e2e/, gates/plants/desktop-bundle/, gates/dormant.json   # dormant gates
docs/ci.md, README.md                        # budgets, cache, dormant gates; unit-tests note; limits
```

**Structure Decision**: the native crate stays at `apps/desktop/src-tauri` (existing workspace member); the web entry
and its tests live beside it in `apps/desktop`, which becomes a pnpm workspace package. The workspace-membership
check becomes its own crate under `crates/` so it keeps running in `Gate: rust` with Cargo, not in a pnpm gate.

## Phases

Each phase is one unit for `/speckit-tasks`, in implementation order. Rust red tests go in `tests/` of their crate;
TypeScript red tests in `apps/desktop/test/`. No phase relies on inline `#[cfg(test)]` modules alone.

1. **Workspace and `Gate: rust` (#27, FR-017–FR-019; Rust + CI). Needs 005, 006 and 014 on `main` and in this
   branch (R1).** First the recorded `--keep-going` probe for both targets, which records the failing cross-target
   checks (R15). Red commit: the `studio-workspace-check` tests (`tests/members.rs`, `tests/release_outputs.rs`)
   after a scaffold commit that adds the empty `crates/studio-workspace-check` crate (neither `ci.yml` nor a
   cross-target check is a test the story runner can record). The probe found the `studio-core` library itself
   failing both targets (`E0599`: `ChildGuard::pgid()` is Linux-only, `Supervisor::probe_owner` from 006 calls it on
   every target); under the operator's decision phase-1-scope = (a) the phase fixes it with a second red/green pair
   before the test files are gated: red `crates/studio-workspace-check/tests/cross_target.rs` (the library's
   cross-target check as a test), green the `cfg` removed in `crates/studio-core/src/supervisor/process.rs`, no
   Linux behaviour change (R15, T113). The phase delivers: Unix-only helpers in
   `crates/studio-core/tests/common/` (`claims.rs` gated identically in its byte-for-byte copy
   `crates/studio-core/examples/support/claims.rs`, which `tests/packaging.rs` compares, or gated at both
   `mod claims;` sites instead) and the Linux-only test files and examples gated (R15);
   `crates/studio-workspace-check` (`tests/members.rs` moved from `studio-core/tests/workspace.rs`;
   `tests/release_outputs.rs`); `default-members = ["crates/studio-core", "apps/dashboard/server"]`;
   `rust-toolchain.toml` targets; the three
   existing rust plants' `ciCommand` updated and four new plants; README `Gate: unit-tests` note; `docs/ci.md` rust
   timing, leg timeout and the "Rust caching" re-evaluation from measured numbers.
2. **`studio-core` on Windows, `is_live`, stub scenarios (FR-016, FR-024; Rust core and stub). Needs 1.** Red tests
   `crates/studio-core/tests/pathext.rs`, `tests/reap_actions.rs`, an `is_live` case in `tests/stream.rs`, and stub
   tests; then `pathext_resolve` and the Windows search, the Job Object owned by the child guard with the suspended
   start, `finish()` and the probe (contracts/rust-api.md), `ChangeStream::is_live`, the stub's per-project scenarios
   (malformed frame, data and read body, unknown event, per-request sequencing, pid-and-child). Compile proof in the
   rust gate's cross-target checks; `crates/studio-core/README.md` host guidance.
3. **Desktop crate, `desktop` gate and the IPC contract (FR-002–FR-007 wire, FR-020; Rust + TypeScript + CI). Needs
   1, and op 034 (#225, the follow-up op to 014: the `apps/desktop` vitest suite and the desktop cargo leg) on `main`
   and in this branch (R1, G1).** Before the phase base, one `chore` commit declares the empty `e2e-faults` feature
   on the placeholder crate (operator decision I19 b), so the `e2e-faults` leg's run on base is usable. First the
   hand-written `apps/desktop/ipc-fixtures/` (contracts/ipc.md), committed
   alone before either side's types; then a scaffold commit (the skeleton, the complete typecheck wrapper
   `scripts/typecheck.mjs`, decision OQ-1 a, whose script text and `tsc` argv match the fixed pairs op 034's desktop
   suite checks and runs itself from the scaffold on, and both sides' wire types without their wire attributes, with
   the request mapping signatures the red test calls); red commit: both sides' fixture tests (`src-tauri/tests/ipc_fixtures.rs`,
   `test/ipc-fixtures.test.ts`, the contract event-example test and the `index.html` test). The phase delivers: the
   `studio-desktop` skeleton (`build_app`, the 13-command manifest, the empty `e2e-faults` feature kept from the
   pre-base commit, the app icons under `src-tauri/icons/`; the release guard is phase 4's, T072), `src-tauri/src/wire.rs` and `tests/ipc_fixtures.rs`;
   `apps/desktop` package (`build`, `build:minimal`,
   `typecheck`, `typecheck:full`, `test`; the typecheck scripts and configs as contracts/ci.md names them for op 034), `index.html` (`lang`, `<title>`), `src/minimal.ts`, `src/client/wire.ts` and `decode.ts`,
   `test/ipc-fixtures.test.ts`, the contract event-example test and the `index.html` test; Tauri dependencies with
   the transitive age list (R4); the cross-target feasibility probe for `studio-desktop`, after the scaffold so it
   covers `build.rs`, `tauri.conf.json`, the icons and the context (D4; stop and ask if it fails);
   `.github/actions/desktop-env`; the `desktop` job with the phase-3 `ciCommand` of contracts/ci.md, its
   proof-leg entry and `all` dependency (job and plants in one commit, so the hygiene gate's gate-proof test stays
   green); plants for the wire field, clippy, the Windows-only warning and the decoder types; measured gate, leg and
   cache numbers in `docs/ci.md` (F2), and the rust job and its leg re-measured after the lockfile grew (SC-006);
   `apps/desktop/dist/` ignored for local lint runs; the `studio-stub` pid child started over `tokio::fs` and
   `tokio::process` (operator decision Sonar a, SonarCloud rust:S7493 and rust:S7487; no behaviour change, its scenario
   tests unchanged). Rust and TypeScript share this phase because both sides of a
   contract and their fixtures belong together.
4. **Native host (FR-001 native side, FR-002–FR-007, FR-009, FR-011–FR-016, FR-024; Rust `src-tauri`). Needs 2, 3.**
   Red tests in `src-tauri/tests/` first (stream_lifecycle, session, seams, folders, menu, exit, exit_paths, csp,
   navigation, capabilities, no_event_emit, release_features); `session.rs` includes open over the stub then
   `studio_close_project` leaving zero stub and child processes (US3-2, FR-009) and the recent-entry arms (stored
   `Project`, never read) of R13. Then sessions with the async mutex, commands with
   panic containment, the stream task with its seam and supervisor, state sequence and first message, menu with zoom
   and Open Folder…, `NativeUi` (async) with link parsing and clipboard, recent projects with last-seen `Project`,
   folders, exit coordinator and signals, CSP and navigation, capabilities, `e2e-faults` hooks; plants for CSP,
   capability, emit, navigation, the release guard and `e2e-faults` clippy, landed with the `exit_paths` line of the
   `desktop` gate's `ciCommand` (phase 3 cannot name that test target before it exists; contracts/ci.md).
5. **Web adapter and host wiring (FR-002–FR-005, FR-009–FR-011, FR-013, FR-024; TypeScript). Needs 3, 4.** Red vitest
   files first. Then `client/transport.ts`, `tauri-client.ts` (first state, epochs and resets, pending unsubscribe,
   stale handling), `copy/degraded-copy.ts`, `host/session.ts` (mount injected, `setClient` only, close on
   `/projects`, `AppMessage`), `host/history.ts`, `host/refocus.ts`, `host/desktop-host.ts`, `src/main.ts` (the only
   run-time import of the shell entry; built only by dormant gates, typechecked by the active `desktop` gate, which
   switches to `typecheck:full` in this phase, R2); the port-conformance and entry `typecheck:full` plants.
6. **Real-webview end-to-end, dormant (FR-008, SC-001–SC-003, SC-008; TypeScript e2e + CI). Needs 5.**
   `apps/desktop/e2e/` (WebDriver client, expected-test list, buffered resource observation, loopback listener,
   degraded causes, project switches with keyboard focus, zoom), the `e2e` script with its missing-tool failures,
   `gates/plants/desktop-e2e/`, the `desktop-e2e` entry in `gates/dormant.json`, `docs/ci.md` dormant list, the
   not-run record (R22); the launcher's own test `e2e/run.test.mjs` joins the active `desktop` gate's `ciCommand`.
7. **Installer prerequisites and docs (FR-021 partly, FR-022; CI + docs). Needs 3, 4.**
   `apps/desktop/scripts/check-release-binary.mjs` with its test, which joins the active `desktop` gate's `ciCommand`,
   `gates/plants/desktop-bundle/` and its `gates/dormant.json` entry, `docs/ci.md` dormant list; README limits (not run
   in CI: macOS/Windows native runtime, OS-dialog and native-menu keyboard runs, unsigned binaries, Apple silicon only,
   the R22 criteria including SC-005 until #9–#14, and the lasting never-read recent-entry limit of D2), how to run
   against `studio-stub`, the unit-tests note. Per O1 (option a) this phase does not add
   `.github/workflows/desktop-installers.yml`, `apps/desktop/test/installer-workflow.test.ts` or the installer cost and
   run-budget text in `docs/ci.md`; those land, as contracts/ci.md specifies them, in the pull request that re-activates
   `desktop-bundle`.

Order: 1 → 2 → 3 → 4 → 5 → 6 → 7. Phases 1 and 2 touch only Rust; 3 is the contract (both sides) and the gate; 4 is
Rust; 5 and 6 are TypeScript; 7 is CI and docs (the installer workflow itself follows in the `desktop-bundle`
re-activation pull request, O1).

## Complexity Tracking

| Deviation | Why needed | Simpler alternative rejected because |
|---|---|---|
| A new gate (`desktop`) instead of extending `Gate: rust` | Tauri needs webkit2gtk and a built frontend; `Gate: rust` must stay pnpm-free and under 5 min (FR-020) | A `build.rs` placeholder `dist` in `Gate: rust` still compiles Tauri and webkit2gtk (cold ~4–6 min) and needs apt packages, breaking the budget (R3) |
| A target cache for the `desktop` job and its leg only | Cold Tauri builds dominate the job and every plant re-runs it | `docs/ci.md` sets "revisit if the rust job passes 2 minutes"; this job does; size and quota share recorded |
| A shared composite action `desktop-env` | The gate, its proof leg and (from the `desktop-bundle` re-activation, O1) the installer's Linux job need the same toolchain, apt list and install | Copies in three places drift; the proof leg would fail its clean run without the packages |
| A new crate `crates/studio-workspace-check` | The membership check must leave `studio-core` (#27) and keep running with Cargo | A Node script would need Cargo in a pnpm gate or a second toolchain install |
| Two Vite modes (`minimal`, default) | The active gate needs a `frontendDist` without `mission-ui` until #9–#14 (F1) | One entry would make the active gate depend on the dormant bundle |
| Two dormant gates (`desktop-e2e`, `desktop-bundle`) | The operator's F1 decision: written now, active when `mission-ui` builds | A non-gate job would not be proven by a plant; an active one would fail until #9–#14 |
| `e2e-faults` hooks (fault, open, action) | SC-003 and SC-004 need the panicked state, an open project and menu Quit/window close in a launched binary | Driving GTK menus or window close from outside needs tools CI lacks; the hooks are compiled out of release builds by a guard |
