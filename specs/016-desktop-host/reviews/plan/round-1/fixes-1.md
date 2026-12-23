# Squad round 1: fixes 1

Applies the confirmed fixes of `refute.md` and the operator's decisions (2026-12-22, relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck): forks D1 (a), D2 (a), D3 (b, follow-up issue #125), D4 (a), D5 (b), D6 (a); the
plan's F1 (option A as the operator worded it) and F2 (option A), both dropped from the open forks. Spec amendments for
D1, D4, D5, D6 are recorded in spec.md "Plan-gate amendments" (operator allowed them without re-recording the spec
gate). One new open question, O1 (when the installer workflow file lands under F1), is in plan.md.

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-A11Y-1-002 | decided: (b) | spec.md FR-014, US5-5, SC-009, Key Entities; research R18; data-model NativeMenu; plan.md Decisions |
| PLAN-A11Y-1-003 | fixed | research R18 (menu table per OS, mnemonics, accelerators, `tests/menu.rs`), R11 (degradedCopy names File › Retry); plan.md Constitution IV; quickstart §7; spec.md FR-022 |
| PLAN-A11Y-1-004 | fixed | research R11 (one mounted shell, `setClient` only); data-model Web host; quickstart §5, §6 (keyboard focus in e2e); plan phase 5, 6 |
| PLAN-A11Y-1-005 | decided: (a) | spec.md FR-014, US5 test and scenario 1, SC-009; research R12 (AboutText); data-model NativeUi |
| PLAN-A11Y-1-006 | fixed | plan.md structure (`index.html`), phase 3; quickstart §3; plan Constitution IV |
| PLAN-CI-PERF-1-003 | decided: (a) | spec.md FR-016; contracts/ci.md desktop gate (cross-target `--release` checks, probe); research R3, R16; plan.md Decisions, phase 3 |
| PLAN-CI-PERF-1-004 | fixed | contracts/ci.md dormant gate `desktop-e2e` (ciCommand, plant, missing-tool failures); research R8 |
| PLAN-CI-PERF-1-005 | fixed | contracts/ci.md desktop and `desktop-e2e` commands start by building `studio-stub`; quickstart §4, §6 |
| PLAN-CI-PERF-1-007 | fixed | contracts/ci.md `desktop-env` apt list shared with the installer Linux job, checked on 22.04 and 24.04; research R16 |
| PLAN-CI-PERF-1-008 | fixed | contracts/ci.md installer `concurrency` and runner-minutes per push and per merged change; research R16 |
| PLAN-CI-PERF-1-009 | fixed | contracts/ci.md rust command order (fmt, cross-target, clippy, test), timing estimate, 2-minute re-evaluation; research R15 |
| PLAN-CI-PERF-1-010 | fixed | research R3 (F2-B's costs stated as the rejected alternative; F2 decided A); plan.md Decisions |
| PLAN-CI-PERF-1-011 | fixed | contracts/ci.md rust-cache settings (shared key, default targets, `cache-all-crates: false`, save on main) and recorded size/quota; research R3 |
| PLAN-CONTRACT-1-001 | fixed | contracts/ipc.md Request payloads, params encoding, request and result fixtures, split invalid cases; research R5 |
| PLAN-CONTRACT-1-002 | fixed | contracts/ipc.md Commands (13 identifiers, three equal lists); research R7 |
| PLAN-CONTRACT-1-003 | fixed | contracts/ipc.md ChannelMessage "First message"; research R9; data-model ProjectSession, DesktopClient |
| PLAN-CONTRACT-1-004 | fixed | contracts/ipc.md scope mapping table; research R9 (open errors, tests); data-model SubscriptionTask |
| PLAN-CONTRACT-1-006 | fixed | contracts/ipc.md "Stale session" (subscribe and connection answers, fixtures); data-model DesktopClient |
| PLAN-CONTRACT-1-007 | fixed | contracts/ipc.md `ReadOutcome` table per variant, non-JSON stream refusal rule |
| PLAN-CONTRACT-1-008 | fixed | contracts/ipc.md Fixtures (decoder over every event example, change data equal to the examples); research R5 |
| PLAN-CONTRACT-1-009 | decided: (b) | research R21; contracts/ipc.md review routing; plan.md Decisions, Constitution III (issue #125) |
| PLAN-CONTRACT-1-010 | fixed | contracts/ipc.md `log-truncated` line with `cursor: null`, invalid fixture |
| PLAN-CORRECTNESS-1-001 | fixed | research R14 (`default-members` without the desktop, agrees with R3); quickstart §1; plan phase 1 |
| PLAN-CORRECTNESS-1-002 | decided: (a) | spec.md FR-013, US3, US3-4, Key Entities; research R13, R18; contracts/ipc.md (`studio_app_events`, no picker command); data-model |
| PLAN-CORRECTNESS-1-003 | fixed | research R13 (`""` → home, parent row, valid test, location form, `tests/folders.rs`); contracts/ipc.md |
| PLAN-CORRECTNESS-1-004 | fixed | contracts/rust-api.md `ChangeStream::is_live`; research R9; plan phase 2; quickstart §2 |
| PLAN-CORRECTNESS-1-005 | fixed | contracts/ipc.md `epoch`, `studio_stream_reset { id, epoch, cursor }`; research R9; data-model |
| PLAN-CORRECTNESS-1-006 | fixed | research R9 (backoff reset rule, replayed-malformed test); data-model SubscriptionTask |
| PLAN-CORRECTNESS-1-007 | fixed | contracts/ci.md `desktop-env` composite used by gate and proof leg, proof-leg conditions; research R3 |
| PLAN-CORRECTNESS-1-008 | fixed | contracts/ci.md leg estimate and restated PR completion; research R3; plan.md Decisions (F2) |
| PLAN-CORRECTNESS-1-012 | fixed | contracts/ipc.md `{ ok: false, stale: true }` arm, `read-stale` fixture; data-model DesktopClient; quickstart §5 |
| PLAN-CORRECTNESS-1-013 | fixed | contracts/ipc.md Result payloads (`OpenOutcome`, `ProjectEntryWire`, `FolderEntryWire`, `ReadParams`), type test |
| PLAN-CORRECTNESS-1-014 | fixed | research R11 (`routeChanged('/projects')` closes the project); data-model Web host; quickstart §5 |
| PLAN-CORRECTNESS-1-015 | fixed | research R10 (panicking `Discovery` through `CoreConfig::discovery` only); contracts/rust-api.md |
| PLAN-CORRECTNESS-1-016 | fixed | plan.md blocking dependency; research R2 (19 under `src`, 16 under `elements/`) |
| PLAN-DOCS-HYGIENE-1-001 | fixed | plan.md Input cites approvals.md and FR-013/FR-014; Constitution IV no longer cites "call 1" |
| PLAN-DOCS-HYGIENE-1-002 | fixed | plan.md Decisions at the plan gate (F1 recorded; undefined "feature gate waits" removed); research R22 |
| PLAN-DOCS-HYGIENE-1-003 | fixed | spec.md US2 "Why this priority" and Assumptions cite `docs/research/025-phase-4-upstream-status.md` §7; "unsigned" replaced by `.sha256`-only |
| PLAN-DOCS-HYGIENE-1-005 | fixed | research R4 (`rust-version` of 1.94 or lower) |
| PLAN-FRONTEND-1-001 | decided: (a) | spec.md FR-013, US3-5; research R13; contracts/ipc.md `ProjectEntryWire`; data-model RecentProjects |
| PLAN-FRONTEND-1-004 | fixed | research R2, R11 (`session.ts` takes mount; `main.ts` only run-time import); quickstart §5; plan phase 5 |
| PLAN-FRONTEND-1-005 | fixed | contracts/ci.md `typecheck` step and scope, `plant_types_desktop`, `plant_port_desktop`; plan phases 3, 5 |
| PLAN-FRONTEND-1-006 | fixed | research R11 History (hash routes, start route, `popstate`); data-model Web host |
| PLAN-FRONTEND-1-009 | fixed | research R11, data-model DesktopClient (pending unsubscribe) |
| PLAN-RUST-HOST-1-001 | fixed | research R15 (probe result, common helpers gated, recorded probe, red commit, re-estimate); plan phase 1 |
| PLAN-RUST-HOST-1-003 | fixed | research R19 (ExitRequested, Exit, signals, tests); data-model ExitCoordinator |
| PLAN-RUST-HOST-1-004 | fixed | contracts/rust-api.md (job owned by the guard, suspended start, `finish()`, `reap_actions` test) |
| PLAN-RUST-HOST-1-005 | fixed | contracts/rust-api.md and plan.md Technical Context (`Win32_Security`) |
| PLAN-RUST-HOST-1-006 | fixed | research R12 (async seam, callback API + oneshot, async commands, menu handlers spawned); data-model NativeUi |
| PLAN-RUST-HOST-1-007 | fixed | research R12 "Test app" (`build_app` + `mock_builder`); plan.md Testing |
| PLAN-RUST-HOST-1-008 | fixed | research R9 (supervised task), R20 (`catch_unwind`); contracts/ipc.md panic answers. The adapter-side "Channel end" rule is replaced by the native supervisor holding the Channel, since a Tauri 2 `Channel` gives the webview no close signal |
| PLAN-RUST-HOST-1-010 | fixed | contracts/ci.md second clippy with `--features e2e-faults`, plant; research R10 |
| PLAN-RUST-HOST-1-012 | fixed | research R20 (one async mutex, tickets, `superseded`); data-model SessionManager; contracts/ipc.md `OpenOutcome` |
| PLAN-SECURITY-1-001 | fixed | research R10 (`compile_error!` guard, release-binary check, plant, `cargo tree` removed); contracts/ci.md |
| PLAN-SECURITY-1-002 | fixed | contracts/ci.md separate `sign` job on push to main in a protected environment, vitest condition check; research R16 |
| PLAN-SECURITY-1-003 | fixed | research R4 "Transitive packages" (phase-3 list with publish dates, `--precise` pins, redacted evidence); plan phase 3 |
| PLAN-SECURITY-1-004 | fixed | research R6 (navigation predicate, new windows denied, `form-action`/`base-uri`/`object-src`, test, plant); contracts/ci.md |
| PLAN-SECURITY-1-005 | fixed | research R12 "Link" (WHATWG parse, control/bidi refusal, host line, exact URL opened, seam tests) |
| PLAN-TESTABILITY-1-001 | fixed | research R9 (`ChangeSource` seam, `StreamTimings`, `tests/stream_lifecycle.rs` per reason and generation) |
| PLAN-TESTABILITY-1-002 | fixed | research R8 (pid-and-child stub scenario), R19 (`exit_paths.rs` launches the binary); contracts/ci.md |
| PLAN-TESTABILITY-1-003 | fixed | research R18 (`handle_menu`, `tests/menu.rs`), R10 (`STUDIO_DESKTOP_E2E_ACTION=quit-menu`) |
| PLAN-TESTABILITY-1-004 | fixed | research R8 (buffered observer from the first script, non-empty record with assets and navigation, plant) |
| PLAN-TESTABILITY-1-005 | fixed | research R11 (`IpcTransport` seam, real adapter over a scripted transport) |
| PLAN-TESTABILITY-1-006 | fixed | research R8 (per-project stub fixtures directory, sequencing, stub test); plan phase 2 |
| PLAN-TESTABILITY-1-007 | fixed | contracts/rust-api.md `pathext_resolve` with a file predicate; quickstart §2 |
| PLAN-TESTABILITY-1-008 | fixed | research R12 (`write_clipboard`), R11 (refocus de-duplication and tests) |
| PLAN-TESTABILITY-1-010 | fixed | research R14 (`tests/release_outputs.rs` over `cargo metadata`, plant `plant_release_bin_rust`); contracts/ci.md |
| PLAN-TESTABILITY-1-012 | fixed | contracts/ipc.md Fixtures (hand-written, red commit first, no bless mode); research R5; plan phase 3 |
