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
| anything else | bundle | a file under `--web-root`, `index.html` for `/`, else local `404` `not-found` |

## 2. Request rules (in this order; the first failure answers)

| # | Rule | Failure |
|---|---|---|
| 1 | exactly one `Host`, equal (host name ASCII-case-insensitive, port exact) to `127.0.0.1:<port>` or `localhost:<port>` | `403` `refused` |
| 2 | no `Origin`, or exactly one equal (same comparison) to `http://127.0.0.1:<port>` or `http://localhost:<port>` | `403` `refused` |
| 3 | path class as §1 | `404` `not-found` |
| 4 | method `GET` | `405` `refused`, `Allow: GET` |

`HEAD` is not supported (research D-03a).

## 3. Forwarded reads

Upstream request: exactly `forward()`'s (`Host: 127.0.0.1:<service port>`, `Accept` from the browser or
`application/json, application/problem+json` when absent). Response relayed with the upstream status and only
`Content-Type`, `Content-Length`, `Cache-Control`, plus the server's security headers (research D-04). No
`X-Studio-Dashboard` header on a relayed response. Limits: 16 MiB body, 30 s whole response; exceeded → local
`502`/`504` `transport` if no byte was sent, else the connection is aborted.

Adapter mapping (FR-011), in order:

1. `X-Studio-Dashboard: degraded` → `{ ok: false, unavailable: <cause's value> }` (§5);
2. any other `X-Studio-Dashboard` marker → `{ ok: false, unavailable: 'transport' }`;
3. `200` with `Content-Type` `application/json` (parameters allowed) and a body that parses → `{ ok: true, value }`;
4. a status the operation declares, with `application/problem+json` and a body that parses as an object →
   `{ ok: false, refusal: { status, body } }`;
5. anything else (other status, wrong type, unparsable body, network error, body read failure) →
   `{ ok: false, unavailable: 'transport' }`.

Abort through the caller's `signal` rejects with `AbortError`; nothing else rejects.

## 4. The `/events` relay

Query: `missionId` and `streamCursor` as the contract defines; the adapter never sends `Last-Event-ID` (and the server
would not forward it). The response is `200 text/event-stream`, `Cache-Control: no-cache`, `X-Accel-Buffering: no`,
uncompressed, unbuffered, no deadline; while upstream is silent the server writes `: keep-alive\n\n` every 1 s; it
closes the upstream within 2 s of a browser disconnect, and ends the response when the core's generation changes. A
refusal (`400`, `409` `StreamRefusal`, `404` problem, `503` `stream_capacity_reached`) is relayed as a read response.

Adapter framing (FR-012): the parser is byte-fed, UTF-8, splits on `\n`, `\r\n` or `\r`, ignores comment lines
(`:`), dispatches on an empty line, uses the last `id:`; `event` names `status-transition`, `mission-lifecycle`,
`log-truncated` map to the port's `Change` kinds; any other name is ignored; `data` not JSON, or a mission-scoped
`status-transition`/`mission-lifecycle` frame without `id`, ends the stream (reconnect with `resync`, resume after the
last good cursor). Refusal with a problem body → one `refused` change per listener, no retry; `503
stream_capacity_reached` and refusals without a problem body → backoff, `reconnecting`.

## 5. Degraded and not-ready answers (FR-009)

While the latest status is not `connected`, reads and `/events` are answered locally, never forwarded:

| Status | HTTP | Marker | Problem `cause` | Adapter read result |
|---|---|---|---|---|
| degraded, cause `not-found`, `cannot-execute`, `crashing`, `supervisor-panicked` | `503` | `degraded` | the cause | `unavailable: 'service-missing'` |
| degraded, cause `contract-mismatch` | `503` | `degraded` | `contract-mismatch` | `unavailable: 'contract-mismatch'` |
| `connecting` or `reconnecting` | `503` | `transport` | — | `unavailable: 'transport'` |

A `/events` request in any of these states is not a `refused` change: the shared stream waits for a `connected`
status, then reconnects (one `resync`).

## 6. Problem bodies of local answers

`{ "type": "urn:studio:dashboard:<marker>", "status": <n>, "title": "<fixed title>" }` plus `"cause"` for `degraded`.
Titles: `refused` "Request refused by the dashboard", `not-found` "Not found", `degraded` "Service not available",
`transport` "Service not reachable". No request value is echoed.

## 7. Shared fixtures

`apps/dashboard/fixtures/` (research D-13): `local-answers.json`, `status-messages.json`, `read-outcomes.json`,
`sse-frames.json`, `join-rule.json`. Rust test `apps/dashboard/server/tests/fixtures.rs` (server side of the first
two); TypeScript test `apps/dashboard/web/test/unit/fixtures.test.ts` (adapter side of all five).
