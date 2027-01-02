# Contract: dashboard server ↔ HTTP adapter

The interface between `studio-dashboard` (Rust) and `@ocelle/studio-dashboard-web`'s adapter (TypeScript). Both sides
are pinned by `apps/dashboard/fixtures/*.json` (§7). The service contract (`contracts/` at the repository root) and the
`MissionStatusClient` port are unchanged.

## 1. Origin and paths

One origin: `http://127.0.0.1:<port>` (also reachable as `http://localhost:<port>`). Paths:

| Path | Class | Answer |
|---|---|---|
| `/api/v1/<contract read>` (`classify` → `Read`) | read | forwarded (§3) or local (§5) |
| `/api/v1/events` (`classify` → `Stream`) | stream | relayed (§4) or local (§5) |
| any other `/api/v1/...`, or an unsafe target | no match | local `404` `not-found` |
| `/__studio/status` | status | `contracts/status-stream.md` |
| anything else | bundle | a file under `--web-root` by the resolver of research D-08, `index.html` for `/`, else local `404` `not-found`; the missing-bundle `404` when the web root does not exist |

## 2. Request rules (in this order; the first failure answers)

| # | Rule | Failure |
|---|---|---|
| 1 | exactly one `Host`, equal (host name ASCII-case-insensitive, port exact) to `127.0.0.1:<port>` or `localhost:<port>` | `403` `refused` |
| 2 | no `Origin`, or exactly one equal (same comparison) to `http://127.0.0.1:<port>` or `http://localhost:<port>` | `403` `refused` |
| 3 | no `Sec-Fetch-Site`, or exactly one with value `same-origin` or `none`; a top-level navigation (`Sec-Fetch-Mode: navigate` and `Sec-Fetch-Dest: document`) to a bundle path passes with any value | `403` `refused` |
| 4 | path class as §1 | `404` `not-found` |
| 5 | method `GET` | `405` `refused`, `Allow: GET` |

`HEAD` is not supported (research D-03a). Rule 3 is research D-03 step 3.

## 3. Forwarded reads

Upstream request: exactly `forward()`'s (`Host: 127.0.0.1:<service port>`, `Accept` from the browser or
`application/json, application/problem+json` when absent). Response relayed with the upstream status and only
`Content-Type`, `Content-Length`, `Cache-Control`, plus the server's security headers (research D-04). No
`X-Studio-Dashboard` or `X-Studio-Generation` header on a relayed response. Limits (defaults; research D-05): 16 MiB
body, 30 s whole response; exceeded → local `502` (body cap) or `504` (deadline) `transport` if no body byte was sent,
else the connection is aborted.

The adapter builds read requests from `contracts/fixtures/mission-status.routes.json` (path template, query names,
declared refusal statuses per operation) and encodes path and query values like `studio-core`'s `routes.rs`: every
byte except `A-Z a-z 0-9 - . _ ~` percent-encoded (research D-13).

Adapter mapping (FR-011), in order:

1. `X-Studio-Dashboard: degraded` → `{ ok: false, unavailable: <cause's value> }` (§5);
2. any other `X-Studio-Dashboard` marker → `{ ok: false, unavailable: 'transport' }`;
3. `200` with `Content-Type` `application/json` (parameters allowed) and a body that parses → `{ ok: true, value }`;
4. a status the operation declares in the route table, with `application/problem+json` and a body that parses as an
   object → `{ ok: false, refusal: { status, body } }`;
5. anything else (other status, wrong type, unparsable body, network error, body read failure) →
   `{ ok: false, unavailable: 'transport' }`.

Abort through the caller's `signal` rejects with `AbortError`; nothing else rejects.

## 4. The `/events` relay

Query: `missionId` and `streamCursor` as the contract defines; the adapter never sends `Last-Event-ID` (and the server
would not forward it). The `200` response is `text/event-stream`, `Cache-Control: no-cache`, `X-Accel-Buffering: no`,
`X-Studio-Generation: <n>` (the core generation it was opened on), uncompressed, unbuffered, no deadline. The relay
forwards upstream bytes unchanged and adds only `: keep-alive\n\n`, every 500 ms while upstream is silent and only at a
frame boundary (nothing forwarded yet, or the forwarded bytes end with a blank line); never inside a frame. It ends the
response when more than 1 MiB is forwarded without a frame boundary, when the core's generation changes or the core
leaves ready, and on host stop. It drops the upstream within 2 s of a browser disconnect while the upstream is idle at
a frame boundary. Upstream non-`200` answers (`400`, `404`, `409` `StreamRefusal`, `503` `stream_capacity_reached`,
others) are relayed as a read response.

