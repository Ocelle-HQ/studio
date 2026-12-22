# Implementation Plan: Desktop host, a Tauri 2 app over studio-core

**Branch**: `claude/w2-design-hosts-016` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/016-desktop-host/spec.md` (spec gate approved by the operator on
2026-12-22, design calls 1–4 confirmed, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck). Spec check 2's
notes SPEC-2-01 to SPEC-2-06 are carried into this plan as design decisions (research R9, R10, R11, R12, R14, R15).

## Summary

`apps/desktop` becomes a Tauri 2 app: a native crate `studio-desktop` that owns one `studio-core` instance per open
project and serves the webview through Tauri commands (reads) and one Tauri Channel per subscription (raw changes plus
connection-state messages), and a web entry that registers the `mission-ui` elements, mounts the shell in desktop mode
and implements `MissionStatusClient` over that IPC. OS-facing behaviour (About, licence files, link confirmation,
folder picker, folder-missing message, opener) is native and reached through seams the Linux tests replace.
`studio-core` gains the Windows Job Object and `PATHEXT` handling. The workspace gets `default-members`, a
workspace-check crate (#27) and cross-target checks in `Gate: rust`; the desktop crate gets its own `desktop` gate (the
only gate that compiles, lints and tests it, with a real-webview end-to-end run on Linux); a separate installer
workflow builds unsigned installers for Linux (AppImage), macOS (`aarch64-apple-darwin`) and Windows.

Design decisions are in [research.md](./research.md), the IPC contract in [contracts/ipc.md](./contracts/ipc.md), the
`studio-core` delta in [contracts/rust-api.md](./contracts/rust-api.md), the gate and workflow shape in
[contracts/ci.md](./contracts/ci.md), the types in [data-model.md](./data-model.md), the validation runs in
[quickstart.md](./quickstart.md).

**Blocking dependency found while planning (fork F1, research R2):** the web entry must register the `mission-ui`
elements (FR-001), but 19 `mission-ui` element files still import `@spec-kitty/*`, which was removed from the
lockfile (#8; `gates/dormant.json`). No bundle that registers those elements can be built until the Ocelle migration
(#9–#14) lands. Phases 1–4 do not need that bundle; phases 5 and 6 do. The operator decides at the plan gate.

## Technical Context

**Language/Version**: Rust 1.98.1 (`rust-toolchain.toml`, edition 2021); TypeScript (workspace `tsconfig.base.json`),
Node 22.22.2, pnpm 11.18.0.

**Primary Dependencies** (exact pins; the newest stable release at least 14 days old on 2026-12-22, research R4):
`tauri =2.13.0`, `tauri-build =2.8.0`, `tauri-plugin-dialog =2.9.0`, `tauri-plugin-clipboard-manager =2.5.0`,
`tauri-plugin-opener =2.7.3` (all native-only: no webview permission, R7); `windows-sys =0.101.0` (Windows-only
dependency of `studio-core`); npm `@tauri-apps/api 2.13.0`, `@tauri-apps/cli 2.13.0`; CI tool `tauri-driver 2.2.0`
(installed with `cargo install --locked --version`) and the distribution's `webkit2gtk-driver`. Existing:
`studio-core`, `studio-stub`, `@moes-media/mission-shell`, `@moes-media/mission-ui`, Vite, vitest, Svelte plugin.

**Storage**: one JSON file of recent projects in the app's data directory, written atomically by the native side
(R13). No browser storage.

**Testing**: `cargo test -p studio-desktop` (unit and `tests/` integration over seams, the IPC fixture tests, the
CSP/capability tests); `cargo test -p studio-core` (PATHEXT candidates, Linux-runnable); vitest Node project in
`apps/desktop` (adapter, decoder, copy selection, history) reading the same `apps/desktop/ipc-fixtures/`; an
end-to-end run of the built app under `xvfb-run` driven over W3C WebDriver through `tauri-driver` (R8).

**Target Platform**: desktop app for Linux (x86_64, AppImage), macOS (Apple silicon only), Windows (x86_64).
Runtime tests on Linux CI only; macOS and Windows by cross-target compilation, Linux unit tests and installer builds
("not run in CI" otherwise, operator answer Q4).

**Project Type**: desktop app (Tauri 2 native crate + Vite web entry) over a shared Rust core and shared web packages.

**Performance Goals**: no new runtime goal beyond the port's; the `desktop` gate targets ≤ 12 min cold and the
installer workflow's cost is stated (R16, contracts/ci.md).

**Constraints**: the webview makes no network request (FR-007, FR-008); `Gate: rust` stays pnpm-free and inside its
5-minute budget (FR-020); `packages/mission-ui` and `packages/mission-shell` unchanged (FR-023); no secrets; no
absolute user paths in fixtures, tests or evidence (constitution VII).

**Scale/Scope**: one window, one open project at a time; ~10 IPC commands; 6 phases.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design (below the table).*

| Principle | Status | How |
|---|---|---|
| I. Screens perform no I/O | pass | All I/O is in `apps/desktop` (web entry adapter) and `apps/desktop/src-tauri`, `crates/studio-core`. `packages/*` unchanged (FR-023); the no-io gate is unaffected. |
| II. Host and app boundaries | pass | The webview reaches the service only through native commands and Channels; CSP `connect-src` allows only Tauri's IPC origins and a test pins it (R6); capabilities grant only the app's commands to the main window and app origin, pinned exactly (R7); no credential reaches the webview. No responsibility moves across a boundary (not architectural). |
| III. Contracts stay compatible | pass | The IPC payloads are a new cross-runtime contract (contracts/ipc.md) pinned by one fixture directory read by a Rust test and a TypeScript test (FR-006, R5). The port (`MissionStatusClient`) and `contracts/` are unchanged. |
| IV. Accessibility, keyboard, visual | pass (with recorded limits) | No new Studio UI element, story or baseline: About, the link confirmation and the folder-missing message are OS dialogs (operator spec gate, call 1). Native menu items are labelled and keyboard-reachable, asserted by the menu-definition test; the keyboard runs on OS dialogs are recorded "not run in CI" (FR-013, FR-014). |
| V. Ocelle design-system conventions | pass, see F1 | No Studio CSS or element is added. Fork F1's option B would need an operator exception (a temporary stand-in for `@spec-kitty/*`); option A needs none. |
| VI. Naming | pass | Crate `studio-desktop`, package `@ocelle/studio-desktop` (new code uses the new scope), commands prefixed `studio_`. |
| VII. Public-repository hygiene | pass | Fixture projects and stub scenarios use relative scratch roots; copy texts never echo variables other than the core's safe candidate path; evidence is redacted with the existing tool; no signing secret added. |
| VIII. Test-first, evidence | pass | Every behaviour starts with a red test in `tests/` (Rust) or a vitest file, committed alone. Behaviour that cannot run on Linux CI (Job Object, macOS exit hook, OS dialog keyboard) is stated as not run, with its compile and unit evidence (FR-016, quickstart §6). |
| IX. Independent review | pass | Class `cross-runtime-contract`: review lenses contract, frontend, rust-host, security, ci-perf, a11y, docs-hygiene. Rust and TypeScript work sit in separate phases so #52 path routing can pick an implementer; no profile is named. |
| X. Signed-off, conventional commits | pass | Unchanged. |
| Quality gates | pass | New `desktop` gate with its plant directory, proof-leg entry and `all` dependency (contracts/ci.md); `Gate: rust` command changes with new plants; the installer workflow is not a gate. |

**Post-design re-check**: unchanged. The design adds no I/O to `packages/*`, no network origin, no new shell or screen
surface. The one open conflict risk is F1 option B (principle V exception), which is the operator's decision.

## Project Structure

### Documentation (this feature)

```text
specs/016-desktop-host/
├── spec.md
├── plan.md              # this file
├── research.md          # Phase 0: decisions R1–R17
├── data-model.md        # Phase 1: entities, state machines
├── quickstart.md        # Phase 1: validation runs
├── contracts/
│   ├── ipc.md           # commands, Channel messages, fixtures (cross-runtime contract)
│   ├── rust-api.md      # studio-core delta (Windows Job Object, PATHEXT)
│   └── ci.md            # gate commands, plants, installer workflow
└── tasks.md             # /speckit-tasks (not created here)
```

### Source Code (repository root)

```text
Cargo.toml                                   # default-members; workspace deps tauri*, windows-sys
crates/
├── studio-core/
│   ├── Cargo.toml                           # [target.'cfg(windows)'] windows-sys
│   ├── src/discovery.rs                     # PATHEXT candidates (cfg-independent pure fn), Windows search
│   ├── src/supervisor/process.rs            # Windows Job Object: assign on spawn, terminate on stop
│   └── tests/*.rs                           # Linux-only suites get #![cfg(target_os = "linux")]; workspace.rs removed
├── studio-stub/                             # test-only scenarios (malformed frame/data, unknown event, bad JSON) if missing
└── workspace-check/                         # NEW, publish = false: tests/members.rs (moved from studio-core, #27)
apps/desktop/
├── package.json                             # @ocelle/studio-desktop: build (vite), test (vitest), e2e
├── index.html, vite.config.ts, tsconfig.json
├── src/
│   ├── main.ts                              # register mission-ui elements, mount shell (mode 'desktop')
│   ├── client/tauri-client.ts               # MissionStatusClient over IPC
│   ├── client/decode.ts                     # wire → port types; failure = malformed
│   ├── host/desktop-host.ts                 # ShellHost members over commands
│   ├── host/history.ts                      # push/replace rules (FR-010)
│   ├── host/session.ts                      # one client per project, remount/setClient
│   └── copy/degraded-copy.ts                # one function (cause, os, arch, detail) → BannerText
├── test/                                    # vitest Node project (reads ../ipc-fixtures)
├── e2e/                                     # WebDriver run of the built app against studio-stub
├── ipc-fixtures/                            # shared JSON fixtures (Rust and TS read them, no copy)
└── src-tauri/
    ├── Cargo.toml                           # studio-desktop; feature e2e-faults (off by default)
    ├── build.rs                             # tauri_build with the app command manifest
    ├── tauri.conf.json                      # CSP, bundle targets, resources (LICENSE, NOTICE, notices)
    ├── capabilities/main.json               # exact permission set
    ├── src/main.rs, lib.rs                  # builder, menu, run-event exit hook, signals
    ├── src/session.rs                       # ProjectSession: Core, streams, state sequence
    ├── src/commands.rs                      # studio_* commands
    ├── src/stream.rs                        # subscription task: lifecycle, backoff, resync (FR-024)
    ├── src/native.rs                        # NativeUi seam: dialogs, opener, folder picker
    ├── src/recent.rs                        # recent-projects store
    ├── src/exit.rs                          # ExitCoordinator (await stop of every core)
    └── tests/*.rs                           # fixtures, CSP, capabilities, no-event-emit, lifecycle, exit, menu
.github/workflows/ci.yml                     # Gate: rust command; new desktop gate + proof leg + all
.github/workflows/desktop-installers.yml     # NEW: three-OS unsigned installers (not a gate)
gates/plants/rust/, gates/plants/desktop/    # plants (contracts/ci.md)
docs/ci.md, README.md                        # budgets, cache policy, installer cost; unit-tests note; limits
```

**Structure Decision**: the native crate stays at `apps/desktop/src-tauri` (existing workspace member); the web entry
and its tests live beside it in `apps/desktop`, which becomes a pnpm workspace package. The workspace-membership
check becomes its own crate under `crates/` so it keeps running in `Gate: rust` with Cargo, not in a pnpm gate.

## Phases

Each phase is one unit for `/speckit-tasks`; Rust and TypeScript are kept apart so path routing (#52) can choose.

1. **Workspace and `Gate: rust` (#27, FR-017–FR-019; Rust + CI).** `crates/workspace-check` with the membership test
   moved from `studio-core`; `default-members`; Linux-only test files gated; cross-target `cargo check` added to the
   rust gate; rust-gate plants; README `Gate: unit-tests` note. Needs 005 and 006 on `main`.
2. **`studio-core` on Windows (FR-016; Rust core).** `PATHEXT` candidate resolution (pure, tested on Linux), Windows
   search; Job Object assign/terminate; compile proof in the cross-target check.
3. **Native host (FR-001–FR-007, FR-009, FR-011–FR-015, FR-024; Rust `src-tauri` + `desktop` gate).** Sessions,
   commands, stream lifecycle, state sequence, menu, seams, recent projects, exit coordinator, CSP and capability
   tests, IPC fixtures written from the Rust side, `e2e-faults` feature; the `desktop` gate with its plants, built
   against a minimal web entry (an `index.html` with no `mission-ui`) so it does not wait on F1.
4. **Web adapter and host wiring (FR-002–FR-005, FR-010, FR-011, FR-013, FR-024; TypeScript).** Tauri client,
   decoder, copy selection, history rules, session/remount, `ShellHost` members; vitest over the shared fixtures.
5. **Real-webview end-to-end (FR-008, SC-001–SC-004, SC-008; TypeScript e2e + CI).** Registers `mission-ui` in the
   web entry; the WebDriver run against `studio-stub`; webview request observation; exit-path and project-switch
   process checks. **Blocked by F1.**
6. **Installers and docs (FR-021, FR-022; CI + docs).** `desktop-installers.yml`, signing wired and skipped, cost in
   `docs/ci.md`, README limits. Builds a working app only after F1; with F1 unresolved it can produce installers of
   the minimal entry, which do not meet SC-005's intent.

Order: 1 → 2 → 3 → 4 → 5 → 6. Phases 1 and 2 touch only Rust; 3 is Rust plus its gate wiring; 4 and 5 are
TypeScript; 6 is CI and docs.

## Forks for the operator (plan gate)

- **F1 (blocking for phases 5–6): `mission-ui` cannot be bundled while it imports `@spec-kitty/*` (research R2).**
  - A. Implement phases 1–4 now; phases 5–6 start only when the Ocelle migration (#9–#14) lets `mission-ui` build.
    The mission's feature gate waits for them. *(Recommended: no exception, honest acceptance.)*
  - B. A temporary Vite alias in `apps/desktop` resolves `@spec-kitty/*` to empty modules so the bundle builds;
    elements register but render their `sk-*` children as unknown elements. Needs an operator exception (constitution
    V) with a sunset at #14; the end-to-end test asserts data reaching the elements' properties, not the rendering.
  - C. Split: land phases 1–4 as this mission; move phases 5–6 into a follow-up mission after #14.
- **F2: the `desktop` gate's cost (research R3, contracts/ci.md).** The gate (webkit2gtk, pnpm install, Tauri compile,
  end-to-end) is estimated at 8–12 min cold with a target cache, beyond the 8-minute "normal PR completion" budget.
  - A. Required gate on every pull request with a pinned `Swatinem/rust-cache` for this job only; the PR-completion
    budget in `docs/ci.md` is raised to 12 min with the measured numbers. *(Recommended: a host that is compiled only
    sometimes rots; ci.md's "no path filters" rule stays.)*
  - B. Required gate, but the end-to-end step moves to the installer workflow (path-filtered), keeping the gate near
    5 min; SC-001/SC-002 evidence then comes from the installer workflow's run.

## Complexity Tracking

| Deviation | Why needed | Simpler alternative rejected because |
|---|---|---|
| A new gate (`desktop`) instead of extending `Gate: rust` | Tauri needs webkit2gtk and a built frontend; `Gate: rust` must stay pnpm-free and under 5 min (FR-020) | A `build.rs` placeholder `dist` in `Gate: rust` still compiles Tauri and webkit2gtk (cold ~4–6 min) and needs apt packages, breaking the budget (R3) |
| A target cache for the `desktop` job only | Cold Tauri builds dominate the job and every plant re-runs it | `docs/ci.md` sets "revisit if the rust job passes 2 minutes"; this job does, the rust job keeps no cache |
| A new crate `crates/workspace-check` | The membership check must leave `studio-core` (#27) and keep running with Cargo | A Node script would need Cargo in a pnpm gate or a second toolchain install |
