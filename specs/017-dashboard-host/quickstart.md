# Quickstart: Dashboard host (017)

Validation guide. Paths are relative to the repository root; `<project-root>` is a Spec Kitty project of your
choice (for the stub, any existing directory).

## Prerequisites

- Rust toolchain from `rust-toolchain.toml`; Node 22.22.2 and pnpm 11.18.0; `pnpm install --frozen-lockfile`.
- Missions 005, 006 and 016 on `main`.

## Build

```bash
cargo build -p studio-dashboard -p studio-stub
pnpm --filter @ocelle/studio-dashboard-web build      # dormant until #9-#14 (research D-17)
```

## Run against the stub

```bash
STUDIO_MISSION_STATUS_SERVICE="$PWD/target/debug/studio-stub" \
  target/debug/studio-dashboard --project-root <project-root> --web-root apps/dashboard/web/dist
# prints: studio-dashboard: http://127.0.0.1:6280/
```

Open the printed URL. Expected: the shell in dashboard mode on `#/missions`, the stub's missions, stream changes
appearing without a reload (US1).

## Validation scenarios

| Scenario | Command | Expected |
|---|---|---|
| Security rules (US2, SC-002) | `cargo test -p studio-dashboard --test security --test forwarding` | foreign Host/Origin `403`, no-match `404`, non-GET `405`, unsafe target `404`, upstream headers exactly `Host` + `Accept`, zero forwarded requests on refusals |
| Non-loopback bind (FR-002) | `cargo test -p studio-dashboard --test cli` | `bind_loopback` refuses non-`127.0.0.1`; `--host` exits 2 |
| Shared fixtures (FR-016) | `cargo test -p studio-dashboard --test fixtures` and `pnpm --filter @ocelle/studio-dashboard-web test` | both sides pass on `apps/dashboard/fixtures/` |
| Adapter units (FR-011–FR-014) | `pnpm --filter @ocelle/studio-dashboard-web test` | parser, sharing, join rule, backoff, reducer, copy |
| Latency, reconnect, degraded, shutdown (SC-003–SC-007) | `pnpm --filter @ocelle/studio-dashboard-web test:integration` | median first event ≤ 100 ms, every sample ≤ 500 ms; K streams for K scopes; zero lost/repeated events; six degraded rows; no service process after SIGINT/SIGTERM |
| Browser end-to-end (SC-001) | `pnpm --filter @ocelle/studio-dashboard-web e2e` | nine reads and five `Change` kinds in Chromium (dormant until #9-#14) |
| Port in use (US5-2) | start two dashboards on the same `--port` | the second exits 1 naming the port |

## CI

`Gate: dashboard` runs the build, unit, integration and (when re-activated) e2e steps; `Gate: rust` runs the server's
Rust tests. Budgets and the plant are in `docs/ci.md`.
