# Quickstart: Dashboard host (017)

Validation guide. Paths are relative to the repository root; `<project-root>` is a Spec Kitty project of your
choice (for the stub, any existing directory).

## Prerequisites

- Rust toolchain from `rust-toolchain.toml`; Node 22.22.2 and pnpm 11.18.0; `pnpm install --frozen-lockfile`.
- Missions 005, 006, 009 and 014 and op 034 (#225) on `main` (016 is not a prerequisite, operator decision G3 a).

## Build

```bash
cargo build -p studio-dashboard -p studio-stub
pnpm --filter @ocelle/studio-dashboard-web build      # dormant gate dashboard-e2e: fails until #9-#14 (research D-17)
```

Build the server and the bundle from the same checkout; a server and a bundle from different checkouts are not
supported (research D-18).

## Run against the stub

```bash
STUDIO_MISSION_STATUS_SERVICE="$PWD/target/debug/studio-stub" \
  target/debug/studio-dashboard --project-root <project-root> --web-root apps/dashboard/web/dist
# prints: studio-dashboard: http://127.0.0.1:6280/
```

While `dashboard-e2e` is dormant (until #9 to #14) the bundle does not build, so opening the printed URL shows the
missing-bundle answer: a `404` JSON problem titled "Dashboard bundle not built; see the README". The API and the
status stream work meanwhile, for example `curl http://127.0.0.1:6280/__studio/status` prints the status frames.

After #9 to #14: open the printed URL. Expected: the shell in dashboard mode on `#/missions`, the stub's missions,
stream changes appearing without a reload (US1).

## Validation scenarios

| Scenario | Command | Expected |
|---|---|---|
| Security rules (US2, SC-002) | `cargo test -p studio-dashboard --test security --test forwarding` | foreign Host/Origin `403`, cross-site `Sec-Fetch-Site` `403` (navigation to a bundle path allowed), no-match `404`, non-GET `405`, unsafe target and bundle traversal `404`, upstream headers exactly `Host` + `Accept` on a request whose stub record matches its path and query (the stub's opt-in query recording, research D-10), stub request counter unchanged on every refusal |
| Read limits (US2-7) | `cargo test -p studio-dashboard --test limits` | `502`/`504` `transport` before the body, abort after it |
| CLI and bind (FR-001, FR-002, US5-2) | `cargo test -p studio-dashboard --test cli` | `bind_loopback` refuses non-`127.0.0.1`; `--host` exits 2; missing or non-directory project root exits 2; port in use exits 1 naming the port; `--help` lists exactly four options |
| Relay, status, shutdown (FR-008, FR-010, FR-021) | `cargo test -p studio-dashboard --test events --test status --test shutdown --test serve` | keep-alive only at frame boundaries, upstream dropped within 2 s, relay ends on a generation change, more than 64 transitions handled, both streams end on shutdown, partial header closed |
| Shared fixtures (FR-016) | `cargo test -p studio-dashboard --test fixtures` and `pnpm --filter @ocelle/studio-dashboard-web test` | both sides pass on `apps/dashboard/fixtures/` |
| Web typecheck | `pnpm --filter @ocelle/studio-dashboard-web typecheck` | `svelte-check` with no error or warning |
| Adapter and entry units (FR-011–FR-015) | `pnpm --filter @ocelle/studio-dashboard-web test` | routes, parser, sharing, join rule, stream outcomes, backoff, reducer, copy, routing, entry order, host members |
| Latency, reconnect, degraded, shutdown (SC-003–SC-007) | `pnpm --filter @ocelle/studio-dashboard-web test:integration` | median first event ≤ 100 ms, every sample ≤ 500 ms; K streams for K scopes; zero lost/repeated events; the four real-condition degraded rows; no service process after SIGINT/SIGTERM |
| Browser end-to-end (SC-001, SC-006 banner) | `pnpm --filter @ocelle/studio-dashboard-web e2e` | nine reads and five `Change` kinds in Chromium; banners rendered (dormant `dashboard-e2e`, not run until #9-#14) |

## CI

`Gate: dashboard` builds the two binaries and runs `typecheck`, the unit tests and the integration tests; `Gate: rust`
runs the server's Rust tests (with the `test-seams` feature, research D-16) and holds the upstream-header plant;
`dashboard-e2e` (bundle build and Playwright) is dormant in `gates/dormant.json` until #9 to #14. Budgets and plants
are in `docs/ci.md`.
