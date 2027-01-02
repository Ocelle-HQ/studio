---
triage: 016
issues: [20, 27]
decision: mission
class: cross-runtime-contract
areas: [frontend, rust-host, contract, security, ci-perf, a11y, docs-hygiene]
target: "desktop-host"
in_scope: [20, 27]
out_of_scope: [3, 15, 18, 21, 22, 31, 70, 79, 85]
semver: minor
spec_prompt: "Build the Tauri 2 desktop host in apps/desktop over studio-core (#20, triage 016): a Tauri adapter of MissionStatusClient over commands plus Channels carrying raw Change values and connection state, shell mount in desktop mode with one client per project, desktop-only intents, reason-specific degraded copy, native About with licence and notices, exit-hook clean-up, the Gate: rust decision for Tauri with the #27 workspace items folded in by triage 007, cross-target checks and unsigned installer CI for Linux, macOS and Windows, all against studio-stub; no real-service wiring (#22)."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-21T23:54:42Z
---
# Triage 016: Desktop host, a Tauri 2 app over studio-core (#20), with #27 folded in

Written against the crate names of mission 005 (PR #95, `specs/005-rust-crate-rename/contracts/names.md`):
`studio-core`, `studio-stub`, `studio-desktop`, `studio-dashboard`, `STUDIO_MISSION_STATUS_SERVICE`. Those names
are not on `main` yet; see "Risks and open questions".

## Issues read

- **#20** "Desktop host: Tauri 2 app over kitty-core" (open, labels `enhancement`, `hosts`, no comments, no
  sub-issues, no linked pull request; parent epic #18). "Can run in parallel with #21." It asks for:
  - `apps/desktop`, a Tauri 2 host whose webview never speaks HTTP: a Tauri adapter of `MissionStatusClient` with
    commands for reads and Tauri **Channels** for the stream. The Channels carry raw `Change` values and the
    connection state, not view-models, and the shell owns the refresh policy;
  - shell wiring: register the `mission-ui` elements, then `mountShell(target, { client, host, mode: 'desktop' })`.
    Switching project means a new client and a remount. A `routeChanged` fired synchronously inside `setRoute`,
    `setClient` or mount is handled with history *replace*. `setCopy` gives reason-specific banner text, for
    example for `MissingReason::CannotExecute`;
  - desktop-only intents: folder picker, open project, copy command;
  - an optional in-shell retry from a degraded state (`ShellHost.retryService` plus a banner action, or a native
    menu item that calls `Core::retry()`);
  - a native About (menu plus dialog) showing the version, Apache-2.0 and the third-party notices;
  - core-side notes: on macOS, call `stop().await` in the exit hook; on Windows, Job Objects and `PATHEXT`;
    `cargo check -p <core> --target` for `x86_64-pc-windows-msvc` and `aarch64-apple-darwin` in `Gate: rust`; a
    status bridge through `connection_state_hint` that forwards only changes;
  - the `Gate: rust` decision before Tauri lands: a `build.rs` placeholder `dist`, or `default-members` without
    the desktop plus a separate desktop gate, with the cache policy settled at the same time;
  - installer CI for Linux (AppImage first), macOS and Windows. Signing is wired; adding the secrets is a separate
    maintainer step;
  - acceptance: end-to-end against the stub with SSE through Channels; no webview network requests, with a
    restricted CSP `connect-src` and a test for it; unsigned installers for all three OSes in CI; degraded mode with
    no service binary, without a crash.
- **#27** "workspace: move workspace-wide checks out of kitty-core, add Cargo default-members, scope pnpm -r tests"
  (open, no comments). Triage 007 (approved, on branch `claude/w1-design-rust`) folds it into this mission.
- **#18** (parent epic) roll-up acceptance that falls to this host: contract-mismatch degraded mode in both hosts;
  degraded start with no binary; unsigned installers; no webview network requests; `packages/mission-ui` unchanged
  to suit a host.
- Operator notes (relayed): number 016 for #20; use the post-005 names and record the dependency on 005; service
  facts from `docs/research/025-phase-4-upstream-status.md`; op 004 is on `main`; keep the scope profile-neutral
  (#52, PR #96).

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #21 / triage 017 | issue / record | sibling, separate mission | The dashboard host. It has a different runtime boundary (HTTP proxy, not IPC), a different client adapter, its own security tests and no installers. It shares `Cargo.toml`, `Cargo.lock`, `ci.yml` and the root workspace files with this mission (see risks). |
| #18 | epic (open) | parent | This mission delivers the #20 row and its share of the roll-up acceptance. The epic stays open. |
| Triage 005, PR #95 | record, design PR (open) | lands before | Renames the crates and the service variable. This mission's paths and names assume 005 is on `main`. |
| Triage 006, PR #91 | record, design PR (open) | lands before (soft) | Covers the #31 follow-ups: terminal `Stopped` after a panic, retry drain, stream generation. The status bridge and the retry action read those behaviours. |
| Triage 007 (#27) | record (approved, fold) | folded in | This spec gains: the workspace-membership check moved out of `studio-core`'s tests; a `default-members` that agrees with the `Gate: rust` decision and triage 006's fake-service packaging; a README note on which packages join `Gate: unit-tests`. |
| Op 004 (#62), PR #65 | op (on `main`) | done | The supervisor exit race is fixed; no dependency left. |
| Triage 009, PR #68 | mission design (open) | overlap | Mission-shell follow-ups: an explicit `ShellOptions`, an exported `MountedShell`, and a decision on `routeChanged` push or replace. This host mounts through that API, and a `ShellHost.retryService` would edit the same files. |
| #15 | issue (open, depends on #8) | out of scope, adjacent | Ocelle tokens, fonts, `font-src` and engine minimums. #20 defers these to #15, but owns the closed `connect-src`. |
| #3, triage 010 / PR #74 | issue, design PR (open) | adjacent | Licence and the third-party notices. The About dialog shows `LICENSE`, `NOTICE` and the notices that #3 produces. Generating them is not this mission's work. |
| #22 | issue (open, `blocked`) | out of scope | Real-service wiring, install convention, `java -jar` launch, liveness. Research 025 §7: "Desktop (#20): fetch and verify it, or ask the user for a path" is still the #22 install-convention ask. |
| #31 | issue (open) | out of scope | Covered by triage 006. |
| #70, #79, #85 | epic, issues (open) | downstream | Settings, trusted tool paths and first launch build on this host's Tauri capabilities ("#20 owns app creation and lifecycle"). |
| #52, PR #96 | issue, design PR (open) | process | The implementer will be routed by path (`apps/desktop/src-tauri/**` to the Rust profile). Phases that mix the TypeScript adapter with Rust go to the default implementer. The scope below names no profile. |
| `docs/research/025-phase-4-upstream-status.md` §7 | research (on `main`) | evidence | Studio runs the read service itself. The pin is `service-v0.1.0-rc.5`, which ships a native `macos-arm64` binary and no macOS x64 build. Releases after rc.5 have no native macOS binary (a jar on Java 25). The binaries are unsigned and have no install location. |
| `apps/desktop/src-tauri` | code (on `main`) | starting point | A compile-only placeholder crate with an empty `main`. |
| `packages/mission-shell` | code (on `main`) | consumer | `mountShell`, `setCopy`, `ShellMode` (`'desktop'` keeps `/projects`) and `ShellHost` exist. There is no `retryService`, and no Tauri or HTTP adapter exists yet. |

## Decision and class

**Decision: `mission`, class `cross-runtime-contract`. #20 and #21 are two missions, not one. #27 is folded in
here (triage 007).**

Why a mission: #20 adds a new runtime host and a new public surface (the installed app). It defines a new
Rust-to-frontend interface (Tauri commands and Channel payloads that carry `Change` and the connection state). It
has several user stories: browse a project end-to-end, switch projects, degraded start, About, installers. It also
has open design questions: the `Gate: rust` approach, the retry action, how the binary is obtained.

Why `cross-runtime-contract`: the Tauri commands and the Channel messages form one interface with a Rust side
(`apps/desktop/src-tauri`) and a TypeScript side (the adapter of `MissionStatusClient`). By the constitution's
principle III, the serialized `Change` and connection-state values are a contract on both sides. The class's
required areas (`contract`, `rust-host`, `frontend`) all apply. The mission also touches CI (installer workflow,
`Gate: rust`) and a security boundary (CSP, Tauri capabilities, no webview network). These would point to
`governance-security`. They are covered by adding the `security` and `ci-perf` areas, which puts both lenses into
the squad and the phase review. The landing review is the same for both classes. It is not `architectural`: no
responsibility moves across the screen, shell, host or core boundary, because the hosts are the ones #18's target
architecture already places in `apps/*`.

Why two missions and not one: the issues say they can run in parallel, and on the evidence they share no interface.

- The adapters differ: IPC commands and Channels here, `fetch`-based SSE over the proxy in #21.
- The security proofs differ: CSP and no webview network here; loopback bind, Host and Origin checks and header
  stripping there.
- The deliverables differ: native installers and OS clean-up here, none there.

The only shared code is code that already exists (`studio-core`, `mission-shell`). One mission would join two
independent acceptance sets under one review, with no design benefit. Splitting keeps each one boundable.

Areas: `frontend` (the TypeScript adapter, shell mount and host wiring), `rust-host` (Tauri host, exit hook, core
changes), `contract` (command and Channel payloads), `security` (CSP, capabilities, `connect-src` test), `ci-perf`
(`Gate: rust`, desktop gate, cross-target checks, installer jobs, cache policy), `a11y` (native About and menu,
keyboard paths into the folder picker and dialogs), `docs-hygiene` (README, installer and OS notes, the #27 README
note). `visual` is not proposed; see the risks.

Semver `minor`: a new host and new public surface. Nothing existing is removed.

## Scope

In scope:

1. **The Tauri 2 host** in `apps/desktop` (Rust in `src-tauri`, `studio-desktop`; a web entry that bundles the shell
   and `mission-ui`). It uses `studio-core` for discovery, supervision, the digest check, reads and SSE. It runs
   against `studio-stub` through the existing service override.
2. **The Tauri adapter of `MissionStatusClient`** (in `apps/desktop`, per the constitution's principle II): commands
   for every read, a Channel per stream carrying raw `Change` values and connection-state changes only (through
   `connection_state_hint`). Rust and TypeScript are tested against the same fixtures.
3. **Shell wiring:** element registration before mount; `mode: 'desktop'`; one client per project, with a new client
   and remount on project switch; `setClient(null)` to the picker; synchronous `routeChanged` handled with history
   replace; reason-specific `setCopy` text, including the unsigned or quarantined binary (Gatekeeper, SmartScreen;
   `CannotExecute`, `Crashing`) and macOS x64 having no native rc.5 binary.
4. **Desktop-only intents:** folder picker, open project, copy command, opening external links under `ShellHost`'s
   stated obligations.
5. **Retry from degraded mode:** the spec chooses between a native menu item calling `Core::retry()` (no shell
   change) and an additive `ShellHost.retryService` with a banner action (shell change).
6. **Native About:** version, Apache-2.0, `NOTICE` and the third-party notices as #3 provides them.
7. **Clean-up and portability:** `stop().await` in the exit hook; the Windows Job Object and `PATHEXT` handling
   #20 names; `cargo check` of `studio-core` for `x86_64-pc-windows-msvc` and `aarch64-apple-darwin`, with the
   Linux-only suites gated so `--all-targets` builds.
8. **`Gate: rust` and Tauri:** the placeholder-`dist` or separate-desktop-gate decision, the webkit2gtk dependency,
   the cache policy, all inside the job budgets, with plant legs for any new gate. Folded from #27 (triage 007): the
   workspace-membership check out of `studio-core`'s tests, a `default-members` that agrees with that decision and
   triage 006, and the README `Gate: unit-tests` note.
9. **Installer CI:** unsigned installers for Linux (AppImage first), macOS and Windows, with signing wired and no
   secrets added.
10. **Acceptance tests:** end-to-end against the stub with SSE through Channels; CSP `connect-src` restricted and
    asserted; no service binary leads to degraded mode without a crash; a contract digest mismatch leads to
    contract-mismatch degraded mode (#18); `packages/mission-ui` unchanged.

Out of scope:

- #21: the dashboard host, triage 017.
- #22: real-service wiring, the install convention, fetching or bundling the read service, `java -jar` launch on
  macOS after rc.5, liveness.
- #15: Ocelle tokens, fonts, `font-src`, engine minimums.
- #3: producing the notices.
- #31: triage 006.
- #70, #79, #85: settings, trusted tool paths, first launch.
- Adding signing secrets.
- Any screen change in `packages/mission-ui`.

## Risks and open questions

- **005 must land first.** This record uses `studio-*` names that exist only on PR #95. If 005 changes or is
  delayed, the spec must use the names on `main` at specify time. Triage 006 (PR #91) should land before
  implementation, because the status bridge and retry read its terminal-status and retry-drain behaviour.
- **Shared files with 017.** Both missions edit the root `Cargo.toml` (workspace dependencies such as `tauri`, an
  HTTP client), `Cargo.lock`, `.github/workflows/ci.yml` (`Gate: rust`), `pnpm-workspace.yaml`, `package.json`,
  `pnpm-lock.yaml` and `README.md`. The `Gate: rust` and `default-members` decision made here also governs how
  `studio-dashboard` is built. The orchestrator should land one first and rebase the other. Landing this one first
  settles the gate shape that 017 inherits.
- **Shell API overlap with 009 (PR #68).** 009 makes `ShellOptions` explicit and decides `routeChanged` push or
  replace. This host must mount through 009's API if it lands first. A `ShellHost.retryService` would edit the same
  shell files and the shell contract, so it needs the `contract` lens on the shell side too.
- **`visual` area.** It is not proposed, because no screen changes. If the spec adds a shell banner retry action,
  that is a new view state needing a story and a baseline (principle IV). The operator should then add `visual` at
  the spec gate.
- **Getting the service binary.** No install convention exists upstream. This mission keeps discovery as it is
  (override variable, then `PATH`) and makes "missing" a clear degraded state. Fetching and verifying a release
  asset, or a path setting, is #22 or #79. The operator may decide otherwise at the spec gate.
- **macOS service facts.** rc.5 has no macOS x64 native binary, and later releases have no native macOS binary at
  all. The pin stays at rc.5 here. The degraded copy must explain the missing binary honestly. The installer targets
  (arm64, x64, universal) are a spec question.
- **CI cost.** Tauri plus webkit2gtk could break the 8-minute `Gate: rust` budget. Three-OS installer jobs add
  macOS and Windows runner minutes. The spec states the budgets and when each job runs.
- **Windows and macOS are not tested in CI.** Clean-up on those OSes can only be compile-checked and reasoned
  about, unless the spec adds a runner. That limit must be stated, not hidden.
- **Implementer routing (#52).** Phases should separate `src-tauri` Rust work from TypeScript adapter work where
  practical, so path routing can pick a specialist. The record names no profile.
