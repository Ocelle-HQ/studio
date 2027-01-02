---
triage: 017
issues: [21]
decision: mission
class: cross-runtime-contract
areas: [frontend, rust-host, contract, security, ci-perf, docs-hygiene]
target: "dashboard-host"
in_scope: [21]
out_of_scope: [15, 18, 20, 22, 27, 31, 70, 80]
semver: minor
spec_prompt: "Build the dashboard host in apps/dashboard over studio-core (#21, triage 017): a headless axum binary bound to 127.0.0.1 only that serves the same-origin bundle and proxies only the contract's GET paths through forward() with its own Host allowlist and Origin check, exact loopback Host and no Origin, Forwarded or X-Forwarded-* upstream, unbuffered SSE on /events, plus an HTTP adapter of MissionStatusClient that streams SSE over fetch with its own reconnect and one upstream stream per scope, mounted in dashboard mode with hash routing; degraded modes and all #21 acceptance proven against studio-stub; no real-service wiring (#22)."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-21T23:54:46Z
---
# Triage 017: Dashboard host, a loopback axum proxy and same-origin bundle (#21)

Written against the crate names of mission 005 (PR #95, `specs/005-rust-crate-rename/contracts/names.md`):
`studio-core`, `studio-stub`, `studio-dashboard`, `STUDIO_MISSION_STATUS_SERVICE`, `X-Studio-Stub-*`. Those names
are not on `main` yet; see "Risks and open questions".

## Issues read

- **#21** "Dashboard host: loopback axum proxy and same-origin bundle" (open, labels `enhancement`, `hosts`, no
  comments, no sub-issues, no linked pull request; parent epic #18). "Can run in parallel with #20." It asks for:
  - `apps/dashboard`, a headless axum binary that serves the bundle and proxies `/api/v1` from the same origin. The
    Java service is never loosened.
  - Proxy rules:
    - bind `127.0.0.1` only, with no flag that widens it;
    - its own Host allowlist and Origin check, with 403 for anything foreign;
    - forward only the contract's `GET` paths, with 404 or 405 for anything else;
    - upstream `Host` exactly `127.0.0.1:<port>`, with `Origin`, `Forwarded` and `X-Forwarded-*` dropped (the
      service rejects them; `axum-reverse-proxy` adds `X-Forwarded-Host`);
    - unbuffered SSE on `/events`: no compression, `Cache-Control: no-cache`, no client timeout, and a clean close
      when the browser disconnects;
    - discovery and supervision from the core.
  - **No `EventSource`** in the HTTP adapter: it cannot read a refused stream's `{ status, body }`, and it re-sends
    `Last-Event-ID` on its own. The adapter streams SSE over `fetch`, parses the frames itself, reconnects under its
    own control, and shares one upstream stream per scope (the HTTP/1.1 limit of about 6 connections per origin).
  - Stub notes: deterministic resume from `streamCursor` or `Last-Event-ID`; prefer start-up scenario selection over
    stub headers, which a header-allowlisting proxy drops; assert forwarding with `/__stub/last-request`.
  - Shell notes: `mode: 'dashboard'` (no picker or open-project dialog, their intents ignored, `/projects`
    canonicalised to `/missions`); hash routing as the de facto contract; a synchronous `routeChanged` handled with
    history *replace*; a route equal to the current one skipped.
  - Core notes: `forward()` sends exactly `Host` plus `Accept`, refuses unsafe targets and puts no cap or deadline
    on the body; it never sends `Last-Event-ID`, so resume uses `streamCursor` (mission-scoped streams only); there
    is no public route matcher yet (#31); re-read `ready_endpoint()` on each status transition.
  - Acceptance:
    - a non-loopback bind is refused;
    - a foreign Host and a foreign Origin each get a 403;
    - upstream requests carry the exact Host, no Origin, and no `Forwarded` or `X-Forwarded-*`, asserted against the
      stub;
    - a non-contract path or method is refused;
    - the first SSE event reaches the browser within 100 ms;
    - end-to-end against the stub.
- **#18** (parent epic) roll-up acceptance that falls to this host: with no binary, a degraded start without a crash;
  on a digest mismatch, contract-mismatch degraded mode; and the three proxy items above.
- Operator notes (relayed): number 017 for #21 if separate from #20; post-005 names; service facts from research 025;
  op 004 on `main`; profile-neutral scope (#52, PR #96).

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #20 / triage 016 | issue / record | sibling, separate mission | The desktop host. It has a different adapter (IPC) and a different security proof (CSP, no webview network), plus installers. Triage 016 also carries the `Gate: rust` and `default-members` decision (with #27 folded in by triage 007), which this host's build inherits. |
| #18 | epic (open) | parent | This mission delivers the #21 row and its share of the roll-up. The epic stays open. |
| Triage 005, PR #95 | record, design PR (open) | lands before | The rename. This mission's names assume it is on `main`. |
| Triage 006, PR #91 | record, design PR (open) | lands before | `routes::classify` is #31's route matcher, which the proxy uses to forward only contract `GET` paths. Any target `forward()` refuses classifies as no match (SPEC-3-01). Also adds the terminal status after a panic. |
| Op 004 (#62), PR #65 | op (on `main`) | done | No dependency left. |
| Triage 007 (#27) | record (fold into 016) | indirect | Item 3 (an `apps/*` `test` script joins `Gate: unit-tests`) is a choice this mission makes on purpose for the dashboard web package. |
| Triage 009, PR #68 | mission design (open) | overlap | An explicit `ShellOptions` and the `routeChanged` push or replace decision. This host mounts through that API. |
| #15 | issue (open) | out of scope, adjacent | Fonts, tokens and the dashboard CSP (`default-src 'none'`…). This mission serves the bundle; #15 decides what it loads. |
| #22 | issue (open, `blocked`) | out of scope | Real-service wiring, install convention, liveness. Research 025 §7: the service's own Host and Origin rules match #21's proxy rules ("No change"). |
| #31 | issue (open) | out of scope | Triage 006. |
| #70, #80 | epic, issue (open) | downstream | Read-only tool health in the dashboard "without widening the proxy" builds on this host. |
| #52, PR #96 | issue, design PR (open) | process | Path routing would send `apps/dashboard/server/**` to the Rust profile. The TypeScript adapter goes elsewhere. The scope names no profile. |
| `apps/dashboard/server` | code (on `main`) | starting point | A compile-only placeholder crate with an empty `main`. |
| Core `forward.rs` and `routes.rs` | code (on `main`) | consumer | `forward()` and `upstream_request_headers` exist, the safe-target rules are as #21 states, and no public matcher exists yet. |
| `studio-stub` | code (on `main`) | test fixture | Already has cursor resume, `/__stub/last-request` (sensitive values withheld) and start-up scenario selection (`Fixtures::with_selections`). The stub notes may need no new stub code. |

## Decision and class

**Decision: `mission`, class `cross-runtime-contract`. Separate from #20 (triage 016).**

Why a mission:

- **New public surface:** a local HTTP server and its URL space.
- **A new client adapter** with its own SSE framing, reconnect and stream-sharing policy.
- **Security behaviour** that the constitution's principle II requires of every host server.
- **Several user stories:** browse in a browser, survive disconnects and resume, degraded start.
- **Design questions left for the plan:** hand-rolled `GET` proxy or a library plus header stripping; body limits;
  the reconnect and backoff policy; how the bundle is built and served.

Why `cross-runtime-contract`: the proxy (Rust) and the HTTP adapter (TypeScript) are the two sides of one interface.
That interface covers which paths are forwarded, how the 403/404/405 refusals and the service's
`503 stream_capacity_reached` look to the adapter, how SSE frames and the refused-stream `{ status, body }` reach
it, and the `streamCursor` resume. Both sides must be tested against the same fixtures (principle III).

The security boundary (loopback bind, Host and Origin checks, header stripping, DNS rebinding) would point to
`governance-security`. It is covered by the `security` area, which puts the security lens into the squad and the
phase review. The landing review is the same.

It is not `architectural`: the hosts sit where #18's target architecture already puts them, and `forward()` was
built for this host.

Why not one mission with #20: see triage 016. The two share no interface and no acceptance item, and #21 says they
run in parallel.

Areas:

- `frontend`: the HTTP adapter, the web entry and the dashboard-mode mount.
- `rust-host`: the axum server, proxy, supervision and status bridge.
- `contract`: forwarded routes, refusals, SSE frames and resume.
- `security`: bind, Host and Origin, headers, rebinding, body limits.
- `ci-perf`: the 100 ms latency test must be deterministic and cheap; gate wiring.
- `docs-hygiene`: README and the run instructions.

`a11y` and `visual` are not proposed: no screen or shell element changes.

Semver `minor`: a new host, nothing removed.

## Scope

In scope:

1. **The server** in `apps/dashboard` (`studio-dashboard`, Rust in `server`): binds `127.0.0.1` only and refuses any
   other bind, with no widening flag. Its own Host allowlist and Origin check return 403 for foreign values. It
   serves the bundle from the same origin.
2. **The proxy:** forward only the contract's `GET` paths, through `studio-core` `forward()` and the 006 route
   matcher; anything else gets 404 or 405. Upstream, the `Host` is exactly `127.0.0.1:<port>`, with no `Origin`,
   `Forwarded` or `X-Forwarded-*`. The proxy sets its own body size and time limits (`forward()` has none), except
   on `/events`. It re-reads `ready_endpoint()` on each status transition.
3. **Unbuffered SSE on `/events`:** no compression, `Cache-Control: no-cache`, no client timeout, and the upstream
   closed cleanly when the browser disconnects.
4. **The HTTP adapter of `MissionStatusClient`** (in `apps/dashboard`): SSE over `fetch` with its own frame parser,
   a refused stream surfaced as `{ status, body }`, controlled reconnect and resume through `streamCursor`, a full
   refetch on an unscoped reconnect, and one upstream stream per scope shared across listeners.
5. **Shell wiring:** `mode: 'dashboard'`; hash routing; history replace for a synchronous `routeChanged`; a route
   equal to the current one skipped; the degraded and contract-mismatch copy through `setCopy`.
6. **Degraded modes** (#18): with no binary, a degraded start without a crash; contract-mismatch degraded mode on a
   digest mismatch.
7. **All #21 acceptance as tests against `studio-stub`:** forwarding asserted through `/__stub/last-request`, and
   scenarios chosen at start-up, not through stub headers. Stub changes only where a test needs one.
8. **Packaging:** the decision whether the dashboard web package joins `Gate: unit-tests` (triage 007 item 3),
   consistent with the `default-members` and `Gate: rust` shape that triage 016 sets.

Out of scope:

- #20: the desktop host, triage 016.
- #22: real-service wiring, install convention, liveness.
- #15: fonts, tokens and the CSP content.
- #31: triage 006, which owns the route matcher itself.
- #27: folded into 016.
- #70, #80: tool health.
- Any write path, any change to the Java service, any screen change in `packages/mission-ui`.
- Any listen address other than loopback, and any authentication scheme.

## Risks and open questions

- **005 and 006 must land first.** This record uses `studio-*` names that exist only on PR #95. The proxy's path
  filter needs 006's public route matcher (PR #91). Without 006, the spec would have to hand-roll a matcher, which
  duplicates #31 and drifts from the core's table. The orchestrator should not start implementation before both
  are on `main`. If 006 slips, the operator decides whether to wait or to accept a local matcher with a sunset.
- **Shared files with 016.** Both missions edit the root `Cargo.toml`, `Cargo.lock`, `.github/workflows/ci.yml`,
  `pnpm-workspace.yaml`, `package.json`, `pnpm-lock.yaml` and `README.md`. Triage 016 sets the `Gate: rust` and
  `default-members` shape. Landing 016 first, then rebasing 017, avoids two competing gate designs.
- **Shell API overlap with 009 (PR #68).** The dashboard mount depends on 009's explicit `ShellOptions` and its
  `routeChanged` decision. "Skip a route equal to the current one" may already be a shell behaviour after 009; the
  spec checks before adding it to the host.
- **The 100 ms SSE criterion** is a timing test. It needs a measured, non-flaky form (for example a timestamped
  stub event and a bounded tolerance on a loaded CI runner), or the `ci-perf` lens will reject it.
- **DNS rebinding and the Host allowlist.** The allowlist must cover the forms a browser sends for a loopback URL
  (`127.0.0.1:<port>`, `localhost:<port>`). `[::1]` is out, given the IPv4-only bind. The Origin rule must accept a
  missing Origin on same-origin `GET` while refusing foreign ones. The spec states each case as a test.
- **Service facts (research 025 §7).** The pinned rc.5 service accepts `Host` `127.0.0.1:<port>` or
  `localhost:<port>`, and an `Origin` only if same-origin. The proxy's rules satisfy this. Streams are capped at 128,
  with `503 stream_capacity_reached` above that, so stream sharing in the adapter matters. On macOS after rc.5 there
  is no native binary; at rc.5 there is none for x64. The degraded copy must say so.
- **Implementer routing (#52).** Phases should separate the `server` Rust work from the TypeScript adapter where
  practical. The record names no profile.
