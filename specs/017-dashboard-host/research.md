# Research: Dashboard host (017)

Decisions D-01 to D-17. Each: decision, rationale, alternatives considered. Facts about the core and the stub are from
the code on `main` (pre-005 paths `crates/kitty-core`, `crates/kitty-stub`, named here by their post-005 names) and
from mission 006's `contracts/rust-api.md` (PR #91).

## D-01 Proxy: hand-rolled on axum/hyper through `forward()`

**Decision**: the server routes each request itself and calls `studio_core::ContractClient::forward(path_and_query,
accept)` (through the `Core`'s ready endpoint) for reads and `/api/v1/events`. No reverse-proxy crate. The upstream
request is built by `forward()` alone: `Host: 127.0.0.1:<service port>` plus the browser's `Accept` (or the route's
default `Accept` when the browser sent none). No other browser header is read for forwarding.

**Rationale**: `forward()` already enforces the upstream rules #21 states (exact Host, `Accept` only, refuses unsafe
targets, no body cap). A proxy library copies headers by default and must then be stripped (`axum-reverse-proxy` adds
`X-Forwarded-Host`, #21), which turns a safe default into a denylist. One code path for reads and the stream keeps the
upstream header set provable by one test against `/__stub/last-request`.

**Alternatives**: `axum-reverse-proxy` or `hyper-reverse-proxy` plus header stripping (rejected: denylist, new
dependency, 14-day age gate, adds headers); a generic `tower` proxy layer (same problem).

## D-02 Loopback bind and the command line

**Decision**: `bind.rs` exposes `bind_loopback(addr: SocketAddr) -> Result<TcpListener, BindError>`, which refuses
every address whose IP is not `127.0.0.1` with `BindError::NotLoopback` before calling `bind`. `main` always passes
`127.0.0.1:<port>`. The command line accepts exactly `--project-root <dir>`, `--port <n>` (default `6280`; `0` picks a
free port, used by tests), `--web-root <dir>` and `--help`; anything else (including `--host`, `--bind`, `--address`)
exits 2 as an unknown option. No environment variable is read for the address. The #21 "non-loopback bind is refused"
test calls `bind_loopback` with `0.0.0.0`, `::1`, `127.0.0.2` and a LAN-form address, and a CLI test passes `--host`.

**Rationale**: FR-002; a test can drive the refusing step without the CLI growing an address option.

**Alternatives**: an `--address` flag that only accepts loopback (rejected: an option that exists invites widening);
binding `localhost` (rejected: may resolve to `::1`; the bind is IPv4).

## D-03 Request rules, order and local answers

**Decision**: one `guard` layer runs first on every request, in this order, and answers locally:

1. **Host**: exactly one `Host` header equal (host name ASCII-case-insensitive, port exact) to `127.0.0.1:<port>` or
   `localhost:<port>` where `<port>` is the bound port. Otherwise `403`.
2. **Origin**: if one or more `Origin` headers are present, exactly one, equal (same comparison) to
   `http://127.0.0.1:<port>` or `http://localhost:<port>`. Otherwise `403`. `null` and `file://` are refused.
3. **Route** (`route.rs`), by path: `/__studio/status` → status; under `/api/v1/` → `classify(path_and_query)`:
   `Read` → read, `Stream` → stream, `NoMatch` → `404`; any target `forward()` would refuse (the same safe-target
   predicate, exported by 006 through `classify` returning `NoMatch`) → `404`; anything else → bundle file or `404`.
4. **Method**: `GET` only on every route, else `405` with `Allow: GET`. **`HEAD` is not kept** (D-03a).

Every local answer carries `X-Studio-Dashboard: <kind>` (`refused`, `degraded`, `not-found`) and
`Content-Type: application/problem+json` with `{ "type": "urn:studio:dashboard:<kind>", "status": n, "title": "..." }`.
The exact bodies are in `contracts/proxy-adapter.md`.

**D-03a HEAD**: not supported (405). The adapter never sends it; supporting it would need a separate upstream rule
(the service's `HEAD` behaviour is not in the contract) for no user value.

**Rationale**: FR-003 to FR-005; the marker header lets the adapter tell a host answer from a contract refusal with
the same status (the contract declares 404 and 500 refusals; a host 404 must not be read as a contract refusal).

**Alternatives**: answering host refusals with plain text (rejected: the adapter could not distinguish them reliably);
using status 421 for a Host mismatch (rejected: #21 and the stub use 403).

## D-04 Response headers

**Decision**: forwarded responses relay the upstream status and only these headers: `Content-Type`,
`Content-Length` (reads only), `Cache-Control` (reads; `/events` always gets `no-cache`). Every response from the
server (forwarded or local, bundle included) also gets `X-Content-Type-Options: nosniff`,
`Referrer-Policy: no-referrer`, `Cross-Origin-Resource-Policy: same-origin`. Bundle HTML gets the baseline CSP
`default-src 'self'; connect-src 'self'; img-src 'self' data:; style-src 'self'; object-src 'none'; base-uri 'none';
frame-ancestors 'none'; form-action 'none'`, which #15 refines (fonts, tokens). `X-Studio-Dashboard` is never relayed
from upstream (it is not on the allowlist).

**Rationale**: FR-006 asks for an allowlist; the security headers cost nothing and close framing and sniffing. The
CSP baseline is conservative and same-origin, matching the proxy's model.

**Alternatives**: relaying all upstream headers except hop-by-hop (rejected: denylist); no CSP until #15 (rejected:
the bundle would ship with none).

## D-05 Read limits and the `/events` relay

**Decision**: reads: body cap **16 MiB** (equal to the core's `BODY_CAP`), whole-response deadline **30 s** from the
request (the core's `read_timeout` bounds only connect and head). On either, the server ends the response: if no byte
was sent yet it answers `504`/`502` with the `transport` marker (`X-Studio-Dashboard: transport`); if the body has
started, it aborts the connection so the browser's body read fails. Either way the adapter resolves
`unavailable: 'transport'`.

`/events`: the response streams the upstream body chunk by chunk (no buffering layer, no compression layer anywhere in
the router, `Cache-Control: no-cache`, `Content-Type: text/event-stream`, `X-Accel-Buffering: no`), no deadline. The
relay task owns the upstream connection and polls the downstream sender; when the browser disconnects, the next send
fails or the hyper connection reports closed, and the task drops the upstream response. Because a quiet stream has no
send to fail on, the relay also sends its own SSE comment `: keep-alive` every **1 s** while the upstream is silent,
so a disconnect is detected within the bound **2 s** (FR-008). A stream is opened only on the generation current when
the request arrived; if the core's generation moves on (restart on a new port), the relay ends the response (the
adapter reconnects with one `resync`).

**Rationale**: FR-007, FR-008; matching the core's cap avoids a second, different limit; the 1 s comment is the only
portable way to notice a closed socket on an idle HTTP/1.1 response.

**Alternatives**: no keep-alive (rejected: close detection would wait for the upstream heartbeat, unbounded by us);
a smaller body cap (rejected: artifact content may be large; the core already accepts 16 MiB).

## D-06 Adapter reconnect and backoff

**Decision**: one policy for shared streams and the status stream: first retry after **250 ms**, doubling to a cap of
**10 s**, with full jitter (uniform in `[0, delay]`), reset after a connection has stayed open **30 s** or delivered an
event. A `refused` stream never retries. While the status stream reports the core not ready (degraded, starting,
backing off), shared streams do not retry on their own: they wait for a `connected` status and then reconnect at once
(FR-009 last paragraph). `503 stream_capacity_reached` and unreachable upstream use the backoff.

**Rationale**: FR-013, US3-5; bounded, standard, avoids thundering herd after a service restart.

**Alternatives**: fixed interval (rejected: hammers a crashing service); the browser's `EventSource` retry (excluded by
FR-012).

## D-07 Scope sharing and the connection budget

**Decision**: `streams.ts` keys shared streams by `missionId ?? ''`. The first listener's cursor starts the stream;
the stream tracks `lastCursor` (or the start cursor before any event). A joining listener whose cursor is absent or
equal to `lastCursor` gets later events only; any other cursor first gets one `resync`. Unsubscribing the last listener
aborts the `fetch` (closing the upstream stream through D-05). Budget: K shared streams + 1 status stream; with the
browser's ~6 HTTP/1.1 connections per origin, K ≤ 3 leaves two for reads. The shell opens at most two scopes today
(one unscoped, one mission); SC-004 tests K = 3.

**Rationale**: FR-013, FR-021, SC-004.

**Alternatives**: HTTP/2 on loopback (rejected: browsers require TLS for HTTP/2); one multiplexed stream for all scopes
(rejected: the contract's stream is per scope, and resume is per mission).

## D-08 Bundle: built by Vite, served from a run-time directory

**Decision**: `apps/dashboard/web` builds with Vite (`vite build` → `apps/dashboard/web/dist`, gitignored). The
server serves files from `--web-root <dir>` (default: the directory `web` next to the executable), with an exact
extension → content-type table, no directory listing, no path above the root (the request path is normalised and
checked component by component), and `index.html` for `/`. Missing `--web-root` directory: the server starts and
answers `/` with a local `404` page explaining how to build the bundle (the API and status stream still work, so the
Rust tests need no bundle).

**Rationale**: `Gate: rust` stays pnpm-free (#20's constraint, inherited through 016): nothing in the crate needs the
bundle at compile time. Tests of the security rules use a tiny bundle directory created in a temporary directory.

**Alternatives**: embedding the bundle with `include_dir!`/`rust-embed` (rejected: compile-time dependency on a Vite
build, a new crate, and the `Gate: rust` problem 016 is solving for Tauri); a `build.rs` placeholder (rejected: same
coupling, no benefit while the dashboard is run from a checkout).

## D-09 Default port and opening a browser

**Decision**: default port **6280** (not in common dev-server ranges: Vite 5173, Storybook 6006); `--port 0` for an OS
choice. The server prints exactly one line `studio-dashboard: http://127.0.0.1:<port>/` once listening (no project
path). It does **not** open a browser: it is headless (#21), and opening one from a server process differs per OS and
per session type. The README documents both.

**Rationale**: spec Assumptions leave these to the plan; a fixed default keeps the URL stable across restarts (US4-4).

**Alternatives**: an `--open` flag (deferred: no requirement; can come with #70); ephemeral default (rejected: URL
changes every start).

## D-10 First-event latency (SC-003): harness and tolerance

**Decision**: `studio-stub` gains a send log: an option `--send-log` (off by default) that records, for each stream
response, the wall-clock time (`SystemTime`, ms since the Unix epoch) at which its first frame was written to the
body, readable at `GET /__stub/sent` as `{ "streams": [{ "seq": n, "firstFrameAtMs": t }] }` (no request values).
The integration test (`test/integration/latency.test.ts`, Node) starts `studio-stub --send-log --time-scale 0` and
`studio-dashboard` on port 0, then 20 times: creates a fresh HTTP adapter, subscribes to a mission scope, records
`Date.now()` when the first `Change` arrives, closes it, reads the stub's log entry for that stream, and takes the
difference. Pass: median ≤ **100 ms** and every sample ≤ **500 ms**. Both processes run on one machine, so the two
wall clocks are the same clock.

The per-sample tolerance of 500 ms: GitHub-hosted ubuntu runners show scheduler and GC pauses of a few hundred ms under
load; a 5× margin over the target keeps a real buffering bug (which delays by the upstream heartbeat, seconds) failing
while a single pause does not. The median carries the 100 ms requirement.

**Rationale**: SC-003 measures "at the adapter", which a Rust-only test cannot do; Node 22's `fetch` streams bodies
like the browser, and the adapter code under test is the same module. FR-017 allows a stub change where a test needs
one.

**Alternatives**: measuring in Playwright (rejected: browser start and page timing add noise; kept for SC-001 only);
timestamps embedded in fixture data (rejected: changes the contract fixtures); a Rust in-process test (rejected: does
not reach the adapter).

## D-11 Status-stream reconnect (spec check 2, SPEC-2-01)

**Decision**: the adapter's status-stream client reconnects under the same bounded backoff as D-06 whenever the
stream ends or fails after first contact. While it is lost, `connection.state` is `reconnecting` (unless the last
status was degraded, which keeps the degraded state, FR-014). The first status message after a reconnect replaces the
adapter's view entirely and sets the state as FR-014 says (a ready core → `connected`), and if the core's generation
changed meanwhile, every open shared stream is reconnected with one `resync`.

**Rationale**: FR-014 implies it and US4-4 (recovery without reload after a dashboard restart on the same port)
depends on it.

**Alternatives**: no reconnect, page reload required (rejected: US4-4).

## D-12 Copy before state (spec check 2, SPEC-2-02)

**Decision**: the web entry is the only consumer of status messages for copy. For each status message it calls
`shell.setCopy(copyFor(message))` **synchronously before** it forwards the message's state to the adapter's
connection reducer, in the same task. `copyFor` is a pure function of `(cause, macos)` (`contracts/degraded-copy.md`).
The adapter exposes `onStatus(listener)` for this ordering; the reducer runs after the listeners. SC-006 tests assert
the banner text in the same frame the state appears (no settling wait).

**Rationale**: avoids a flash of the default banner and a timing-dependent SC-006.

**Alternatives**: setting copy for every cause once at mount (rejected: the macOS copy depends on the cause and the
host, and `setCopy` takes one text per degraded kind).

## D-13 Shared fixtures (constitution III)

**Decision**: `apps/dashboard/fixtures/` holds JSON files, each an array of cases:

- `local-answers.json`: request (method, path, headers) → expected status, marker kind and problem body;
- `status-messages.json`: core status (state, degraded cause, macOS) → serialized status message;
- `read-outcomes.json`: response (status, content type, marker, body) → adapter `Result`;
- `sse-frames.json`: byte chunks → expected `Change` sequence and stream action (continue, end-and-reconnect);
- `join-rule.json`: shared-stream state + joining cursor → delivered items.

A Rust test (`tests/fixtures.rs`) checks the server's side of the first two (it produces exactly those answers and
messages); a TypeScript test (`test/unit/fixtures.test.ts`) checks the adapter's side of all five. A field changed on
one side only fails one of them.

**Rationale**: FR-016; one source both runtimes read.

## D-14 CI: `Gate: dashboard`, unit-tests and budgets

**Decision**: a new gate job `dashboard` ("Gate: dashboard", ubuntu-24.04, timeout **8 min**): checkout, pinned Rust
toolchain, `cargo build --locked -p studio-dashboard -p studio-stub`, the repository's node action with install,
`pnpm --filter @ocelle/studio-dashboard-web build`, Playwright Chromium install (the version pinned in the lockfile),
then one `id: gate` step: `pnpm --filter @ocelle/studio-dashboard-web test && pnpm --filter
@ocelle/studio-dashboard-web test:integration && pnpm --filter @ocelle/studio-dashboard-web e2e`. It joins the proof
matrix with a plant (`gates/plants/dashboard/plant.json`: an overlay that makes the proxy relay `Origin` upstream, so
the header test fails), and `all` needs it. No Rust target cache and no pnpm store cache (docs/ci.md policy). The
budget and measured time go into `docs/ci.md`.

The web package's `test` script (unit tests) also makes it a member of `Gate: unit-tests` when that gate returns from
`gates/dormant.json`; until then `Gate: dashboard` runs it (so it is never dead coverage). The README note from 016
gains this package. The server crate's tests run in `Gate: rust` (`cargo test --workspace`); the bundle is not needed
there (D-08).

**Rationale**: FR-017, FR-018; binaries plus Node plus a browser do not fit the pnpm-free rust gate.

**Alternatives**: adding the e2e to `Gate: mission-shell` (rejected: unrelated gate, budget); a separate gate per test
kind (rejected: three cold installs).

## D-15 Routing in the web entry

**Decision**: hash routing (`#/missions/...`). The entry keeps `currentRoute`. On `routeChanged(route, change?)`: if
`route === currentRoute` do nothing; else if it fires while the entry is inside `mount`, `setRoute` or `setClient` (a
re-entrancy flag) or `change?.replace === true` (009), `history.replaceState`; else `history.pushState`. On
`hashchange`/`popstate` the entry calls `shell.setRoute(parsed)` with the flag set.

**Rationale**: FR-015, #21 shell notes.

## D-16 Test seams

**Decision**: `studio_dashboard::serve(config, seams)` takes `Seams { platform: Platform, core: CoreSource }`.
`Platform { macos: bool }` defaults to `cfg!(target_os = "macos")`; tests set `macos: true` (FR-015 macOS row).
`CoreSource::Real` starts a `studio_core::Core`; `CoreSource::Scripted(Vec<CoreStatus>)` (`#[doc(hidden)]`, reachable
only from Rust tests; `main` always passes `Real` and no option or variable selects it) publishes a fixed sequence, used for `Stopped` + `SupervisorPanicked` (FR-009 panic row, SC-006) since a real supervisor panic
cannot be provoked from outside. The integration tests in `test/integration` start the binary built with the feature
off and cover the other five rows with real conditions (no binary, a non-executable file, a crashing binary, a
mismatching contract via the stub's `--openapi`).

**Rationale**: SC-006 names seams for the panic and macOS rows.

**Alternatives**: an environment variable to inject a panic in release builds (rejected: a production fault switch).

## D-17 mission-ui's remaining `@spec-kitty/*` imports

**Finding**: `packages/mission-ui/src` still imports `@spec-kitty/*` (28 imports in 10 element files) until #9 to #14
move each screen to Ocelle; `gates/dormant.json` keeps `unit-tests`, `storybook-build` and `visual` dormant for this
reason. The dashboard entry must register the `mission-ui` elements (FR-015), so `vite build` of the bundle, and the
Playwright run that needs it, cannot pass until those imports are gone. Mission 016's webview bundle has the same
dependency.

**Decision (proposed; operator fork F-1 in the plan report)**: build and test everything that does not need the
`mission-ui` bundle now (server, adapter, Node integration incl. SC-003, SC-004 to SC-007 against the real binaries),
and keep the bundle build and the Playwright test as a dormant part of `Gate: dashboard`: the `e2e` and `build` steps
are written, listed in `gates/dormant.json` as `dashboard-e2e` with the reason "mission-ui still imports @spec-kitty/*
until #9-#14", and re-activated by the rule in `docs/ci.md` ("Dormant gates"). SC-001's browser run is then recorded
as not run until re-activation; the nine reads and five `Change` kinds are shown through the adapter in Node meanwhile.

**Alternatives**: wait for #9 to #14 before phases 5 and 6 (delays the host); register only the elements that build
(rejected: the shell needs all of them; a partial bundle is not the product).
