# Implementation Plan: Dashboard host, a loopback proxy and same-origin bundle

**Branch**: `claude/w2-design-hosts-017` | **Date**: 2026-12-22 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/017-dashboard-host/spec.md` (spec gate approved 2026-12-22, design calls 1
to 3 of spec check 1's fixes confirmed), triage `triage/017-dashboard-host-proxy.md`. Operator note relayed by
orchestrator session_01PdRUzLLMTUsYhrGHpfXHck: a dashboard retry control is deferred to issue #102. Spec check 2's
notes SPEC-2-01 and SPEC-2-02 are taken up as design decisions D-11 and D-12 (research.md). Squad round 1 (plan):
operator decisions relayed by the same orchestrator session on 2026-12-22: F-1 option A (dormant `dashboard-e2e`),
K1 a (seventh cause `pin-unreadable`), K2 b (version skew out of scope), K3 a (host members in `src/host.ts`), K4 a
(`Sec-Fetch-Site` rule), K5 a (`test-seams` Cargo feature); the spec amendments these need (FR-004 and US2-3, FR-009
and SC-006, FR-015) are made in the spec without re-recording the spec gate, as the operator allowed. Gate
drift-main (recorded at 0e4b076, relayed by the same orchestrator session): G1 a (phase 1 waits for op 034, #225),
G3 a (016 is not a prerequisite), G4 a (030's `ShellHost` settings members stay out of scope, D-19).

**Names**: post-005 names throughout (`studio-core`/`studio_core`, `studio-stub`, `studio-dashboard`,
`STUDIO_MISSION_STATUS_SERVICE`, `X-Studio-Stub-*`) and mission 006's API (`studio_core::classify`, `RouteMatch`,
`DegradedReason::SupervisorPanicked`, `Actual::PinUnreadable`). From the core as it is: `ContractClient::forward`,
`CoreStatus.generation`, `studio_core::sse::FrameReader`. Missions 005, 006, 009 and 014 are on `main`; op 034 (#225),
the 014 follow-up op that adds the `apps/*` suites, lands before this mission's first code commit; see "Dependencies
and landing order".

## Summary

`studio-dashboard` becomes a small Rust server (a library plus a thin `main`) on axum/hyper, served through hyper's
`http1::Builder` with a header-read timeout. It binds `127.0.0.1` only, checks Host, then Origin, then
`Sec-Fetch-Site`, then path and method on every request, serves the built dashboard bundle from a directory given at
run time through an exact path resolver, serves a host status stream at `/__studio/status`, and forwards only the
contract's `GET` reads and `/api/v1/events` through `studio-core`'s `forward()`, with no proxy library and no header
copied from the browser. Reads get a 16 MiB body cap and a 30 s whole-response deadline (configurable in the library
for tests); `/events` is relayed byte for byte with keep-alives only at frame boundaries, no compression, no deadline,
prompt upstream close and an end on a core generation change. While the core is not ready the server answers locally
with a marked `503` carrying the core generation, whose cause the adapter maps to the port's `unavailable` value. On a
signal it ends every stream, stops the core under a deadline and exits.

`apps/dashboard/web` is a new Vite package holding the HTTP adapter of `MissionStatusClient` (reads over `fetch` from
the contract's route table, an SSE frame parser over `fetch` streams with the core's framing rules, one shared upstream
stream per `missionId`, bounded backoff, generation-aware waiting, `streamCursor` resume, `resync` on reconnect and on
a late join with another cursor, a status-stream client) and the web entry (a testable `start()` that registers
`mission-ui`, mounts the shell in `dashboard` mode with a `ShellHost` carrying routing, external links, copy and
refocus, hash routing, `setCopy` from the status stream). The proxy-to-adapter interface is pinned by six JSON fixtures
under `apps/dashboard/fixtures/` that a Rust test and a TypeScript test both read. A new `Gate: dashboard` builds the
two binaries and runs the web package's typecheck, unit tests and Node integration tests (including the first-event
latency test) against `studio-stub`; the server's own Rust tests run in `Gate: rust`. The bundle build and the
Playwright end-to-end test form the dormant gate `dashboard-e2e` until #9 to #14 (operator decision F-1, option A).

## Technical Context

**Language/Version**: Rust (workspace toolchain, `rust-toolchain.toml`, edition 2021) for `apps/dashboard/server`;
TypeScript (repository `tsconfig.base.json`) on Node 22.22.2 / pnpm 11.18.0 for `apps/dashboard/web`.

**Primary Dependencies**: Rust: `studio-core` (path), the workspace pins already in `Cargo.toml` (`axum =0.8.9`,
`hyper =1.13.1`, `hyper-util =0.1.21`, `tokio =1.54.1`, `http-body-util =0.1.5`, `tower =0.5.3`, `serde`, `serde_json`),
and `http` and `bytes`, which phase 1 adds to `[workspace.dependencies]` in the root `Cargo.toml` as exact pins of the
versions `Cargo.lock` already holds through `axum`/`hyper` (today `=1.5.0` and `=1.12.1`); no new crate, meaning
`Cargo.lock` gains no package entry, error types are hand-written (no `thiserror`), and `tokio`'s `test-util` is a
dev-dependency feature only (research D-01 "No new crate", D-09). Feature `test-seams` (non-default, research D-16).
Dev: `studio-stub` (path, as a library) and `studio-dashboard` itself with `test-seams`. TypeScript: the workspace's
`vite`, `@sveltejs/vite-plugin-svelte 6.2.4`, `svelte 5.60.2` (op 033, #219), `svelte-check` (as
`packages/mission-shell` pins it), `lit 3.3.3`, `vitest 4.1.11`, `@playwright/test 1.62.1` (exact pins already in the
lockfile); `@moes-media/mission-shell`, `@moes-media/mission-ui` (`workspace:*`). No new npm dependency.

**Storage**: N/A. The bundle directory is read at run time; nothing is written.

**Testing**: `cargo test -p studio-dashboard` (integration tests in `apps/dashboard/server/tests/`, built with
`test-seams`, each starting `studio-stub` in-process as a library or a raw fake upstream, a scripted core, and the
server on port 0); `cargo test -p studio-stub` (the stub additions); `pnpm --filter @ocelle/studio-dashboard-web
typecheck` (`svelte-check --fail-on-warnings --output human-verbose`, mission-shell's flags); `pnpm --filter
@ocelle/studio-dashboard-web test` (vitest, Node environment: routes, adapter, parser, sharing, stream outcomes,
backoff, status client, reducer, copy, routing, entry, host members, fixtures); `pnpm --filter
@ocelle/studio-dashboard-web test:integration` (vitest against the real `studio-dashboard` and `studio-stub` binaries
through a run-time launcher: latency, sharing, reconnect, degraded causes, recovery, shutdown); `pnpm --filter
@ocelle/studio-dashboard-web e2e` (Playwright, Chromium: the browser run of SC-001; dormant gate `dashboard-e2e`).

**Target Platform**: Linux, macOS and Windows hosts for the server (loopback IPv4); evergreen Chromium, Firefox and
WebKit for the bundle. CI runs Linux only (ubuntu-24.04, Chromium).

**Project Type**: local web host: a loopback server plus a browser bundle.

**Performance Goals**: first stream event at the adapter within 100 ms median of the stub sending it, every sample
within 500 ms (SC-003, D-10); upstream stream dropped within 2 s of a browser disconnect while the upstream is idle at
a frame boundary, with keep-alives every 500 ms (FR-008, D-05).

**Constraints**: `127.0.0.1` only, no widening option; Host → Origin → `Sec-Fetch-Site` → path/method order; nothing
from the browser's request headers reaches upstream except `Accept`; no `EventSource`, no `Last-Event-ID`; no I/O in
`packages/*`; `packages/mission-ui` and `packages/mission-shell` unchanged; `Gate: rust` stays pnpm-free (the server
does not embed the bundle, D-08); no test seam in a shipped build (D-16); no inline script or style in `index.html`
(D-04, D-19); no absolute user paths in fixtures, logs or docs.

**Scale/Scope**: one server crate (about twelve modules), four stub additions selected at start-up (request counter,
open-stream gauge, stream capacity cap, send log; D-10), one web package (adapter, parser, streams, status, entry,
host), one fixtures directory (six files), one new CI gate with its plants, one dormant gate with its plant, one plant
added to `Gate: rust`, README and `docs/ci.md` sections.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design (below).*

| Principle | Check | Result |
|---|---|---|
| I. Screens perform no I/O | All I/O is in `apps/dashboard/web` (adapter, entry, host members) and `apps/dashboard/server`. No file under `packages/*` changes (FR-020); the shell receives the adapter through its port and the host through `ShellHost`. | Pass |
| II. Explicit host and app boundaries | Server binds `127.0.0.1` only with no widening option (FR-002, D-02); own Host allowlist, Origin check and fetch metadata rule (FR-003, FR-004, D-03); reads Spec Kitty state only through the pinned contract via `studio-core`; never reads the project's files (FR-001), reads no Spec Kit file and does not use the Spec Kit reader (#34). Test seams compile only with a non-default feature (D-16). No responsibility moves across a boundary: the hosts sit where #18 puts them; not architectural. | Pass |
| III. Rust and frontend contracts stay compatible | The proxy-to-adapter interface (local answers, degraded marker and generation, status messages, SSE framing, stream outcomes, join rule) is one contract (`contracts/`), pinned by six `apps/dashboard/fixtures/*.json` files read by a Rust test and a TypeScript test (FR-016, D-13); the framing cases also run through the core's `FrameReader`, and the adapter reads the service contract's route table. No change to `contracts/` at the repository root (the service contract) or to the port. | Pass |
| IV. Accessibility, keyboard and visual regression | No screen, element or shell view state changes; the shell's existing banner renders the copy; the host members follow the shell README's host interface, except its SHOULD to show an external link's destination before opening it, knowingly not followed (operator decision L1, D-19: the new tab's address bar shows the URL first, and a confirm step would be a new UI surface). No new story or baseline. `index.html` sets `lang` and a title. | Pass (no new UI surface) |
| V. Ocelle design-system conventions | No CSS beyond the mount container's layout in a linked stylesheet; `data-theme` set to the one value until #15; tokens and fonts are #15. | Pass |
| VI. Naming | Crate `studio-dashboard` (005); new package `@ocelle/studio-dashboard-web` follows VI's `@ocelle/studio-*` scope for new code (existing `@moes-media/*` packages are renamed by #6, not here). No new custom element or event. | Pass |
| VII. Public-repository hygiene | Fixtures are synthetic; tests use port 0 and temporary directories created at run time and never printed (the launcher's absolute paths live only there); the server never prints the resolved service path (the core's `ServiceMissing.detail` rule) and the missing-bundle answer names no path; README uses `<project-root>` placeholders. | Pass |
| VIII. Test-first | Every phase starts with failing tests: Rust in `tests/` of `apps/dashboard/server` and `crates/studio-stub`, TypeScript in `apps/dashboard/web/test/`; no phase relies on inline `#[cfg(test)]` modules, so no `tdd-exempt.md` is expected. SC-003 is measured, not asserted by inspection. | Pass |
| IX. Independent review | Class `cross-runtime-contract`; squad and review lenses from `review-plan.mjs`. | Pass |
| X. Signed-off, conventional commits | As always. | Pass |
| Quality gates | New `Gate: dashboard` with plants and a budget in `docs/ci.md`; dormant `dashboard-e2e` with its plant and a reason naming #9 to #14; one plant added to `Gate: rust`; the server's tests join `Gate: rust` within its 5-minute budget; web unit tests join `Gate: unit-tests` through a `test` script (FR-018): the root `test` script is `pnpm -r ... test`, so an `apps/*` package with a `test` script joins that gate, which the README's `Gate: unit-tests` row on `main` describes (`pnpm -r --no-bail --workspace-concurrency=1 test`); 016 (#20) is not a prerequisite (operator decision G3 a). | Pass |

Re-check after Phase 1: the contracts add one host-owned path (`/__studio/status`) and two response headers
(`X-Studio-Dashboard`, `X-Studio-Generation`); both are on the dashboard's own origin, never forwarded and never relayed
from upstream (response header allowlist, D-04). The squad round 1 fixes add a request rule (`Sec-Fetch-Site`), a
feature-gated seam and a seventh degraded cause; no principle changes its result.

## Dependencies and landing order

- **014 (`specs/014-story-test-ts-suites`) and op 034 (#225)** (operator decision T1, relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck on 2026-12-22; operator decision G1 a, gate drift-main): 014 is on `main`; op 034,
  the 014 follow-up op that adds the `apps/*` vitest suites, is not yet, and phase 1 waits for it. 014 makes
  `story-test.sh` run vitest suites selected by changed paths under the 0/1/2 exit contract; op 034 adds the dashboard
  web suite. TypeScript red and green evidence comes from that suite through `red.sh` and `tdd-check.sh`; task T001
  checks op 034's rules (scaffold-added modules on base, test helpers as test files, the integration leg and the
  dormant e2e spec; an owner for `apps/dashboard/fixtures/*.json` that selects both `cargo` and the dashboard web
  suite; zero integration tests not exit 2, which mission-shell's model maps to 2; `test/integration/launcher.ts`
  matched by `test_pathspec`) and stops for the operator if they differ.
- **005 (PR #95)**: names. **006 (PR #91)**, on `main`: `classify`/`RouteMatch` (path filter, FR-005; an unsafe target
  is `RouteMatch::NoMatch` because `classify` applies the pass-through's own check first), `SupervisorPanicked`
  (FR-009 panic row), `Actual::PinUnreadable` (FR-009 pin-unreadable row: the core reports an unreadable pin as a
  contract mismatch with `Actual::PinUnreadable`, `crates/studio-core/src/facade.rs`). The relay compares
  `CoreStatus.generation`, the only generation the server reads (it never reads `ServiceEndpoint::generation()`, which
  is 0 for a `loopback` endpoint).
- **016 (#20)**: not a prerequisite (operator decision G3 a, gate drift-main). The server has no compile-time
  dependency on the bundle (D-08), so it builds and tests in `Gate: rust` whichever option 016 takes, and nothing here
  depends on that option. Phase 7 adds the dashboard web package to the README `Gate: unit-tests` row as it is on
  `main` (FR-018).
- **009 (PR #68)**, on `main`: the entry reads `routeChanged`'s `replace` flag (`routeChanged(route, change?: {
  replace })`), together with the synchronous-call rule (FR-015, D-15).
- **#102 (retry control, deferred by the operator)**: the dashboard never calls `retry()` and offers no retry control
  in this mission (spec Assumptions). A degraded (stopped) core recovers by restarting the dashboard, and the copy
  says so (FR-009 table, `contracts/degraded-copy.md`); the core's own restarts within its policy recover with no
  control. #102 adds a control later.
- **#9 to #14 (mission-ui to Ocelle)**: `packages/mission-ui` still imports `@spec-kitty/*`, so the bundle that
  registers its elements cannot build yet (research D-17). Operator decision F-1, option A: the bundle build and the
  Playwright run are the dormant gate `dashboard-e2e` (`gates/dormant.json`, `gates/plants/dashboard-e2e/`) until
  those imports are gone; everything else runs now. SC-001's browser run, SC-006's rendered banner and US5-1's "serves
  the shell" are recorded as not run until then.
- **#15**: final CSP content, fonts, tokens, themes. This mission sends a baseline CSP (D-04) and sets the one
  `data-theme` value (D-19) that #15 refines.
- **#22**: real-service wiring; nothing here fetches or installs the service.

## Project Structure

### Documentation (this feature)

```text
specs/017-dashboard-host/
├── plan.md              # this file
├── research.md          # Phase 0: decisions D-01 to D-20
├── data-model.md        # Phase 1: config, server state, status pump and message, shared stream, adapter state, host
├── quickstart.md        # Phase 1: run and validate
├── contracts/
│   ├── proxy-adapter.md # request rules, local answers, degraded marker, forwarding, /events relay, stream outcomes, fixtures
│   ├── status-stream.md # /__studio/status messages and adapter rules
│   └── degraded-copy.md # the seven banner texts (FR-009 table)
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
apps/dashboard/
├── server/                          # crate studio-dashboard (Rust)
│   ├── Cargo.toml                   # deps as above; [features] test-seams; self dev-dependency with test-seams
│   ├── src/
│   │   ├── main.rs                  # argument parsing → Config → serve(config, signals); exit codes (D-02, D-20)
│   │   ├── lib.rs                   # pub fn serve(config, shutdown); serve_with_seams under test-seams (D-16)
│   │   ├── config.rs                # --project-root, --port, --web-root; ReadLimits, header timeout; unknown options refused
│   │   ├── bind.rs                  # loopback-only bind step (FR-002)
│   │   ├── serve.rs                 # accept loop, hyper http1::Builder with timer and header_read_timeout (D-20)
│   │   ├── guard.rs                 # Host allowlist, Origin check, Sec-Fetch-Site rule, method rule (FR-003–FR-005)
│   │   ├── route.rs                 # bundle | status | read | stream | no-match (classify; unsafe is NoMatch)
│   │   ├── proxy.rs                 # reads: forward(), header allowlist, body cap, deadline (FR-006, FR-007)
│   │   ├── events.rs                # /events relay: boundaries, keep-alive, frame cap, generation, disconnect (FR-008)
│   │   ├── status.rs                # status pump, HostStatus → StatusMessage; /__studio/status (FR-021)
│   │   ├── degraded.rs              # local 503 answers with marker and generation (FR-009)
│   │   ├── bundle.rs                # path resolver, static files from --web-root, missing-bundle answer (D-08)
│   │   ├── shutdown.rs              # signal futures per OS, ordered shutdown (D-20)
│   │   └── seams.rs                 # Platform, CoreSource::Real; test-seams only: Seams, ScriptedCore, CoreSource::Scripted (D-16)
│   └── tests/                       # Rust integration tests (in-process studio-stub or fake upstream + server on port 0)
│       ├── common/mod.rs            # start helpers, scripted core, fake upstream, temporary bundle directory
│       ├── fixtures.rs  security.rs  forwarding.rs  limits.rs  cli.rs  serve.rs
│       └── status.rs  events.rs  shutdown.rs
├── web/                             # package @ocelle/studio-dashboard-web (TypeScript)
│   ├── package.json                 # scripts: build, typecheck, test, test:integration, e2e
│   ├── tsconfig.json  vite.config.ts  vitest.config.ts  vitest.integration.config.ts  playwright.config.ts
│   ├── index.html                   # lang, title, linked stylesheet and module script only (no inline script/style)
│   ├── src/
│   │   ├── main.ts                  # imports the real modules and calls start()
│   │   ├── start.ts                 # start(deps): theme, register elements, mount, routing, copy (D-12, D-15, D-19)
│   │   ├── routing.ts               # hash route read/write, replace/push/skip rules (FR-015, D-15)
│   │   ├── copy.ts                  # cause → ShellCopyOverrides (contracts/degraded-copy.md)
│   │   ├── host.ts                  # ShellHost: routeChanged, openExternalLink, copyText, onWindowRefocus (D-19)
│   │   ├── layout.css               # mount container layout only
│   │   └── adapter/
│   │       ├── client.ts            # createHttpClient(): MissionStatusClient
│   │       ├── routes.ts            # route table from contracts/fixtures/mission-status.routes.json, encoding (D-13)
│   │       ├── reads.ts             # fetch → Result (FR-011)
│   │       ├── sse.ts               # byte-fed SSE frame parser (FR-012)
│   │       ├── streams.ts           # shared stream per missionId, stream outcomes, join rule, resync (FR-013)
│   │       ├── backoff.ts           # bounded backoff with jitter (D-06)
│   │       ├── status.ts            # /__studio/status client (FR-014, FR-021)
│   │       └── connection.ts        # connection-state reducer (FR-014)
│   └── test/
│       ├── unit/                    # vitest, Node environment, fake fetch, fake window/history/navigator
│       ├── integration/             # vitest against real binaries via launcher.ts
│       └── e2e/                     # Playwright, Chromium (dormant gate dashboard-e2e)
└── fixtures/                        # six shared proxy-adapter fixtures (FR-016), read by Rust and TS tests

crates/studio-stub/src/{lib.rs,main.rs}  # + counter, gauge, --stream-capacity, --send-log, last-request query (D-10)
crates/studio-stub/tests/{stats.rs,send_log.rs,last_request_query.rs}
.github/workflows/ci.yml                 # + Gate: dashboard job, proof-leg matrix entry with Rust toolchain, all.needs
gates/plants/dashboard/                  # plants proving Gate: dashboard fails (adapter id carry-over, relay hold)
gates/plants/dashboard-e2e/              # plant of the dormant dashboard-e2e gate
gates/plants/rust/plant.json             # + the upstream Origin plant caught by tests/security.rs
gates/dormant.json                       # + dashboard-e2e with its reason (#9-#14)
kitty-specs/storybook-scaffold-01M3SYDA/contracts/gate-proof-record.schema.json  # gate enum + dashboard, dashboard-e2e
.gitignore, eslint.config.mjs            # + apps/dashboard/web/dist/
docs/ci.md, README.md                    # gates, budgets, re-activation step, run instructions, platform limits
pnpm-lock.yaml                           # + the new workspace package's importer entry
```

**Structure Decision**: the placeholder `apps/dashboard/server` becomes the server crate; a sibling
`apps/dashboard/web` holds the TypeScript package, so path routing (#52) can send `apps/dashboard/server/**` and
`crates/**` to a Rust implementer and `apps/dashboard/web/**` elsewhere. `apps/dashboard/fixtures/` is shared and has
no code.

## Phases (for tasks)

In implementation order. Rust and TypeScript work are in separate phases where practical; a contract change keeps
both sides' fixture tests in one phase. Every phase starts with its red tests.

1. **Contract fixtures and both wire-format tests** (Rust and TypeScript). Prerequisites: none. Adds
   `apps/dashboard/fixtures/{local-answers,status-messages,read-outcomes,stream-outcomes,sse-frames,join-rule}.json`,
   `apps/dashboard/server/tests/fixtures.rs`, `apps/dashboard/server/src/lib.rs`, `apps/dashboard/web/package.json`,
   `apps/dashboard/web/tsconfig.json`, `apps/dashboard/web/vitest.config.ts`,
   `apps/dashboard/web/test/unit/fixtures.test.ts`; modifies the root `Cargo.toml` (`http`, `bytes` workspace pins),
   `Cargo.lock` (the `studio-dashboard` dependency list only), `apps/dashboard/server/Cargo.toml` (dependencies,
   `test-seams` feature, self dev-dependency), `apps/dashboard/server/src/main.rs` (only if needed to compile),
   `.gitignore` and `eslint.config.mjs` (`apps/dashboard/web/dist/`), `pnpm-workspace.yaml` (the entry
   `apps/dashboard/web`: `apps/*` does not match it, and op 034's dashboard web suite runs only a listed workspace
   member), `pnpm-lock.yaml`. A scaffold adds the manifests,
   configs and the six fixture files as empty arrays first. Red: both fixture readers' shape tests, one per fixture
   file (parses as an array, unique names, the fields of D-13, the required cases by name), failing on the scaffold's
   empty files and green in this phase. The behaviour each fixture pins is asserted against it in the phase that
   builds it (local answers: 3; status messages and SSE frames through `FrameReader`: 4; the TypeScript side of all
   six: 5).
2. **Stub additions** (Rust, `crates/studio-stub`). Prerequisites: none. Modifies `crates/studio-stub/src/lib.rs`
   (a separate `Additions` struct and `app_with`, leaving `Options` and `app` unchanged so the `Options` struct
   literals in `crates/studio-stub/tests/common/mod.rs` and `crates/studio-core/tests/common/mod.rs` keep compiling),
   `crates/studio-stub/src/main.rs`; adds `crates/studio-stub/tests/stats.rs` (request counter including
   guard-refused requests, open-stream gauge decremented on body drop, `--stream-capacity` answering `503
   stream_capacity_reached`), `crates/studio-stub/tests/send_log.rs`, `crates/studio-stub/tests/last_request_query.rs`
   (with `Additions.record_query` the `/__stub/last-request` entry carries the raw `query`, or `null`; without it the
   entry is unchanged, so `crates/studio-stub/tests/guard.rs` is untouched). Red: those three files.
3. **Server: request rules, reads, seams, serve loop** (Rust, `apps/dashboard/server`). Prerequisites: 1, 2. Modifies
   `src/main.rs`, `src/lib.rs`; adds `src/config.rs`, `src/bind.rs`, `src/serve.rs`, `src/guard.rs`, `src/route.rs`,
   `src/proxy.rs`, `src/degraded.rs`, `src/bundle.rs`, `src/seams.rs`, `tests/common/mod.rs`, `tests/security.rs` (Host,
   Origin, `Sec-Fetch-Site`, method, unsafe target, bundle resolver; stub request counter unchanged on every refusal),
   `tests/forwarding.rs` (stub's `200` body and `last-request` path and query match before the header check; the query
   through phase 2's `Additions.record_query`, which `tests/common/mod.rs` sets), `tests/limits.rs` (each D-05 read
   branch against a fake upstream), `tests/cli.rs` (bind, unknown options, `--help`, project root exits 2, port in use
   exits 1), `tests/serve.rs` (partial header closed). Red: those files and the `local-answers.json` test of
   `tests/fixtures.rs`.
4. **Server: status stream, events relay, shutdown** (Rust, `apps/dashboard/server`). Prerequisites: 3. Modifies
   `src/lib.rs`, `src/main.rs`; adds `src/status.rs`, `src/events.rs`, `src/shutdown.rs`, `tests/status.rs` (mapping
   rows incl. macOS, pin-unreadable and panic via the scripted core; more than 64 transitions; pump end),
   `tests/events.rs` (boundaries and keep-alive, `relay` cases, 1 MiB cap, disconnect bound against the stub's gauge
   with `--heartbeat-ms 100`, `relay_ends_on_generation_change`), `tests/shutdown.rs` (both streams end, `state:
   null`, `serve` returns within the deadline). Red: those files and the `status-messages.json` and `sse-frames.json`
   (`FrameReader`) tests of `tests/fixtures.rs`.
5. **Adapter** (TypeScript, `apps/dashboard/web/src/adapter`). Prerequisites: 1. Adds `src/adapter/client.ts`,
   `routes.ts`, `reads.ts`, `sse.ts`, `streams.ts`, `backoff.ts`, `status.ts`, `connection.ts` and
   `test/unit/routes.test.ts`, `reads.test.ts`, `sse.test.ts`, `streams.test.ts` (sharing, join rule, outcomes,
   generation races, one `resync` per reconnect), `backoff.test.ts` (fake timers, mocked `Math.random`),
   `status.test.ts`, `connection.test.ts`. Red: those files and the remaining cases of `fixtures.test.ts`.
6. **Web entry, host and bundle sources** (TypeScript, `apps/dashboard/web`). Prerequisites: 5. Adds `src/start.ts`,
   `src/main.ts`, `src/routing.ts`, `src/copy.ts`, `src/host.ts`, `src/layout.css`, `index.html`, `vite.config.ts`,
   `test/unit/entry.test.ts` (registration before mount, `mode: 'dashboard'`, theme, `setCopy` before the reducer
   with the exact strings), `test/unit/routing.test.ts`, `test/unit/copy.test.ts` (seven causes and `null`),
   `test/unit/host.test.ts` (scheme re-check, `window.open` arguments, own window never navigated, no confirm step;
   D-19), and `apps/dashboard/web/vitest.integration.config.ts` (in the scaffold, so it is on phase 7's base when
   `tdd-check` runs phase 7's integration tests there). Red: those four test files. `vite build` is not run here
   (dormant, D-17); `typecheck` is.
7. **Integration, end-to-end, CI and docs**. Prerequisites: 4, 6. Adds
   `apps/dashboard/web/test/integration/launcher.ts`, `latency.test.ts`, `streams.test.ts` (SC-004: N = 10, K = 3,
   differing cursors), `recovery.test.ts` (SC-005, US4-4, US4-7), `degraded.test.ts` (the four real-condition rows of
   D-16), `shutdown.test.ts` (SC-007), `apps/dashboard/web/playwright.config.ts`,
   `apps/dashboard/web/test/e2e/dashboard.spec.ts`, `gates/plants/dashboard/plant.json`,
   `gates/plants/dashboard-e2e/plant.json`; modifies `scripts/gate-proof/gate-proof.test.mjs` (the pinned gate set),
   `.github/workflows/ci.yml`, `gates/plants/rust/plant.json`,
   `gates/dormant.json`, `kitty-specs/storybook-scaffold-01M3SYDA/contracts/gate-proof-record.schema.json`,
   `docs/ci.md` (Gate: dashboard, budgets, the rust leg re-measured, `dashboard-e2e`, the `unit-tests` re-activation
   step of D-14), `README.md` (FR-019: running against the stub and a service, options, loopback-only rule, platform
   limits, the missing-bundle answer until #9 to #14, one checkout for server and bundle). Red: the pinned gate set of
   `scripts/gate-proof/gate-proof.test.mjs` (`dashboard` among the active plant directories, `dashboard-e2e` among the
   dormant gates; `node` suite), committed alone before the CI wiring, plants, dormant entry and schema enum that make
   it pass; no assertion is removed. No scaffold: the red test needs no new signature. The integration tests run
   against the phase 4 and 6 builds and are recorded as acceptance tests in the phase notes, not as red evidence. The
   e2e is written but runs only in the dormant gate; no vitest config collects it and the package typecheck alone
   covers it.

## Complexity Tracking

No constitution violation to justify. Additions beyond the issue: the host status stream (`/__studio/status`), an
approved design call of the spec (FR-021), costing one browser connection (D-07); the `Sec-Fetch-Site` rule, the
seventh degraded cause and the host members, each an operator decision of squad round 1.