**Adapter framing** (FR-012), the rules of `studio_core::sse::FrameReader`, which the Rust fixture test runs on the same
cases: the parser is byte-fed, UTF-8, skips one UTF-8 BOM (`EF BB BF`) only at the very start of the stream (also when
it is split across chunks; a BOM anywhere else is part of its line, and a partial BOM at the start is kept as line
bytes), splits lines on `\n`, `\r\n` or `\r`, ignores comment lines (`:`), and dispatches on an empty line. Each frame
starts with no `event`, no `id` and no `data`: the `id` is **per frame** (never carried from an earlier frame); an `id:`
line with an empty value clears the frame's id; an `id` containing NUL is ignored; a frame with no `data` line is
skipped; a frame larger than **1 MiB** is malformed. `event` names `status-transition`, `mission-lifecycle`,
`log-truncated` map to the port's `Change` kinds; any other name is ignored. Malformed (end the stream; reconnect with
`resync`, resume after the last good cursor): a line that is not valid UTF-8, a frame over 1 MiB, `data` not JSON, or a
mission-scoped `status-transition`/`mission-lifecycle` frame without `id`. Frames completed before the malformed point
are delivered first, also when they arrived in the same chunk (as `FrameReader::feed_partial` keeps them).

**Stream outcome** (adapter), in order:

1. network error, or the body fails before `200` headers → backoff;
2. `X-Studio-Dashboard: degraded` or `transport` with `X-Studio-Generation: g` → wait: reconnect as soon as the
   adapter's latest status is `connected` with `generation >= g` (checked at once, then on each status message);
3. any other `X-Studio-Dashboard` marker (`refused`, `not-found`) → backoff;
4. `200` with `text/event-stream` → open; record the generation; deliver one `resync` per listener first if this is a
   reconnect;
5. a status `streamEvents` declares in the route table (`400`, `404`, `409`) with `application/problem+json` and a body
   that parses as an object → one `refused` change `{ status, body }` per listener; no retry;
6. anything else (`503 stream_capacity_reached`, `500`, an undeclared status, a wrong type, an unparsable body) →
   backoff, `reconnecting`.

A status message whose `generation` is greater than an open stream's ends and reconnects that stream; a relay end for
the same restart is the same reconnect. Each reconnect delivers exactly one `resync`, when its `200` arrives.

## 5. Degraded and not-ready answers (FR-009)

While the latest status is not `connected`, reads and `/events` are answered locally, never forwarded, with
`X-Studio-Generation: <n>`:

| Status | HTTP | Marker | Problem `cause` | Adapter read result |
|---|---|---|---|---|
| degraded, cause `not-found`, `cannot-execute`, `crashing`, `supervisor-panicked` or `null` | `503` | `degraded` | the cause (`null` omitted) | `unavailable: 'service-missing'` |
| degraded, cause `contract-mismatch` or `pin-unreadable` | `503` | `degraded` | the cause | `unavailable: 'contract-mismatch'` |
| `connecting` or `reconnecting` | `503` | `transport` | — | `unavailable: 'transport'` |
| host stop (`state: null`) | `503` | `transport` | — | `unavailable: 'transport'` |

A `/events` request in any of these states is not a `refused` change: the shared stream waits (§4 outcome 2), then
reconnects (one `resync`).

## 6. Problem bodies of local answers

`{ "type": "urn:studio:dashboard:<marker>", "status": <n>, "title": "<fixed title>" }` plus `"cause"` for `degraded`.
The four markers are `refused`, `not-found`, `degraded` and `transport` (this is the single list). Titles: `refused`
"Request refused by the dashboard", `not-found` "Not found" (the missing-bundle answer: "Dashboard bundle not built;
see the README"), `degraded` "Service not available", `transport` "Service not reachable". No request value or path
is echoed.

## 7. Shared fixtures

`apps/dashboard/fixtures/` (research D-13): `local-answers.json`, `status-messages.json`, `read-outcomes.json`,
`stream-outcomes.json`, `sse-frames.json`, `join-rule.json`. Rust: `apps/dashboard/server/tests/fixtures.rs` (server
side of the first two, and every `sse-frames.json` case through `FrameReader`, frame-level fields only: `event`,
`id`, `data` and the reader error; the `Change` sequence and stream action are checked by the TypeScript
side), `apps/dashboard/server/tests/events.rs`
(the `relay` cases of `sse-frames.json`). TypeScript: `apps/dashboard/web/test/unit/fixtures.test.ts` (adapter side of
all six).

**Chunk encoding of `sse-frames.json`** (the one definition; every reader cites it). A case's `chunks` is a non-empty
JSON array; each element is one byte chunk, fed to the reader in order as one call. A chunk is either:

- a JSON string: its UTF-8 bytes, line ends written explicitly as `\r` and `\n`; or
- a non-empty array of parts, concatenated in order into that one chunk. A part is a JSON string (its UTF-8 bytes),
  a repeat descriptor `{"repeat": "<string>", "count": <n>}` (the string's UTF-8 bytes `n` times; the string
  non-empty, `n` an integer of at least 1) or a byte descriptor `{"hex": "<hex>"}` (the bytes of a non-empty,
  even-length, lower-case hex string, for bytes a JSON string cannot carry: a BOM split across chunks, a line that is
  not valid UTF-8). A descriptor has exactly those keys; a descriptor alone is written as a one-part array.

So good frames followed in the same chunk by a frame over 1 MiB are one chunk `["data: 1\n\n", {"repeat": "a",
"count": 1048577}]`, not two chunks. Both shape tests (`fixtures.rs`, `fixtures.test.ts`) check that every chunk of
every case matches this encoding, and every reader that feeds the cases (the Rust framing and relay tests, the
TypeScript fixture test) expands chunks by it and nothing else.
