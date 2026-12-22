# Implementation Plan: Dashboard host, a loopback proxy and same-origin bundle

**Branch**: `claude/w2-design-hosts-017` | **Date**: 2026-12-22 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/017-dashboard-host/spec.md` (spec gate approved 2026-12-22, design calls 1
to 3 of spec check 1's fixes confirmed), triage `triage/017-dashboard-host-proxy.md`. Operator note relayed by
orchestrator session_01PdRUzLLMTUsYhrGHpfXHck: a dashboard retry control is deferred to issue #102. Spec check 2's
notes SPEC-2-01 and SPEC-2-02 are taken up as design decisions D-11 and D-12 (research.md).

**Names**: post-005 names throughout (`studio-core`/`studio_core`, `studio-stub`, `studio-dashboard`,
`STUDIO_MISSION_STATUS_SERVICE`, `X-Studio-Stub-*`) and mission 006's API (`studio_core::classify`, `RouteMatch`,
`DegradedReason::SupervisorPanicked`, `ChangeStream::generation`). Missions 005, 006 and 016 land before this
mission's first code commit; see "Dependencies and landing order".

## Summary

`studio-dashboard` becomes a small Rust server (a library plus a thin `main`) on axum/hyper. It binds `127.0.0.1`
only, checks Host, then Origin, then path and method on every request, serves the built dashboard bundle from a
directory given at run time, serves a host status stream at `/__studio/status`, and forwards only the contract's
`GET` reads and `/api/v1/events` through `studio-core`'s `forward()`, with no proxy library and no header copied from
the browser. Reads get a 16 MiB body cap and a 30 s whole-response deadline; `/events` is relayed frame by frame with
no compression, no deadline and prompt upstream close. While the core is not ready the server answers locally with a
marked `503` whose cause the adapter maps to the port's `unavailable` value.

`apps/dashboard/web` is a new Vite package holding the HTTP adapter of `MissionStatusClient` (reads over `fetch`, an
SSE frame parser over `fetch` streams, one shared upstream stream per `missionId`, bounded backoff, `streamCursor`
resume, `resync` on reconnect and on a late join with another cursor, a status-stream client) and the web entry
(register `mission-ui`, mount the shell in `dashboard` mode, hash routing, `setCopy` from the status stream). The
proxy-to-adapter interface is pinned by JSON fixtures under `apps/dashboard/fixtures/` that a Rust test and a
TypeScript test both read. A new `Gate: dashboard` builds the two binaries and the bundle and runs the Node
integration tests (including the first-event latency test) and one Playwright end-to-end test against `studio-stub`;
the server's own Rust tests run in `Gate: rust`.

## Technical Context

**Language/Version**: Rust (workspace toolchain, `rust-toolchain.toml`, edition 2021) for `apps/dashboard/server`;
TypeScript (repository `tsconfig.base.json`) on Node 22.22.2 / pnpm 11.18.0 for `apps/dashboard/web`.

**Primary Dependencies**: Rust: `studio-core` (path) and the workspace pins already in `Cargo.toml` (`axum =0.8.9`,
`hyper =1.13.0`, `hyper-util =0.1.21`, `tokio =1.54.1`, `http-body-util =0.1.5`, `tower =0.5.3`, `serde`,
`serde_json`); no new crate (research D-01, D-09). Dev: `studio-stub` (path, as a library). TypeScript: the
workspace's `vite`, `@sveltejs/vite-plugin-svelte 6.2.4`, `svelte 5.57.1`, `lit 3.3.3`, `vitest 4.1.11`,
`@playwright/test 1.62.1` (exact pins already in the lockfile); `@moes-media/mission-shell`,
`@moes-media/mission-ui` (`workspace:*`). No new npm dependency.

**Storage**: N/A. The bundle directory is read at run time; nothing is written.

**Testing**: `cargo test -p studio-dashboard` (integration tests in `apps/dashboard/server/tests/`, each starting
`studio-stub` in-process as a library and the server on port 0); `pnpm --filter @ocelle/studio-dashboard-web test`
(vitest, Node environment: adapter, parser, sharing, backoff, status client, copy, fixture tests);
`pnpm --filter @ocelle/studio-dashboard-web test:integration` (vitest against the real `studio-dashboard` and
`studio-stub` binaries: latency, reconnect, degraded causes, shutdown); `pnpm --filter @ocelle/studio-dashboard-web
e2e` (Playwright, Chromium: the browser run of SC-001).

**Target Platform**: Linux, macOS and Windows hosts for the server (loopback IPv4); evergreen Chromium, Firefox and
WebKit for the bundle. CI runs Linux only (ubuntu-24.04, Chromium).

**Project Type**: local web host: a loopback server plus a browser bundle.

**Performance Goals**: first stream event at the adapter within 100 ms median of the stub sending it (SC-003, D-10);
upstream stream closed within 2 s of a browser disconnect (FR-008, D-05).

**Constraints**: `127.0.0.1` only, no widening option; Host → Origin → path/method order; nothing from the browser's
request headers reaches upstream except `Accept`; no `EventSource`, no `Last-Event-ID`; no I/O in `packages/*`;
`packages/mission-ui` and `packages/mission-shell` unchanged; `Gate: rust` stays pnpm-free (the server does not embed
the bundle, D-08); no absolute user paths in fixtures, logs or docs.

**Scale/Scope**: one server crate (about ten modules), one stub addition (a send log, D-10), one web package
(adapter, parser, streams, status, entry), one fixtures directory, one new CI gate with its plant, README and
`docs/ci.md` sections.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design (below).*

| Principle | Check | Result |
|---|---|---|
| I. Screens perform no I/O | All I/O is in `apps/dashboard/web` (adapter, entry) and `apps/dashboard/server`. No file under `packages/*` changes (FR-020); the shell receives the adapter through its port. | Pass |
| II. Explicit host and app boundaries | Server binds `127.0.0.1` only with no widening option (FR-002, D-02); own Host allowlist and Origin check (FR-003, FR-004); reads Spec Kitty state only through the pinned contract via `studio-core`; never reads the project's files (FR-001). No responsibility moves across a boundary: the hosts sit where #18 puts them; not architectural. | Pass |
| III. Rust and frontend contracts stay compatible | The proxy-to-adapter interface (local answers, degraded marker, status messages, SSE framing, join rule) is one contract (`contracts/`), pinned by `apps/dashboard/fixtures/*.json` read by a Rust test and a TypeScript test (FR-016, D-13). No change to `contracts/` at the repository root (the service contract) or to the port. | Pass |
| IV. Accessibility, keyboard and visual regression | No screen, element or shell view state changes; the shell's existing banner renders the copy. No new story or baseline. `index.html` sets `lang` and a title. | Pass (no new UI surface) |
| V. Ocelle design-system conventions | No CSS beyond the mount container's layout; tokens and fonts are #15. | Pass |
| VI. Naming | Crate `studio-dashboard` (005); new package `@ocelle/studio-dashboard-web` follows VI's `@ocelle/studio-*` scope for new code (existing `@moes-media/*` packages are renamed by #6, not here). No new custom element or event. | Pass |
| VII. Public-repository hygiene | Fixtures are synthetic; tests use port 0 and temporary directories created at run time and never printed; the server never prints the resolved service path (the core's `ServiceMissing.detail` rule); README uses `<project-root>` placeholders. | Pass |
| VIII. Test-first | Every phase starts with failing tests in `tests/` (Rust) or `*.test.ts` (TS); no inline `#[cfg(test)]` red tests. SC-003 is measured, not asserted by inspection. | Pass |
| IX. Independent review | Class `cross-runtime-contract`; squad and review lenses from `review-plan.mjs`. | Pass |
| X. Signed-off, conventional commits | As always. | Pass |
| Quality gates | New `Gate: dashboard` with a plant and a budget in `docs/ci.md` (D-14); the server's tests join `Gate: rust` within its 5-minute budget; web unit tests join `Gate: unit-tests` through a `test` script (FR-018, triage 007 item 3). | Pass |

Re-check after Phase 1: the contracts add one host-owned path (`/__studio/status`) and one response marker header
(`X-Studio-Dashboard`); both are on the dashboard's own origin, never forwarded and never relayed from upstream
(response header allowlist, D-04). No principle changes its result.

## Dependencies and landing order

- **005 (PR #95)**: names. **006 (PR #91)**: `classify`/`RouteMatch` (path filter, FR-005), `SupervisorPanicked`
  (FR-009 panic row), `ChangeStream::generation` (drop streams of an older core). If 006 slips, the operator decides
  (triage 017): wait, or a local matcher with a sunset.
- **016 (#20)** lands first: its `Gate: rust` / `default-members` decision and its README `Gate: unit-tests` note.
  This plan does not depend on which 016 option is chosen: the server has no compile-time dependency on the bundle
  (D-08), so it builds and tests in `Gate: rust` either way and is a default member in both variants. This mission
  rebases onto 016 and adds the dashboard web package to that README note (FR-018).
- **009 (PR #68)**: if on `main`, the entry reads `routeChanged`'s `replace` flag; otherwise the synchronous-call rule
  alone (FR-015, D-15).
- **#102 (retry control, deferred by the operator)**: the dashboard never calls `retry()` and offers no retry control
  in this mission (spec Assumptions). A degraded (stopped) core recovers by restarting the dashboard, and the copy
  says so (FR-009 table, `contracts/degraded-copy.md`); the core's own restarts within its policy recover with no
  control. #102 adds a control later.
- **#9 to #14 (mission-ui to Ocelle)**: `packages/mission-ui` still imports `@spec-kitty/*`, so the bundle that
  registers its elements cannot build yet (research D-17). Proposed: the bundle build and the Playwright run are
  written but dormant (`gates/dormant.json`, `dashboard-e2e`) until those imports are gone; everything else runs now.
  This is operator fork F-1 at the plan gate.
- **#15**: final CSP content, fonts, tokens. This mission sends a baseline CSP (D-04) that #15 refines.
- **#22**: real-service wiring; nothing here fetches or installs the service.

## Project Structure

### Documentation (this feature)

```text
specs/017-dashboard-host/
├── plan.md              # this file
├── research.md          # Phase 0: decisions D-01 to D-16
├── data-model.md        # Phase 1: server state, status message, shared stream, adapter state
├── quickstart.md        # Phase 1: run and validate
├── contracts/
│   ├── proxy-adapter.md # request rules, local answers, degraded marker, forwarding, /events relay, fixtures
│   ├── status-stream.md # /__studio/status messages and adapter rules
│   └── degraded-copy.md # the six banner texts (FR-009 table)
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
apps/dashboard/
├── server/                          # crate studio-dashboard (Rust)
│   ├── Cargo.toml                   # studio-core, axum, hyper, hyper-util, tokio, http-body-util, tower, serde(_json)
│   ├── src/
│   │   ├── main.rs                  # argument parsing → Config → run(); exit codes
│   │   ├── lib.rs                   # pub fn serve(config, seams) and the test seams (D-16)
│   │   ├── config.rs                # --project-root, --port, --web-root; unknown options refused
│   │   ├── bind.rs                  # loopback-only bind step (FR-002)
│   │   ├── guard.rs                 # Host allowlist, Origin check, method rule (FR-003–FR-005)
│   │   ├── route.rs                 # bundle | status | read | stream | no-match (classify + safe-target rule)
│   │   ├── proxy.rs                 # reads: forward(), header allowlist, body cap, deadline (FR-006, FR-007)
│   │   ├── events.rs                # /events relay: unbuffered, generation check, disconnect close (FR-008)
│   │   ├── status.rs                # core status → StatusMessage; /__studio/status (FR-021)
│   │   ├── degraded.rs              # local 503 answers with the marker header (FR-009)
│   │   └── bundle.rs                # static files from --web-root, security headers (D-04)
│   └── tests/                       # Rust integration tests (in-process studio-stub + server on port 0)
├── web/                             # package @ocelle/studio-dashboard-web (TypeScript)
│   ├── package.json                 # scripts: build, typecheck, test, test:integration, e2e
│   ├── index.html
│   ├── vite.config.ts
│   ├── src/
│   │   ├── main.ts                  # entry: register elements, mount shell, routing, copy
│   │   ├── routing.ts               # hash routing, replace/push/skip rules (FR-015)
│   │   ├── copy.ts                  # cause → ShellCopyOverrides (contracts/degraded-copy.md)
│   │   └── adapter/
│   │       ├── client.ts            # createHttpClient(): MissionStatusClient
│   │       ├── reads.ts             # fetch → Result (FR-011)
│   │       ├── sse.ts               # byte-fed SSE frame parser (FR-012)
│   │       ├── streams.ts           # shared stream per missionId, join rule, resync (FR-013)
│   │       ├── backoff.ts           # bounded backoff with jitter (D-06)
│   │       ├── status.ts            # /__studio/status client (FR-014, FR-021)
│   │       └── connection.ts        # connection-state reducer (FR-014)
│   └── test/
│       ├── unit/                    # vitest, Node environment, fake fetch
│       ├── integration/             # vitest against real binaries (latency, reconnect, degraded, shutdown)
│       └── e2e/                     # Playwright, Chromium
└── fixtures/                        # shared proxy-adapter fixtures (FR-016), read by Rust and TS tests

crates/studio-stub/src/{lib.rs,main.rs}  # + send log of each stream's first frame (D-10)
.github/workflows/ci.yml                 # + Gate: dashboard and its proof leg
gates/plants/dashboard/                  # plant proving Gate: dashboard fails
docs/ci.md, README.md                    # gate, budgets, run instructions, platform limits
```

**Structure Decision**: the placeholder `apps/dashboard/server` becomes the server crate; a sibling
`apps/dashboard/web` holds the TypeScript package, so path routing (#52) can send `apps/dashboard/server/**` and
`crates/**` to a Rust implementer and `apps/dashboard/web/**` elsewhere. `apps/dashboard/fixtures/` is shared and has
no code.

## Phases (for tasks)

Rust and TypeScript work are in separate phases where practical.

1. **Contract fixtures** (`apps/dashboard/fixtures/`): the shared JSON fixtures of D-13. Data only; their tests come
   with phases 2 and 4.
2. **Server: request rules and forwarding** (Rust, `apps/dashboard/server`): config, bind, guard, route, proxy,
   degraded answers, bundle, shutdown, the Rust fixture test. Red tests: `tests/security.rs`, `tests/forwarding.rs`,
   `tests/fixtures.rs`, `tests/cli.rs`.
3. **Server: events and status stream; stub send log** (Rust, `apps/dashboard/server`, `crates/studio-stub`):
   `/events` relay, generation check, disconnect close, `/__studio/status`, the seams of D-16, the stub's send log.
4. **Adapter** (TypeScript, `apps/dashboard/web/src/adapter`): reads, parser, shared streams, backoff, status client,
   connection reducer, the TS fixture test.
5. **Web entry and bundle** (TypeScript, `apps/dashboard/web/src`, `index.html`, `vite.config.ts`): mount, routing,
   copy, build.
6. **Integration, end-to-end, CI and docs**: `test/integration`, `test/e2e`, `Gate: dashboard` and its plant,
   `docs/ci.md`, README.

## Complexity Tracking

No constitution violation to justify. One addition beyond the issue: the host status stream (`/__studio/status`), an
approved design call of the spec (FR-021), costing one browser connection (D-07).
