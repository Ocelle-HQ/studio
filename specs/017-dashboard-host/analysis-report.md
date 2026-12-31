---
analyzed_at: 2026-12-31T16:16:53Z
input_digest: sha256:8e0f1fe440da8ec916e6a2b151ac395266bcd09a080a4e86f03d2403e525bc37
critical: 0
high: 1
medium: 2
low: 1
coverage: 100
---

## Specification Analysis Report

Feature: `specs/017-dashboard-host` (Studio #21). Artifacts analysed: spec.md, plan.md, tasks.md, data-model.md,
research.md, contracts/{proxy-adapter,status-stream,degraded-copy}.md and quickstart.md, against
`.specify/memory/constitution.md`. This run follows 834171b, which applied the drift-main gate (G1 a, G3 a, G4 a,
recorded at 0e4b076) and the drift fixes against `main` 36397b6 (merged into this branch). No `before_analyze` or
`after_analyze` hook is registered in `.specify/extensions.yml`. Operator decisions A1, T1, K1 to K5, L1, F-1, G1 a,
G3 a and G4 a stand and are not findings. The rows marked "Deferred (A1)" count as covered by that record. Phase 1
stopping in T001 until op 034 (#225) is on `main` is by design (G1 a), so it is not a finding.

The artifacts were checked against the code on `main` where they name it:

- `crates/studio-core`: `classify`/`RouteMatch` (unsafe target is `NoMatch`), `DegradedReason::SupervisorPanicked`,
  `Actual::PinUnreadable`, `MissingReason` (three variants, `#[non_exhaustive]`), `SupervisionState::Ready {
  endpoint }`, `CoreStatus.generation` and `left_initial_start`, `connection_state_hint`, and
  `ServiceEndpoint::loopback(port) -> Result<Self, EndpointError>` (port 0 refused, generation 0). Also
  `upstream_request_headers` (exactly `Host` and `Accept`), `Subscription` (broadcast of capacity 64), and
  `sse::FrameReader::feed`, `IdField`, `FrameError::{TooLarge, Malformed}` and `FRAME_CAP` (1 MiB), with `relay`
  private. All match.
- `crates/studio-stub`: `Options { port, heartbeat, time_scale }` and `app(fixtures, options)`, built as struct literals
  in both `tests/common/mod.rs` files (so the `Additions`/`app_with` design is needed and sound). Also `run_server`,
  `--heartbeat-ms`, `--time-scale` and `--openapi`, and the first two `delayMs` of `changes.json` (0 and 250, so
  `--time-scale 4` gives the 1 s gap). All match. `/__stub/last-request` records `path` only; see I1.
- `tooling/speckit` and `.specify/extensions/story`: `story-suites.mjs` (`SUITES`, shared inputs, cargo ownership of
  `apps/dashboard/server/**`, `gates/plants/**` → `node`), `test_pathspec` (no entry for `launcher.ts`, as T001 says),
  `tdd-check.sh`'s "final tests on scaffold" check and `story-test.sh`'s zero-tests-is-2 rule. All match. Running
  `route-implementer.mjs 1..7` without `--record` routes phases 2 to 4 to `rust-randy` (`stack:rust-randy`), phase 1 as
  `mixed` and phases 5 to 7 as `unmatched` (default profile). The full first-line paths work.
- `.github/workflows/ci.yml`: the proof-leg `include` keys (`gate`, `timeout`, `pnpm`, `fetch`, `install`, `jobs`,
  `deadline_ms`), both `matrix.gate == 'rust'` steps by name, `all.needs`, and `Gate: rust`'s `cargo test --workspace
  --frozen`. All match T073 and D-14.
- `scripts/gate-proof/gate-proof.test.mjs`: the test names T082 and T073 cite exist, `activePlantDirs` holds the
  sorted list T082 extends, and `writeFragments` iterates `activePlantDirs`. All match.
- Pins: `hyper =1.13.1`, `axum =0.8.9`, `http 1.5.0` and `bytes 1.12.1` in `Cargo.lock`, `svelte 5.60.2`,
  `@sveltejs/vite-plugin-svelte 6.2.4`, `vitest 4.1.11`, `@playwright/test 1.62.1`, `lit 3.3.3`. Also
  `packages/mission-shell`'s `routeChanged(route, change?: { readonly replace: boolean })`, the optional settings
  members (G4 a), `setCopy`/`ShellCopyOverrides`, and the README `Gate: unit-tests` row. All match.

**Prior findings (4214653), status:**

- U2 (LOW): resolved. The tasks gate row in approvals.md (a39598c, with the operator id) names A1 and T1.
- U1 (MEDIUM): T001 (c2) is unchanged, so the finding stays below as U1.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I1 | Inconsistency | HIGH | tasks.md:L326-335 (T018); plan.md:L268-269 (phase 3, `tests/forwarding.rs`); quickstart.md:L40; `crates/studio-stub/src/lib.rs` `record` (`let path = req.uri().path()`, entry `{"method","path","headers"}`) | T018 asserts that the stub's `last-request` "path and query equal the request's (checked first)". The plan and quickstart say the same. On `main`, `/__stub/last-request` records only `req.uri().path()`, which has no query string. So the query half of T018 cannot be observed. No task adds query recording to the stub: phase 2 (T008-T012) adds only the counter, gauge, capacity and send log, and phase 3 touches only `apps/dashboard/server/**`. FR-017 allows a stub change "only where a test needs one", but this needed change is not planned. As written, T018 cannot go green in phase 3 without a stub edit outside the phase's paths, or without weakening the assertion. | Either add query recording to phase 2: a `query` field in the `last-request` entry, a case in T009 or a new stub test, and T011 or T012 implementing it. Or reword T018, plan phase 3 and quickstart to check the path through `last-request` and the query another way, for example through the stub's selected `200` body for a query-dependent read. |
| I2 | Inconsistency | MEDIUM | tasks.md:L286-288 (T015: `seams.rs` behind `#[cfg(feature = "test-seams")]` with `Seams`, `Platform`, `CoreSource`, `ScriptedCore`); plan.md:L191; tasks.md:L405-408 (T031 `map_status(..., platform: Platform, ...)`), L378-382 (T029 `ServerState`); data-model.md:L28-30 (`ServerState.core` = `CoreSource`, "real ... or, with the `test-seams` feature only, scripted"; `ServerState.platform`); research.md:L459-465 (D-16) | T015 and the plan's tree put `Platform` and `CoreSource` entirely behind `test-seams`. But the always-compiled server uses both. `ServerState.core` is a `CoreSource` and `ServerState.platform` holds the platform (data-model.md). `status.rs`'s `map_status` takes a `Platform` (T031), and `serve` uses the real platform (T029). Built literally, the plain `cargo build -p studio-dashboard` that T002, T030 and CI's `dashboard` build step run would not compile. D-16 implies the intended split: only `Seams`, `CoreSource::Scripted`/`ScriptedCore` and `serve_with_seams` are feature-gated. | In T015 and the plan's tree, keep `Platform` and `CoreSource` (with `Real`) in the always-compiled code. Gate only `Seams`, the `Scripted` variant with `ScriptedCore`, and `serve_with_seams` behind `#[cfg(feature = "test-seams")]`, as D-16 and data-model.md describe. |
| U1 | Underspecification | MEDIUM | tasks.md:L99-113 (T001 (c1)-(c2)), L541-543 (T055), L557-568 (T056), L602-605 (T065), L624-632 (T082 before T066-T071); `tooling/speckit/bin/story-test.sh` header ("zero tests" is 2) | Unchanged from the prior run. T001 (c2) checks only one case: `vitest.integration.config.ts` exists (phase 6, after T056) and `test/integration/` holds no `*.test.ts`. It does not ask how op 034's dashboard web suite treats the integration leg when the config itself is absent. That happens at the base and HEAD of phases 1 and 5, and on phase 6's base in its final-tests-on-base run. If op 034 runs the leg whenever the suite is selected, T007, T055 or T065 could come out 2. T001's general stop rule would catch that only as an operator stop at those tasks, not in advance. | Extend T001 (c2): the integration leg gives no exit 2 when no `test/integration/**/*.test.ts` exists, whether or not the config exists. Name the worktrees: phases 1 and 5, phase 6 base, and phase 7's red commit. |
| I3 | Inconsistency | LOW | tasks.md:L439-445 (T035 "through `studio_core::sse::FrameReader::feed`"); contracts/proxy-adapter.md:L64-72 ("Adapter framing", "the rules of `studio_core::sse::FrameReader`"); `crates/studio-core/src/sse.rs` `feed` ("On an error, the frames that completed before it are lost; use `FrameReader::feed_partial` to keep them") and `push` (a leading UTF-8 BOM is skipped) | T035 drives every `sse-frames.json` case through `feed`. For a case where good frames and an over-1 MiB or invalid-UTF-8 line arrive in the same chunk, `feed` returns only the error, while the adapter delivers the earlier frames. One expected frame list cannot then match both readers. Also, the contract's framing rules claim to be `FrameReader`'s but omit its leading-BOM skip, so the TypeScript parser may differ on that input with no fixture case to catch it. | Name `feed_partial` in T035 (frames completed before the error, then the error). Either add the BOM rule and a case to contracts/proxy-adapter.md §4 and D-13, or state that a BOM is out of scope for the adapter. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 server binary, project root, port in use | Yes | T015, T020, T023, T029, T080 | |
| FR-002 loopback-only bind | Yes | T015, T020, T024 | |
| FR-003 Host allowlist | Yes | T003, T017, T025 | trailing dot, `[::1]`, no Host, two Hosts, case-insensitive name |
| FR-004 Origin and `Sec-Fetch-Site` | Yes | T003, T017, T025 | `file://`, two Origins, two `Sec-Fetch-Site`, navigation exception |
| FR-005 path and method rules | Yes | T017, T025 | unsafe targets match `forward.rs` `is_safe_target`; `HEAD` refused |
| FR-006 upstream headers, response allowlist | Yes | T018, T026, T075 | header half matches `upstream_request_headers`; query half see I1 |
| FR-007 read limits, `/events` exempt | Yes | T019, T026, T033, T037 | |
| FR-008 unbuffered `/events`, disconnect bound | Yes | T033, T037 | |
| FR-009 not-ready local answers, degraded table, current endpoint | Yes | T003, T018, T022, T026, T027, T032, T036, T059, T061, T070 | |
| FR-010 await `stop()` on signal | Yes | T034, T038, T071 | |
| FR-011 HTTP adapter reads | Yes | T042, T048, T049, T054 | |
| FR-012 SSE over fetch, framing | Yes | T043, T048, T050, T035 | see I3 |
| FR-013 shared streams, resume, join rule | Yes | T044, T048, T052 | |
| FR-014 connection state | Yes | T047, T053 | |
| FR-015 web entry, routing, copy, host members | Yes | T057, T058, T060, T062, T063, T064 | `replace` read unconditionally (009 on `main`) |
| FR-016 shared fixtures, both runtimes | Yes | T002, T003, T004, T005, T006, T022, T035, T048 | |
| FR-017 #21 acceptance against stub | Yes | T009, T010, T017-T020, T066-T072, T082 | browser run Deferred (A1) |
| FR-018 gates | Yes | T073, T074, T079, T080, T082 | `Gate: rust` and the README row as on `main` (G3 a) |
| FR-019 README | Yes | T080 | |
| FR-020 mission-ui/mission-shell unchanged | Yes | Rules, T002, T040, T064 | |
| FR-021 host status stream | Yes | T031, T032, T036, T046, T053 | |
| SC-001 nine reads, five Change kinds in a browser | Yes | T072, T081 | browser run Deferred (A1), recorded as not run in T081 |
| SC-002 a test per security rule, zero forwarded | Yes | T017, T018, T020, T075 | |
| SC-003 first-event latency | Yes | T010, T012, T067 | |
| SC-004 K upstream streams for N listeners | Yes | T044, T068 | |
| SC-005 no loss or repeat, one `resync` | Yes | T044, T069 | |
| SC-006 seven degraded rows, transition and recovery | Yes | T032, T059, T069, T070, T072 | rendered banner Deferred (A1) |
| SC-007 no service process after signal | Yes | T071 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Config.project_root` | data-model.md:L9 | T015, T023 | consistent (exit 2, names the option, not the path; T020) |
| `Config.port` | data-model.md:L10 | T015, T023 | consistent; the default `6280` is stated by the README (T080), not asserted by a test |
| `Config.web_root` | data-model.md:L11 | T015, T023, T028 | consistent |
| `Config.read_limits` | data-model.md:L12 | T015, T023, T026, T037 | consistent (no option; not applied to `/events`) |
| `Config.header_read_timeout` | data-model.md:L13 | T015, T023 | consistent (T021) |
| `ServerState.bound_port` | data-model.md:L27 | T025, T029 | consistent |
| `ServerState.core` | data-model.md:L28 | T029 | cited; T015 gates its type `CoreSource` behind `test-seams` (I2) |
| `ServerState.status` | data-model.md:L29 | T026, T029 | consistent (re-read per request) |
| `ServerState.platform` | data-model.md:L30 | T029 | cited; T015 gates `Platform` behind `test-seams` (I2) |
| `ServerState.shutdown` | data-model.md:L31 | T029, T038 | consistent |
| `StatusMessage.state` | data-model.md:L47 | T031, T036 | consistent (`null` only for host stop) |
| `StatusMessage.cause` | data-model.md:L48 | T031, T036 | consistent (six values plus `null`) |
| `StatusMessage.macos` | data-model.md:L49 | T031 | consistent |
| `StatusMessage.generation` | data-model.md:L50 | T031 | consistent (`CoreStatus.generation`, never `endpoint.generation()`) |
| `Local answer.status` | data-model.md:L73 | T027 | consistent |
| `Local answer.marker` | data-model.md:L73 | T027 | consistent (four markers) |
| `Local answer.problem` | data-model.md:L73 | T027 | consistent (`cause` only on `degraded`) |
| `SharedStream.key` | data-model.md:L83 | T052 | consistent |
| `SharedStream.listeners` | data-model.md:L84 | T052 | consistent |
| `SharedStream.startCursor` | data-model.md:L85 | T052 | consistent |
| `SharedStream.resumeCursor` | data-model.md:L86 | T052 | consistent (`log-truncated` has `cursor: null` in the port) |
| `SharedStream.delivered` | data-model.md:L87 | T052 | consistent |
| `SharedStream.generation` | data-model.md:L88 | T052 | consistent |
| `SharedStream.phase` | data-model.md:L89 | T052 | consistent |
| `SharedStream.retry` | data-model.md:L90 | T052 | consistent (D-06 values in T045) |

Every constrained field has an implementing-task citation, and no field citation is unresolved. No task-stated
length, nullability or enum constraint contradicts data-model.md. I2 is a type-visibility conflict, not a field
constraint.

**Constitution Alignment Issues:** none found.

- I, II, III, V, VI, VII and X hold in the plan and tasks. II: loopback bind, own Host, Origin and fetch metadata
  checks, no Spec Kit or project file read, and seams only under a non-default feature. VI: the new package is
  `@ocelle/studio-dashboard-web` and the crate is `studio-dashboard`. The existing `@moes-media/*` names are left to
  the rename PR.
- IV: operator decision L1 knowingly does not follow the shell README's SHOULD for external links. That README is not
  the constitution. No new UI surface.
- VIII: every phase has a red commit or a planned one, with Rust red tests in `tests/`. T082 is the only planned edit
  of an existing test, and it removes no assertion. The A1 and T1 decisions now carry the operator id in approvals.md
  (tasks gate), and so do G1 a, G3 a and G4 a (drift-main gate).
- IX: the drift-main gate is recorded with the operator id at 0e4b076. Agents merge nothing.

**Unmapped Tasks:** none. T001 (preconditions) serves every phase. T006 serves FR-016. T082 serves FR-017 and FR-018.

**Checks not run:** `pnpm run hygiene` and the package scripts were not run in this analysis, because `node_modules` is
absent in this worktree. This analysis records nothing as passing for them. No cargo build or test was run. The code
checks above are reads of the source on `main`, plus `route-implementer.mjs` run without `--record`.

**Metrics:**

- Total Requirements: 28 (FR-001 to FR-021, SC-001 to SC-007)
- Total Tasks: 82 (T001-T082)
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- There is no CRITICAL finding. One HIGH finding (I1) should be fixed before `/speckit-implement` reaches phase 2,
  because its fix probably belongs in phase 2's stub additions. Manually edit tasks.md (T009/T011 or T018), plan.md
  phase 2 or 3 and quickstart.md, then re-run this analysis.
- I2 (MEDIUM): manually edit T015 and plan.md's source tree so that only `Seams`, `ScriptedCore`/`Scripted` and
  `serve_with_seams` are feature-gated.
- U1 (MEDIUM): extend T001 (c2) to cover the case where the config is absent. Otherwise, accept that a differing op
  034 surfaces as an operator stop at T007, T055 or T065.
- I3 (LOW): name `feed_partial` in T035, and state the BOM rule in contracts/proxy-adapter.md §4.
- Phase 1 waits for op 034 (#225) on `main` (G1 a). T001 checks its rules then.
