# Research: Dashboard host (017)

Decisions D-01 to D-20. Each: decision, rationale, alternatives considered. Facts about the core and the stub are from
the code on `main` (pre-005 paths `crates/kitty-core`, `crates/kitty-stub`, named here by their post-005 names) and
from mission 006's `contracts/rust-api.md` (PR #91, branch `claude/w1-design-rust-006-core`).

## D-01 Proxy: hand-rolled on axum/hyper through `forward()`

**Decision**: the server routes each request itself and calls `studio_core::ContractClient::forward(path_and_query,
accept)` (through the ready endpoint held in `ServerState`, data-model) for reads and `/api/v1/events`. No
reverse-proxy crate. The upstream request is built by `forward()` alone: `Host: 127.0.0.1:<service port>` plus the
browser's `Accept` (or the route's default `Accept` when the browser sent none). No other browser header is read for
forwarding. `forward()` returns `Response<Incoming>`; the dashboard does not use the core's parsed `ChangeStream`.

**Rationale**: `forward()` already enforces the upstream rules #21 states (exact Host, `Accept` only, refuses unsafe
targets, no body cap). A proxy library copies headers by default and must then be stripped (`axum-reverse-proxy` adds
`X-Forwarded-Host`, #21), which turns a safe default into a denylist. One code path for reads and the stream keeps the
upstream header set provable by one test against `/__stub/last-request`.

**Alternatives**: `axum-reverse-proxy` or `hyper-reverse-proxy` plus header stripping (rejected: denylist, new
dependency, 14-day age gate, adds headers); a generic `tower` proxy layer (same problem).

**No new crate** (clarification after the tasks analysis, finding I2; not a design change): "no new crate" means
`Cargo.lock` gains no package entry, so error types are hand-written (no `thiserror`), `http` and `bytes` may be direct
dependencies only as exact `[workspace.dependencies]` pins of the versions `Cargo.lock` already holds through
`axum`/`hyper`, and `tokio`'s `test-util` feature is enabled only as a dev-dependency feature.

## D-02 Loopback bind, the command line and exit codes

**Decision**: `bind.rs` exposes `bind_loopback(addr: SocketAddr) -> Result<TcpListener, BindError>`, which refuses
every address whose IP is not `127.0.0.1` with `BindError::NotLoopback` before calling `bind`. `main` always passes
`127.0.0.1:<port>`. The command line accepts exactly `--project-root <dir>`, `--port <n>` (default `6280`; `0` picks a
free port, used by tests), `--web-root <dir>` and `--help`; anything else (including `--host`, `--bind`, `--address`)
exits 2 as an unknown option. No environment variable is read for the address, and none selects a test seam (D-16).

Exit codes: `0` after a clean shutdown (D-20); `1` for a run-time failure (port in use, with a message naming the port;
a failed or timed-out core stop); `2` for a usage error (unknown option, missing or non-directory `--project-root`,
with a message naming the option, never the resolved path).

The #21 "non-loopback bind is refused" test (`tests/cli.rs`) calls `bind_loopback` with `0.0.0.0`, `::1`,
`127.0.0.2` and a LAN-form address; the same file runs the built binary with `--host` (exit 2), a project root that
does not exist and one that is a file (exit 2, message names `--project-root`), and a port held by a listener the test
opened (exit 1, message names the port).

**Rationale**: FR-001, FR-002, US5-2; a test can drive the refusing step without the CLI growing an address option.

**Alternatives**: an `--address` flag that only accepts loopback (rejected: an option that exists invites widening);
binding `localhost` (rejected: may resolve to `::1`; the bind is IPv4).

## D-03 Request rules, order and local answers

**Decision**: one `guard` layer runs first on every request, in this order, and answers locally:

1. **Host**: exactly one `Host` header equal (host name ASCII-case-insensitive, port exact) to `127.0.0.1:<port>` or
   `localhost:<port>` where `<port>` is the bound port. Otherwise `403`.
2. **Origin**: if one or more `Origin` headers are present, exactly one, equal (same comparison) to
   `http://127.0.0.1:<port>` or `http://localhost:<port>`. Otherwise `403`. `null` and `file://` are refused.
3. **Fetch metadata** (operator decision K4, option a, PLAN-SECURITY-1-003): if one or more `Sec-Fetch-Site` headers
   are present, exactly one, with the value `same-origin` or `none`; any other value (`same-site`, `cross-site`, an
   unknown value) or more than one header gets `403`, except a top-level navigation (`Sec-Fetch-Mode: navigate` and
   `Sec-Fetch-Dest: document`) whose path class (step 4) is bundle. A request without `Sec-Fetch-Site` passes this
   step (non-browser clients, the Node integration tests, and browsers that send no fetch metadata, which then rely on
   the Origin rule alone). This closes the no-cors subresource `GET` from a foreign page, which carries no Origin and
   the exact loopback Host and could otherwise hold the service's stream slots.
4. **Route** (`route.rs`), by path: `/__studio/status` → status; under `/api/v1/` → `classify(path_and_query)`:
   `Read` → read, `Stream` → stream, `NoMatch` → `404`; any target `forward()` would refuse (the same safe-target
   predicate, exported by 006 through `classify` returning `NoMatch`) → `404`; anything else → bundle (the resolver of
   D-08) or `404`.
5. **Method**: `GET` only on every route, else `405` with `Allow: GET`. **`HEAD` is not kept** (D-03a).

Every local answer carries `X-Studio-Dashboard: <marker>` and `Content-Type: application/problem+json` with
`{ "type": "urn:studio:dashboard:<marker>", "status": n, "title": "..." }`. The markers are the four of
`contracts/proxy-adapter.md` §6, which is the single list: `refused`, `not-found`, `degraded`, `transport`.

**D-03a HEAD**: not supported (405). The adapter never sends it; supporting it would need a separate upstream rule
(the service's `HEAD` behaviour is not in the contract) for no user value.

**Rationale**: FR-003 to FR-005; the marker header lets the adapter tell a host answer from a contract refusal with
the same status (the contract declares 404 and 500 refusals; a host 404 must not be read as a contract refusal).

**Alternatives**: answering host refusals with plain text (rejected: the adapter could not distinguish them reliably);
using status 421 for a Host mismatch (rejected: #21 and the stub use 403); accepting the no-Origin subresource risk
(fork K4 option b, not chosen by the operator).

## D-04 Response headers

**Decision**: forwarded responses relay the upstream status and only these headers: `Content-Type`,
`Content-Length` (reads only), `Cache-Control` (reads; `/events` always gets `no-cache`). Every response from the
server (forwarded or local, bundle and missing-bundle answer included) also gets `X-Content-Type-Options: nosniff`,
`Referrer-Policy: no-referrer`, `Cross-Origin-Resource-Policy: same-origin`. Bundle HTML gets the baseline CSP
`default-src 'self'; connect-src 'self'; img-src 'self' data:; style-src 'self'; object-src 'none'; base-uri 'none';
frame-ancestors 'none'; form-action 'none'`, which #15 refines (fonts, tokens). `index.html` therefore has no inline
`<script>`, no `<style>` element and no `style=` attribute (D-19). `X-Studio-Dashboard` and `X-Studio-Generation`
(D-05) are set only by the dashboard and never relayed from upstream (they are not on the allowlist).

**Rationale**: FR-006 asks for an allowlist; the security headers cost nothing and close framing and sniffing. The
CSP baseline is conservative and same-origin, matching the proxy's model.

**Alternatives**: relaying all upstream headers except hop-by-hop (rejected: denylist); no CSP until #15 (rejected:
the bundle would ship with none).

## D-05 Read limits and the `/events` relay

**Decision**: reads: body cap **16 MiB** (equal to the core's `BODY_CAP`), whole-response deadline **30 s** from the
request (the core's `read_timeout` bounds only connect and head). Both are fields of the library's
`Config::read_limits` (`ReadLimits { body_cap, deadline }`) with these production defaults; `main` always uses the
defaults and the command line has no option for them. On either limit the server ends the response: if no byte of the
body was sent yet it answers `504` (deadline) or `502` (body cap, known from `Content-Length` or reached before the
first byte was relayed) with the `transport` marker; if the body has started, it aborts the connection so the
browser's body read fails. Either way the adapter resolves `unavailable: 'transport'`. `tests/limits.rs` drives each
branch with small limits against a raw fake upstream (a test-owned TCP listener writing hand-made responses: a slow
head, a slow body after some bytes, an oversized `Content-Length`, an oversized chunked body) placed behind the scripted
ready endpoint (D-16).

`/events`: the response streams the upstream body chunk by chunk (no buffering layer, no compression layer anywhere in
the router, `Cache-Control: no-cache`, `Content-Type: text/event-stream`, `X-Accel-Buffering: no`), no deadline. The
response carries `X-Studio-Generation: <n>`, the `CoreStatus.generation` of the ready state the relay was opened on.

- **Frame boundaries**: the relay tracks whether the bytes it has forwarded end at an SSE frame boundary (nothing
  forwarded yet, or the last bytes are a blank line: `\n\n`, `\r\r`, `\r\n\r\n` or mixed line ends as the SSE
  grammar allows). It never inserts bytes elsewhere. If more than **1 MiB** (the core's `FRAME_CAP`) is forwarded
  without reaching a boundary, the relay ends the response (the adapter treats it as a dropped connection).
- **Keep-alive**: while the upstream is silent **and** the forwarded bytes end at a frame boundary, the relay writes
  `: keep-alive\n\n` every **500 ms**. A keep-alive is never injected inside a frame, so it cannot dispatch a partial
  frame.
- **Disconnect**: the relay task owns the upstream connection and polls the downstream sender; when the browser
  disconnects, the next send fails or the hyper connection reports closed, and the task drops the upstream response.
  The first write after a peer close can still succeed, so detection takes up to two keep-alive periods (about 1 s);
  the stated bound is that the dashboard drops its upstream connection within **2 s** of the browser disconnect while
  the upstream is idle at a frame boundary (FR-008, US3-6). Mid-frame silence is not bounded by the dashboard (the
  service writes whole frames). The stub sees the drop on its next write; the tests run it with `--heartbeat-ms 100`,
  so its open-stream gauge (D-10) drops within the 2 s bound with margin.
- **Generation**: the relay records the `CoreStatus.generation` of the `ServerState` ready pair it forwarded to (for
  a real core the supervisor's generation, which its endpoint also carries; the relay never reads
  `ServiceEndpoint::generation()`, which is 0 for a test's `loopback` endpoint), and `tokio::select!`s between the
  upstream body, the downstream sender and the server's status `watch`; when the watched generation differs from the
  recorded one (restart, possibly on a new port) or the status leaves ready, it ends the response. 006's
  `ChangeStream::generation` belongs to the parsed-stream API, which the relay does not use.

`tests/events.rs` pins each rule: a whole-frame and a split-frame upstream with a pause longer than the keep-alive
period (no keep-alive inside the frame; the bytes relayed equal the upstream bytes plus keep-alives only at
boundaries), the cases of `sse-frames.json` marked `relay`, the 1 MiB cap, the disconnect bound against the stub's
gauge, and the generation change (`relay_ends_on_generation_change`).

**Rationale**: FR-007, FR-008; matching the core's caps avoids a second, different limit; a comment at a frame
boundary is the only portable way to notice a closed socket on an idle HTTP/1.1 response without corrupting a frame.

**Alternatives**: no keep-alive (rejected: close detection would wait for the upstream heartbeat, unbounded by us);
a time-based keep-alive regardless of boundaries (rejected: a pause mid-frame would dispatch a frame without `id` or
with broken JSON, PLAN-CONTRACT-1-001); a smaller body cap (rejected: artifact content may be large; the core already
accepts 16 MiB); limits as command-line options (rejected: an option nobody needs; tests set them through `Config`).

## D-06 Adapter reconnect and backoff

**Decision**: one policy for shared streams and the status stream: first retry after **250 ms**, doubling to a cap of
**10 s**, with full jitter (uniform in `[0, delay]`), reset after a connection has stayed open **30 s** or delivered an
event. A `refused` stream never retries. `503 stream_capacity_reached`, other unmarked failures and an unreachable
upstream use the backoff (`contracts/proxy-adapter.md` §4 "Stream outcome").

Waiting for the core: a local not-ready answer (`degraded` or `transport` marker) to a stream request carries
`X-Studio-Generation: g`. The stream does not back off; it reconnects as soon as the adapter's **latest** status
message is `connected` with `generation >= g`, checked at once when the answer is read (so a `connected` status that
arrived before the `503` is not missed) and again on each later status message.

A stream holds the generation of its current connection (from the `200` answer). A status message whose generation is
greater ends and reconnects only the streams whose generation is older; the relay ending the same response on its side
is the same reconnect, not a second one. Whatever the number of triggers and failed attempts, a stream delivers one
`resync` to each listener when its next connection opens (`200`), and none before.

**Rationale**: FR-013, US3-5, SC-005 ("exactly one" resync per reconnect); bounded, standard, avoids thundering herd
after a service restart. The fake timers and a mocked `Math.random` of vitest drive the exact delays in unit tests.

**Alternatives**: fixed interval (rejected: hammers a crashing service); the browser's `EventSource` retry (excluded by
FR-012); reconnecting on every generation message regardless of the stream's own generation (rejected: two resyncs for
one restart).

## D-07 Scope sharing and the connection budget

**Decision**: `streams.ts` keys shared streams by `missionId ?? ''` (empty is the unscoped scope). The first
listener's cursor is the stream's start cursor. A mission-scoped stream keeps one **resume cursor**: the start cursor,
then the `id` of each delivered event, `null` after `log-truncated` (port rule); a reconnect sends `streamCursor` =
resume cursor, omitted when `null`. Separately it records whether it has **delivered any event**. Join rule for a
listener joining an open (or reconnecting) shared stream with cursor `c`:

- `c` absent → later events only;
- no event delivered yet and `c` equals the start cursor → later events only;
- an event delivered and the resume cursor is non-null and equals `c` → later events only;
- otherwise (including any `c` after a `log-truncated`) → one `resync` first, then later events.

`join-rule.json` pins each case, including "before the first event" and "after `log-truncated`". Unsubscribing the
last listener aborts the `fetch` (closing the upstream stream through D-05). Budget: K shared streams + 1 status
stream; with the browser's ~6 HTTP/1.1 connections per origin, K ≤ 3 leaves two for reads. The shell opens at most two
scopes today (one unscoped, one mission); SC-004 tests K = 3.

**Rationale**: FR-013, FR-021, SC-004. A single resume cursor serves both reconnect and join; the separate "delivered"
flag stops a joiner holding the start cursor from missing a resync after a truncation (PLAN-CORRECTNESS-1-007).

**Alternatives**: HTTP/2 on loopback (rejected: browsers require TLS for HTTP/2); one multiplexed stream for all scopes
(rejected: the contract's stream is per scope, and resume is per mission).

## D-08 Bundle: built by Vite, served from a run-time directory

**Decision**: `apps/dashboard/web` builds with Vite (`vite build` → `apps/dashboard/web/dist`). `apps/dashboard/web/dist/`
is added to `.gitignore` and to the `ignores` list of `eslint.config.mjs` (ESLint does not read `.gitignore`). The
server serves files from `--web-root <dir>` (default: the directory `web` next to the executable) through one resolver
(`bundle.rs`), applied in this order:

1. take the request path (no query); `/` becomes `/index.html`;
2. percent-decode it **once**; a decoding error is `404`;
3. split on `/`; refuse (`404`) if any segment is empty (other than the leading one), `.` or `..`, or contains `\`,
   `:`, NUL, any other control character or any non-ASCII byte, or if the raw path contained an encoded separator
   (`%2F`, `%5C`, any case);
4. join the segments onto the canonical web root, canonicalise the result (following symlinks) and require it to be
   under the canonical web root; else `404`;
5. require a regular file whose extension is in the exact table (`html`, `js`, `css`, `json`, `svg`, `png`, `woff2`,
   `map`) with its content type; else `404`. No directory listing.

`tests/security.rs` holds the traversal cases (`/../`, `%2e%2e/`, `%2F`, `%5C`, `..\\`, `C:`, `%00`, non-ASCII, a
symlink pointing out of the root, a directory, an unknown extension), each `404 not-found`; `local-answers.json`
carries the portable ones. Windows drive and UNC forms are refused by rule 3 (`:` and `\`), so they hold on every
target.

**Missing bundle**: when the web root directory does not exist, the server starts and answers every bundle path with
the local `404` `not-found` problem body whose title is the fixed text "Dashboard bundle not built; see the README"
(`contracts/proxy-adapter.md` §6), with the security headers of D-04 and no path in it. The API and the status stream
still work, so the Rust tests need no bundle.

**Rationale**: `Gate: rust` stays pnpm-free (#20's constraint, inherited through 016): nothing in the crate needs the
bundle at compile time. A traversal would expose the developer's files to any client passing the Host check, so the
resolver is exact rather than "normalised". Tests of the security rules use a tiny bundle directory created in a
temporary directory.

**Alternatives**: embedding the bundle with `include_dir!`/`rust-embed` (rejected: compile-time dependency on a Vite
build, a new crate, and the `Gate: rust` problem 016 is solving for Tauri); a `build.rs` placeholder (rejected: same
coupling, no benefit while the dashboard is run from a checkout); a fixed HTML page for the missing bundle (rejected:
one more answer shape; the problem body already carries the security headers and a fixed title).

## D-09 Default port and opening a browser

**Decision**: default port **6280** (not in common dev-server ranges: Vite 5173, Storybook 6006); `--port 0` for an OS
choice. The server prints exactly one line `studio-dashboard: http://127.0.0.1:<port>/` once listening (no project
path). It does **not** open a browser: it is headless (#21), and opening one from a server process differs per OS and
per session type. The README documents both.

**Rationale**: spec Assumptions leave these to the plan; a fixed default keeps the URL stable across restarts (US4-4).

**Alternatives**: an `--open` flag (deferred: no requirement; can come with #70); ephemeral default (rejected: URL
changes every start).

## D-10 Stub additions and the first-event latency harness (SC-003)

**Decision**: `studio-stub` gains, each selected at start-up (FR-017), with no request value in any answer of the new
routes:

- **Request counter**: every request that reaches the stub's router, including those its own guard refuses, except
  `/__stub/*`, increments a counter.
- **Open-stream gauge**: incremented when a stream response body starts, decremented when the body is dropped
  (client gone or stream ended).
- **Stream capacity**: `--stream-capacity <n>` (default unlimited); a stream request beyond `n` open streams is
  answered `503 application/problem+json` naming `stream_capacity_reached`, the shape the service README describes
  (`docs/research/025-phase-4-upstream-status.md` §2).
- **Send log**: `--send-log` (off by default) records, for each stream response, the wall-clock time (`SystemTime`, ms
  since the Unix epoch) at which its first frame was written to the body.
- **Query recording** (I1 of the drift analysis): `/__stub/last-request` records only the path today, so the query
  half of `tests/forwarding.rs` (FR-006: the server forwards the path and query unchanged) has nothing to read.
  `Additions.record_query` (off by default, no command-line option: only in-process tests opt in to it, through
  `Additions` passed to `app_with`: the stub's own `tests/last_request_query.rs`, T083, and the dashboard server's
  `tests/common/mod.rs`, T016) adds
  `"query"` to the entry, the raw query as received (no leading `?`, not decoded) or `null`. Off, the entry stays
  exactly `{ method, path, headers }`, the shape `crates/studio-stub/tests/guard.rs` pins, so no existing test
  changes. It echoes a request value as the existing entry already does for the path and the headers (F-28); it is a
  test diagnostic of the stub, not of the dashboard. Pinned by `crates/studio-stub/tests/last_request_query.rs`.
  Checking the query through a query-dependent stub body instead was not chosen: only `missionId` and `streamCursor`
  change the stub's answers, so the body cannot show that the whole query string arrived unchanged.

The capacity, the send log and the query recording are the three fields of a new `Additions` struct (deriving `Default`:
no capacity, no send log, no query recording) passed to a new `app_with(fixtures, options, additions)`; the first two
are also the stub options `--stream-capacity` and `--send-log`. `Options` and `app(fixtures, options)` are unchanged and
`app` uses `Additions::default()`, because `Options` is built as a struct literal in
`crates/studio-stub/tests/common/mod.rs` and `crates/studio-core/tests/common/mod.rs`, which a new field would stop
compiling.

The counter and gauge are read at `GET /__stub/stats` as `{ "requests": n, "openStreams": n }`, the send log at
`GET /__stub/sent` as `{ "streams": [{ "seq": n, "firstFrameAtMs": t }] }`. The stub's tests
(`crates/studio-stub/tests/stats.rs`, `tests/send_log.rs`) pin each.

**Reaching the stub from the integration tests**: the core spawns the service with exactly two arguments and a
cleared environment, so the tests cannot pass stub flags or read its port directly. `test/integration/launcher.ts`
writes, at run time in a temporary directory, an executable `/bin/sh` launcher that `exec`s the built `studio-stub`
(absolute path written into the script) with the core's arguments followed by the test's flags, after writing its pid
(`$$`, kept by `exec`) and the core-assigned port to a file next to it. The test sets
`STUDIO_MISSION_STATUS_SERVICE` to the launcher and reads the file to reach `/__stub/*` (which the dashboard never
forwards) and the pid. Variants of the same helper produce the crashing binary (a script that exits 1 at once) and the
mismatching-contract stub (`--openapi <document>`). CI runs Linux only, so a `/bin/sh` launcher suffices. No
production seam is added (D-16's "no fault switch" rule holds).

**Latency**: `test/integration/latency.test.ts` starts `studio-dashboard` on port 0 with the launcher passing
`--send-log --time-scale 4`: in `contracts/fixtures/mission-status.changes.json` the first change has delay 0 and the
second 250 ms, so the first frame is alone on the wire for 1 s. Then 20 times: creates a fresh HTTP adapter,
subscribes to a mission scope, records `Date.now()` when the first `Change` arrives, closes it, reads the stub's log
entry for that stream, and takes the difference. Pass: median ≤ **100 ms** and every sample ≤ **500 ms**. Both
processes run on one machine, so the two wall clocks are the same clock. A relay that holds a frame until the next
write delays every sample by about 1 s and fails the 500 ms bound; the `dashboard` plant that makes the relay do so
proves it (D-14).

The per-sample tolerance of 500 ms: GitHub-hosted ubuntu runners show scheduler and GC pauses of a few hundred ms under
load; a 5× margin over the target keeps a real buffering bug failing while a single pause does not. The median carries
the 100 ms requirement.

**Rationale**: SC-003 measures "at the adapter", which a Rust-only test cannot do; Node 22's `fetch` streams bodies
like the browser, and the adapter code under test is the same module. FR-017 allows a stub change where a test needs
one; US3-6 names the stub's open-stream count; refusal tests need a counter because the stub's guard refuses foreign
headers before `last-request` records them (PLAN-TESTABILITY-1-001). At `--time-scale 0` all frames leave back to back
and a holding relay would pass.

**Alternatives**: measuring in Playwright (rejected: browser start and page timing add noise; kept for SC-001 only);
timestamps embedded in fixture data (rejected: changes the contract fixtures); a Rust in-process test (rejected: does
not reach the adapter); a one-item changes fixture (rejected: a new fixture where a time scale suffices).

## D-11 Status-stream reconnect (spec check 2, SPEC-2-01)

**Decision**: the adapter's status-stream client reconnects under the same bounded backoff as D-06 whenever the
stream ends or fails after first contact. While it is lost, `connection.state` is `reconnecting` (unless the last
status was degraded, which keeps the degraded state, FR-014). The first status message after a reconnect replaces the
adapter's view entirely and sets the state as FR-014 says (a ready core → `connected`); shared streams whose
connection generation is older than the message's reconnect with one `resync` (D-06).

**Rationale**: FR-014 implies it and US4-4 (recovery without reload after a dashboard restart on the same port)
depends on it.

**Alternatives**: no reconnect, page reload required (rejected: US4-4).

## D-12 Copy before state (spec check 2, SPEC-2-02)

**Decision**: the web entry is the only consumer of status messages for copy. For each status message it calls
`shell.setCopy(copyFor(message))` **synchronously before** it forwards the message's state to the adapter's
connection reducer, in the same task. `copyFor` is a pure function of `(cause, macos)` (`contracts/degraded-copy.md`).
The adapter exposes `onStatus(listener)` for this ordering; the reducer runs after the listeners.

The entry's logic lives in `src/start.ts`, a `start(deps)` function that receives the shell's `mountShell`, the
element registration, the adapter, `window`, `history` and `location` as arguments and imports the shell only as
types; `src/main.ts` only imports the real modules and calls `start`. So `test/unit/entry.test.ts` runs in Node
(where `mission-ui`, which still imports `@spec-kitty/*`, cannot load) with fakes and asserts: registration before
mount; `mode: 'dashboard'`; the replace/push/skip rules (D-15); and, for each status message, `setCopy` with the exact
strings of `contracts/degraded-copy.md` called before the reducer sees the state. The rendered banner in a browser is
the dormant `dashboard-e2e` gate's (D-17).

**Rationale**: avoids a flash of the default banner and a timing-dependent SC-006; keeps FR-015 covered by a running
test while the bundle is dormant (PLAN-TESTABILITY-1-006).

**Alternatives**: setting copy for every cause once at mount (rejected: the macOS copy depends on the cause and the
host, and `setCopy` takes one text per degraded kind).

## D-13 Shared fixtures (constitution III)

**Decision**: `apps/dashboard/fixtures/` holds JSON files, each an array of cases:

- `local-answers.json`: request (method, path, headers including `Sec-Fetch-*`) → expected status, marker, problem
  body and, for not-ready answers, the `X-Studio-Generation` value;
- `status-messages.json`: core status (supervision state, degraded reason including unknown future reasons and host
  stop, macOS, generation) → serialized status message;
- `read-outcomes.json`: operation, response (status, content type, marker, body) → adapter `Result`, with a case per
  declared refusal status of each operation and an undeclared one;
- `stream-outcomes.json`: stream response (status, content type, marker, `X-Studio-Generation`, body) and the
  adapter's latest status → action (`open`, `refused`, `backoff`, `wait-for-ready`, `reconnect-now`), including the
  races of D-06 (a `connected` status before and after a local `503`; a generation message and a relay end for one
  restart → one `resync`);
- `sse-frames.json`: byte chunks → expected frames (`event`, `id`, `data` per frame, and the reader error
  `too-large` or `malformed` if any), which the Rust test checks, and expected `Change` sequence and stream action
  (continue, end-and-reconnect), which the TypeScript test checks, with
  cases marked `relay` that the Rust relay test also runs (a frame split across chunks with a pause, several frames in
  one chunk, comments, CRLF and CR line ends, `id` reset per frame, a data-less frame, an id containing NUL, an empty
  `id:`, a frame over 1 MiB), plus cases for `FrameReader`'s other rules: a leading UTF-8 BOM skipped (also split
  across chunks) and a later BOM kept in its line, a line that is not valid UTF-8, and good frames followed in the same
  chunk by an error (the earlier frames are kept). A case's `chunks` follow the chunk encoding of
  contracts/proxy-adapter.md §7 (a chunk is a string or an array of parts, each part a string, a `repeat` or a `hex`
  descriptor, joined into one byte chunk), so a same-chunk error case stays one chunk and both readers expand it the
  same way;
- `join-rule.json`: shared-stream state (start cursor, resume cursor, delivered flag) + joining cursor → delivered
  items, including "before the first event" and "after `log-truncated`".

Rust tests: `tests/fixtures.rs` checks the server's side of `local-answers.json` and `status-messages.json` (it
produces exactly those answers and messages) and runs every `sse-frames.json` case through `studio_core::sse::FrameReader`
(the reader the core uses), so the contract's framing rules are the core's. It feeds each case's chunks through
`FrameReader::feed_partial`, which keeps the frames completed before an error in the same chunk (`feed` drops them),
as the adapter does. `FrameReader` returns frames, and
the core's frame-to-item step is private (`relay` in `crates/studio-core/src/sse.rs`), so the Rust test asserts the
frame-level fields only and the `Change` sequence and stream action are asserted on the TypeScript side;
`tests/events.rs` runs the `relay` cases
through the relay. TypeScript: `test/unit/fixtures.test.ts` checks the adapter's side of all six. A field changed on
one side only fails one of them.

The adapter's read table comes from `contracts/fixtures/mission-status.routes.json` (the table `studio-core`'s
`routes.rs` embeds and `packages/mission-shell/src/client/fixture.ts` already reads): `src/adapter/routes.ts` imports
it for each operation's path, query names and declared refusal statuses, and encodes path and query values with the
same unreserved set as `routes.rs` (every byte except `A-Z a-z 0-9 - . _ ~` percent-encoded). `test/unit/routes.test.ts`
pins the table it uses and the encoding.

**Rationale**: FR-016; one source both runtimes read; PLAN-CONTRACT-1-002, -1-004, -1-005.

## D-14 CI: `Gate: dashboard`, `dashboard-e2e`, unit-tests and budgets

**Decision**: a new gate job `dashboard` ("Gate: dashboard", ubuntu-24.04, timeout **8 min**): checkout, the pinned
Rust toolchain, the repository's node action with install, a build step `cargo build --locked -p studio-dashboard -p
studio-stub` (both without the `test-seams` feature, D-16), then one `id: gate` step running the plant's `ciCommand`:
`pnpm --filter @ocelle/studio-dashboard-web typecheck && pnpm --filter @ocelle/studio-dashboard-web test && pnpm
--filter @ocelle/studio-dashboard-web test:integration`. `typecheck` is `svelte-check --tsconfig ./tsconfig.json
--fail-on-warnings --output human-verbose`, the flags `packages/mission-shell`'s `typecheck` script uses (or the
command op 034, #225, specifies for the dashboard web suite if it
differs) (it passes in `Gate: mission-shell` although mission-ui is
unresolved); the workspace `typecheck` gate is dormant, so this is the package's only typecheck. No bundle build and
no Playwright install. No Rust target cache and no pnpm store cache (docs/ci.md policy). The budget and measured time
go into `docs/ci.md`.

Plants (`gates/plants/dashboard/plant.json`, each with `prepare: cargo build --locked -p studio-dashboard -p
studio-stub`, which the proof runs after the overlays):

- an overlay on `apps/dashboard/web/src/adapter/sse.ts` that carries the previous frame's `id` into a frame without
  one, caught by `test/unit/sse.test.ts` and `fixtures.test.ts`;
- an overlay on `apps/dashboard/server/src/events.rs` that holds each relayed chunk until the next one arrives, built
  into the binary by `prepare` and caught by `test/integration/latency.test.ts` (D-10).

The proof matrix gains `dashboard` in its `gate` list and an `include` entry carrying every key the other entries
carry (`.github/workflows/ci.yml` proof-leg; the test "ci.yml: every proof-leg entry sets jobs and deadline_ms ..." of
`scripts/gate-proof/gate-proof.test.mjs` pins `jobs: 1` and `deadline_ms: ''` for every gate but `hygiene`):
`timeout` of about twice its measured leg, `pnpm: 'true'`, `fetch: ''`, `install: 'true'`, `jobs: 1`,
`deadline_ms: ''`. Both proof-leg steps conditioned on `matrix.gate == 'rust'` today, "Install the pinned Rust
toolchain" and "Fetch locked crates", become `matrix.gate == 'rust' || matrix.gate == 'dashboard'`, since the plant's
`prepare` runs `cargo build --locked`. `all` needs `dashboard`.

The upstream-header plant (an overlay that makes the proxy relay `Origin` upstream) belongs to `Gate: rust`, whose
`cargo test --workspace` runs `tests/security.rs` and `tests/forwarding.rs`, which fail on it: it is added to
`gates/plants/rust/plant.json`, and the rust proof leg's timeout is re-measured in `docs/ci.md`.

**`dashboard-e2e` (dormant, operator decision F-1, option A)**: a separate gate id listed in `gates/dormant.json`
with the reason "The dashboard bundle registers mission-ui's elements, which import @spec-kitty/* until #9-#14 move
each screen to Ocelle." and a plant directory `gates/plants/dashboard-e2e/plant.json` (`prepare`: the cargo build and
`pnpm --filter @ocelle/studio-dashboard-web exec playwright install chromium`; `ciCommand`: `pnpm --filter
@ocelle/studio-dashboard-web build && pnpm --filter @ocelle/studio-dashboard-web e2e`; overlay: the entry mounts with
`mode: 'desktop'`, caught by the e2e's dashboard-mode check). It has no job, no matrix entry and does not count as
coverage; re-activation follows docs/ci.md "Dormant gates".

`kitty-specs/storybook-scaffold-01M3SYDA/contracts/gate-proof-record.schema.json`'s gate enum gains `dashboard` and
`dashboard-e2e`, following the precedent docs/ci.md records for a new gate.

The web package's `test` script (unit tests) also makes it a member of `Gate: unit-tests` when that gate returns from
`gates/dormant.json`; until then `Gate: dashboard` runs it (so it is never dead coverage). The pull request that
re-activates `unit-tests` removes `pnpm --filter @ocelle/studio-dashboard-web test` from Gate: dashboard's step and
plant `ciCommand` (and moves the `sse.ts` plant to `gates/plants/unit-tests/`) in the same change; docs/ci.md "Dormant
gates" gains this step. The README's `Gate: unit-tests` row, as it is on `main`,
gains this package. The server crate's tests run in `Gate: rust`
(`cargo test --workspace`); the bundle is not needed there (D-08).

**Rationale**: FR-017, FR-018; binaries plus Node do not fit the pnpm-free rust gate; the proof leg runs only a
plant's `prepare` and `ciCommand` (`scripts/gate-proof/lib.mjs` `runPrepared`), so binaries come from `prepare` and the
Origin plant must sit where a test the gate runs observes it (PLAN-CI-PERF-1-001); a dormant part of an active gate
cannot be expressed, so the bundle steps are their own dormant gate (PLAN-CI-PERF-1-002).

**Alternatives**: adding the e2e to `Gate: mission-shell` (rejected: unrelated gate, budget); a separate gate per test
kind (rejected: three cold installs); keeping the build and e2e steps in Gate: dashboard (rejected: the gate would fail
until #9 to #14).

## D-15 Routing in the web entry

**Decision**: hash routing (`#/missions/...`). The route is `location.hash` without its leading `#`, **never
decoded** (artifact routes carry `encodeURIComponent(path)`, so decoding would split a path containing `/`). An empty
hash passes no route to `mountShell` (the shell starts on its default route) and the resulting `routeChanged` is
written with `history.replaceState`. The entry keeps `currentRoute`. On `routeChanged(route, change?)`: if
`route === currentRoute` do nothing; else if it fires while the entry is inside `mount`, `setRoute` or `setClient` (a
re-entrancy flag) or `change?.replace === true` (009), `history.replaceState(null, '', '#' + route)`; else
`history.pushState(null, '', '#' + route)`; then `currentRoute = route`. On `hashchange`/`popstate` the entry reads the
route the same way and, if it differs from `currentRoute`, calls `shell.setRoute(route)` with the flag set.
`test/unit/routing.test.ts` covers an artifact route whose path contains `/` and a space, the empty hash, an equal
route and the re-entrant case.

**Rationale**: FR-015, #21 shell notes; `mountShell` takes a route string (`packages/mission-shell/src/ui/mount.ts`).

## D-16 Test seams and the SC-006 mapping

**Decision** (operator decision K5, option a, PLAN-SECURITY-1-004): `studio-dashboard` has a non-default Cargo feature
**`test-seams`**. Without it the library exposes `serve(config, shutdown)`, which always uses the real platform and a
real `studio_core::Core`. With it, and only with it, the library also compiles `serve_with_seams(config, shutdown,
seams)` with `Seams { platform: Platform, core: CoreSource }`:

- `Platform { macos: bool }` defaults to `cfg!(target_os = "macos")`;
- what the feature gates: only `Seams`, `ScriptedCore`, the variant `CoreSource::Scripted` and `serve_with_seams`.
  `Platform` and `CoreSource` with its `Real` variant are always compiled, because the plain server holds them
  (data-model.md `ServerState.core`, `ServerState.platform`) and `map_status` takes a `Platform`; `serve` uses
  `Platform::default()` and `CoreSource::Real`;
- `CoreSource::Real` starts a `Core`; `CoreSource::Scripted(ScriptedCore)` is a test-driven handle: the test holds a
  sender of `CoreStatus` and publishes, when it chooses, any status, in particular `Ready { endpoint:
  ServiceEndpoint::loopback(port).expect(..) }` with a chosen `CoreStatus.generation` in front of an in-process stub
  or a raw fake upstream (D-05), and `Stopped` with any degraded reason. `ServiceEndpoint::loopback` returns
  `Result<Self, EndpointError>`, refuses port 0 and always gives generation 0 (`crates/studio-core/src/endpoint.rs`),
  so the test passes the stub's bound port and the server takes the generation it sends in `X-Studio-Generation` and
  compares in the `/events` relay only from `CoreStatus.generation`, never from `endpoint.generation()`.

`Gate: rust` enables the feature for the crate's own tests through a self dev-dependency in
`apps/dashboard/server/Cargo.toml` (`[dev-dependencies] studio-dashboard = { path = ".", features = ["test-seams"] }`),
so `cargo test --workspace` and `cargo clippy --workspace --all-targets` compile it while `cargo build` (CI's
`dashboard` build step, the README, any shipped binary) does not. `main` never references a seam and reads no
environment variable of its own. `tests/cli.rs` shows that no option selects a seam: `--help` lists exactly the four
options of D-02 and every other option exits 2.

**SC-006 mapping** (seven rows, operator decision K1, option a). Each row has a state test and a copy test; the copy
test for every row is `test/unit/copy.test.ts` (exact strings of `contracts/degraded-copy.md`) plus
`test/unit/entry.test.ts` (copy set before the state, D-12). The rendered banner is recorded as not run until
`dashboard-e2e` returns (D-17).

| Row | Condition | State test |
|---|---|---|
| not found | `STUDIO_MISSION_STATUS_SERVICE` pointing at a path that does not exist, and (second case) at a file without the execute bit (discovery reports it as not found on Unix) | `test/integration/degraded.test.ts` (real binaries) |
| not found, macOS | scripted `Stopped(ServiceMissing(NotFound))` with `Platform { macos: true }` | `apps/dashboard/server/tests/status.rs` |
| cannot execute | an executable file the OS cannot run (execute bit set, invalid format, no shebang): the spawn fails | `test/integration/degraded.test.ts` |
| crashing | the launcher variant that exits 1 at once (D-10), until the core gives up | `test/integration/degraded.test.ts` |
| contract mismatch | the stub through the launcher with `--openapi` pointing at a document whose digest differs from the pin | `test/integration/degraded.test.ts` |
| pin unreadable | scripted `Stopped(ContractMismatch(PinUnreadable))` (006's `Actual::PinUnreadable`) | `apps/dashboard/server/tests/status.rs` |
| supervisor panicked | scripted `Stopped(SupervisorPanicked)`: a real supervisor panic cannot be provoked from outside | `apps/dashboard/server/tests/status.rs` |

Each state test asserts the status message (state, cause, macOS) and the local answer of a read and of `/events`;
the integration rows also assert the server keeps running. The recovery rows of US4-4 and US4-7
(`test/integration/recovery.test.ts`) use the launcher's pid file: the test kills the service once after the second
event of a mission-scoped stream at `--time-scale 1`, then asserts `reconnecting` → `connected`, one `resync` per
listener and the cursor sequence of the fixture delivered exactly once each (SC-005); a second case starts the
dashboard with no binary, keeps the adapter open, restarts the dashboard on the same port with the launcher and
asserts `connected` without a reload. `apps/dashboard/server/tests/events.rs` moves the scripted generation and sees
`/events` end (`relay_ends_on_generation_change`).

**Rationale**: SC-006 names seams for the panic and macOS rows; the pin-unreadable row has no outside trigger either.
Tests in `apps/dashboard/server/tests/` are separate crates that reach only `pub` items, so `#[doc(hidden)]` alone would
leave the seam in every build.

**Alternatives**: an environment variable to inject a panic in release builds (rejected: a production fault switch);
a public `#[doc(hidden)]` item (fork K5 option b, not chosen by the operator).

## D-17 mission-ui's remaining `@spec-kitty/*` imports

**Finding**: `packages/mission-ui/src` still imports `@spec-kitty/*` (27 import lines in 19 files, `grep -rn
"@spec-kitty" packages/mission-ui/src`) until #9 to #14 move each screen to Ocelle; `gates/dormant.json` keeps
`typecheck`, `unit-tests`, `storybook-build` and `visual` dormant for this reason. The dashboard entry must register
the `mission-ui` elements (FR-015), so `vite build` of the bundle, and the Playwright run that needs it, cannot pass
until those imports are gone. Mission 016's webview bundle has the same dependency.

**Decision (operator fork F-1, option A, recorded at the plan gate)**: build and test everything that does not need
the `mission-ui` bundle now (server, adapter, entry logic through `start.ts`, Node integration incl. SC-003, SC-004 to
SC-007 against the real binaries), and keep the bundle build and the Playwright test as the dormant gate
`dashboard-e2e` (D-14), re-activated by the rule in `docs/ci.md` ("Dormant gates"). Recorded as not run until
re-activation:

- SC-001's browser run (the nine reads and five `Change` kinds are shown through the adapter in Node meanwhile);
- SC-006's rendered banner (the state and the exact copy passed to `setCopy` are tested now, D-16);
- US5-1's "serves the shell" (the README run shows the missing-bundle answer until then, quickstart).

**Alternatives**: wait for #9 to #14 before phases 6 and 7 (delays the host); register only the elements that build
(rejected: the shell needs all of them; a partial bundle is not the product).

## D-18 Version skew between server and bundle

**Decision** (operator decision K2, option b, PLAN-CONTRACT-1-009): out of scope. The server and the bundle are built
from one checkout and run from it (README, quickstart); this mission adds no protocol version to the status message,
no build stamp in the web root and no skew check. An unknown field or value falls back as the contracts state.

**Rationale**: the dashboard is run from a checkout; skew needs a deliberate mix of two builds.

**Alternatives**: a `protocol` integer in the status message with a "rebuild the dashboard bundle" degraded copy
(fork K2 option a, not chosen); a build-stamp check of the web root (the optional part of option b, not taken).

## D-19 Host members and host prerequisites

**Decision** (operator decision K3, option a, PLAN-FRONTEND-1-001): `src/host.ts` builds the `ShellHost` the entry
passes to `mountShell`, with `routeChanged` (D-15) and three more members:

- `openExternalLink(href)`: re-checks that the scheme is exactly `http`, `https` or `mailto` (case-insensitive) and
  otherwise does nothing; opens with `window.open(href, '_blank', 'noopener,noreferrer')`; never navigates its own
  window.
- `copyText(text)`: `navigator.clipboard.writeText(text)`; resolves `'copied'` on success and `'manual'` when the
  Clipboard API is absent or rejects.
- `onWindowRefocus(listener)`: calls the listener on `visibilitychange` to `visible` and on the window's `focus`
  event; returns a function that removes both listeners.

`test/unit/host.test.ts` (Node, injected `window`/`navigator`/`document` fakes) covers each member: a `javascript:` and
a mixed-case `HTTPS:` href, the `window.open` arguments for an `http`, `https` and `mailto` href, that the fake
window's own location is never assigned or navigated (for allowed and refused hrefs alike) and that no `confirm` or
other prompt is called before `window.open`, clipboard success, rejection and absence, both refocus events and the
removal.

**Destination before opening** (operator decision L1, option a, relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck on 2026-12-22): `openExternalLink` opens an `http`, `https` or `mailto` link in a new
tab (`noopener,noreferrer`) right after the case-insensitive scheme re-check, with no confirmation step, and never
navigates the dashboard's own window. The shell README's **SHOULD** (a host shows the destination before opening an
external link) is knowingly not followed: a new browser tab shows the full URL in its address bar before any page
content, and a confirm step would add a new UI surface to a mission with no accessibility or visual area
(constitution IV row of the plan).

**Host prerequisites** (`packages/mission-shell/README.md` "Host prerequisites"): `index.html` sets no theme; the entry
sets `document.documentElement.dataset.theme = 'light'` before mounting (the only value until #15 brings tokens and
themes; recorded here so #15 changes one line). The mount container's layout comes from a linked stylesheet
`src/layout.css` with layout properties only; `index.html` has no inline script, no `<style>` and no `style=`, so the
CSP of D-04 holds.

**Out of scope, mission 030** (operator decision G4 a, gate drift-main): the `ShellHost` settings members that
mission 030 (`specs/030-tool-vocabulary`) declares, and `studio_core::settings`, are not part of 017; they land with
#79/#80. Also noted, not decided here: 017's degraded banner cause `supervisor-panicked` (FR-009 table,
`contracts/degraded-copy.md`) and 030's mapping of the core's health to a tool reason (030 FR-015, FR-016), whose
vocabulary has no `supervisor-panicked` and puts that case under `crashing`,
differ; the alignment is pending #217, and 017
keeps its seven causes until then.

**Rationale**: FR-015 as amended; without the members `sk-open-link` opens nothing, copy always reports manual and
refocus never refreshes in the dashboard.

**Alternatives**: pass none and record the omission (fork K3 option b, not chosen); a confirmation step showing the
destination before an external link opens (the shell README's SHOULD, not chosen under decision L1).

## D-20 Serve loop and shutdown

**Decision**: the server accepts connections itself and serves each through hyper's `http1::Builder` with a Tokio
timer and `header_read_timeout` of **10 s**, as `studio-stub`'s `run_server` does (`axum::serve` gives hyper no timer,
so its header-read timeout never fires, CODE-SEC-001; the workspace pins `hyper-util` for this). `tests/serve.rs`
sends a partial request header and asserts the connection is closed after the timeout (the test sets a short timeout
through `Config`).

Shutdown, triggered by the future `main` passes to `serve` (the library takes it as an argument so tests trigger it
directly):

- signals: on Unix `SIGINT` and `SIGTERM`; on Windows Ctrl-C, Ctrl-Break and console close
  (`tokio::signal::windows::{ctrl_c, ctrl_break, ctrl_close}`);
- order: stop accepting; publish host stop (status message `state: null`), which every status stream sends and then
  ends; end every `/events` relay (they watch the same channel) and drop their upstream responses; answer requests
  still arriving with the local `503` `transport`; await `core.stop()` under a deadline of **10 s** (above the core's
  5 s grace); then return;
- exit: `0` when `stop()` returned `Ok`; `1` with one line on standard error when it returned `SupervisorPanicked` or
  the deadline passed. A second signal during shutdown changes nothing.

`tests/shutdown.rs` holds a status stream and an `/events` stream open, triggers shutdown and asserts both end (the
status stream's last message has `state: null`) and `serve` returns within the deadline. SC-007 (`test/integration/
shutdown.test.ts`) sends `SIGINT` and, in a second case, `SIGTERM` to the real binary and asserts through the
launcher's pid file that no service process remains.

**Status pump**: the core's transitions arrive on a `broadcast` receiver of capacity 64. On `Lagged` the pump re-reads
`core.status()` and publishes it; on `Closed` it publishes host stop. The server watches the pump task: if it ends
unexpectedly it publishes degraded `supervisor-panicked`. `tests/status.rs` publishes more than 64 scripted
transitions without the pump reading and asserts the last status is published.

**Rationale**: FR-010, SC-007; `/events` and `/__studio/status` never end on their own, so a graceful serve that waits
for connections would hang with a tab open; Windows is a stated target with no SIGTERM.

**Alternatives**: `axum::serve` with graceful shutdown (rejected: no header-read timeout; waits on open streams).
