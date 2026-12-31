---
analyzed_at: 2026-12-31T16:24:51Z
input_digest: sha256:1cbb380ae4aa97bfea2b814cb90dd8f612f0ed4b773c9140400b1b136864072f
critical: 0
high: 0
medium: 0
low: 2
coverage: 100
---

## Specification Analysis Report

Feature: `specs/017-dashboard-host` (Studio #21). Artifacts analysed: spec.md, plan.md, tasks.md, data-model.md,
research.md, contracts/{proxy-adapter,status-stream,degraded-copy}.md and quickstart.md, against
`.specify/memory/constitution.md`. This run follows ed4ceed, which addressed the findings of the previous analysis
(fe87bf3). No `before_analyze` or `after_analyze` hook is registered in `.specify/extensions.yml`. Operator decisions
A1, T1, K1 to K5, L1, F-1, G1 a, G3 a and G4 a stand and are not findings. The rows marked "Deferred (A1)" count as
covered by that record. Phase 1 stopping in T001 until op 034 (#225) is on `main` is by design (G1 a), so it is not a
finding.

**Which `main`:** the local `main` branch in this repository is stale (ed2db7f), so the code was read at
`origin/main` 36397b6, which this branch contains. The remote `main` is now 9013b30 (fetched to `FETCH_HEAD` only, no
ref updated). It is one docs commit (a landing record) past 36397b6 and changes none of the paths the artifacts cite.

**Prior findings (fe87bf3), checked against the code on `main`:**

- I1 (HIGH): resolved. `crates/studio-stub/src/lib.rs` `record` builds the entry `{"method","path","headers"}` from
  `req.uri().path()`, and `req.uri().query()` is available in the same layer (the router already reads it for
  `missionId` and `streamCursor`), so T084 can add the raw `query`. Making it opt-in through `Additions.record_query`
  is needed and sound: `crates/studio-stub/tests/guard.rs` `last_request_records_the_previous_api_call` sends
  `?limit=5` and pins the whole entry with `assert_eq!` against `{ method, path, headers }`, so an always-on `query`
  key would break that existing test. T083 asserts the default shape through `app_with` with `Additions::default()`,
  and `app` keeps delegating with the default. T008 declares the field, so T083 compiles on the scaffold and fails on
  assertions. T016 sets the field, and T018 lists T084 as a prerequisite. Plan phase 2 (three red files), quickstart
  and research D-10 agree. FR-017 ("stub code changes only where a test needs one") holds, because T018 needs it.
- I2 (MEDIUM): resolved. T015, T029, plan.md's tree, data-model.md `ServerState.core` and `ServerState.platform`, and
  D-16 now all say the same thing. `Platform` and `CoreSource::Real` are always compiled. Only `Seams`, `ScriptedCore`,
  `CoreSource::Scripted` and `serve_with_seams` sit behind `test-seams`. T015 requires both builds, with and without
  the feature, to compile.
- U1 (MEDIUM): resolved. T001 (c2) now covers zero integration tests whether or not
  `vitest.integration.config.ts` exists. It names the runs: phase 1 and phase 5 red, base and HEAD; phase 6's
  final-tests-on-base run, red and HEAD; and phase 7's red commit of T082.
- I3 (LOW): resolved. In `crates/studio-core/src/sse.rs`, `feed_partial(&mut self, bytes, out: &mut Vec<Frame>) ->
  Result<(), FrameError>` appends the completed frames before it returns the error, and `feed` drops them. T035 and
  D-13 now use `feed_partial`. The contract's BOM rule matches `push`: one BOM is skipped only at the very start, also
  when it is split across chunks, and a partial BOM is replayed into the line. A later BOM stays part of its line, as
  the core test `a_bom_is_honoured_only_at_the_start_also_when_split` shows. A line that is not valid UTF-8 gives
  `FrameError::Malformed` (`std::str::from_utf8` in `end_line`), which matches the new contract item and the fixture
  cases in T003.

The rest of the code checks made in fe87bf3 still hold, because no cited path has changed on `main` since 36397b6.
They cover the `studio-core` types and functions, the stub's `Options`/`app`, the `tooling/speckit` and story
scripts, the `ci.yml` proof-leg keys, `gate-proof.test.mjs`, and the pins and `mission-shell` members.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U2 | Underspecification | LOW | tasks.md:L205-212 (T005 chunk encoding); tasks.md:L186-191 (T003 `sse-frames.json` cases "good frames followed in the same chunk by a frame over 1 MiB"); research.md:L366-373 (D-13); contracts/proxy-adapter.md:L119 (§7) | The encoding of an `sse-frames.json` chunk is stated only in T005: "arrays of strings" plus a `{"repeat","count"}` descriptor and a `{"hex"}` descriptor that "both readers expand". Neither D-13 nor contract §7 records it. It does not say whether one chunk can join several parts. The case where good frames and then a frame over 1 MiB arrive in the same chunk needs a chunk made of a string followed by a `repeat` descriptor. If each chunk is a single string or a single descriptor, the two readers (T035 Rust and T048 TypeScript) may each invent their own composition, or the case quietly splits into two chunks and stops testing `feed_partial`. | State the chunk grammar in research D-13 (or contract §7) and in T005. For example: a case's `chunks` is an array, and each chunk is either a string or an array of parts (string, `{"repeat","count"}`, `{"hex"}`) joined into one byte chunk. Have T003 and T004 assert that every chunk matches the grammar. |
| I4 | Inconsistency | LOW | tasks.md:L238-251 (T008: "`record_query` has no command-line option, only the in-process tests of T016 set it"); research.md:L266 (D-10: "only the in-process server tests set it"); tasks.md:L268-272 (T083 sets `record_query: true`) | T008 and D-10 say that only the dashboard server's in-process tests (T016) set `Additions.record_query`. But the stub's own test T083 sets it too. The wording is inexact, but it changes nothing about execution. | Reword both as "only in-process tests (T083, T016) set it; no command-line option". |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 server binary, project root, port in use | Yes | T015, T020, T023, T029, T080 | |
| FR-002 loopback-only bind | Yes | T015, T020, T024 | |
| FR-003 Host allowlist | Yes | T003, T017, T025 | trailing dot, `[::1]`, no Host, two Hosts, case-insensitive name |
| FR-004 Origin and `Sec-Fetch-Site` | Yes | T003, T017, T025 | `file://`, two Origins, two `Sec-Fetch-Site`, navigation exception |
| FR-005 path and method rules | Yes | T017, T025 | unsafe targets match `forward.rs` `is_safe_target`; `HEAD` refused |
| FR-006 upstream headers, response allowlist | Yes | T018, T026, T075, T083, T084 | query half now observable through `Additions.record_query` |
| FR-007 read limits, `/events` exempt | Yes | T019, T026, T033, T037 | |
| FR-008 unbuffered `/events`, disconnect bound | Yes | T033, T037 | |
| FR-009 not-ready local answers, degraded table, current endpoint | Yes | T003, T018, T022, T026, T027, T032, T036, T059, T061, T070 | |
| FR-010 await `stop()` on signal | Yes | T034, T038, T071 | |
| FR-011 HTTP adapter reads | Yes | T042, T048, T049, T054 | |
| FR-012 SSE over fetch, framing | Yes | T003, T035, T043, T048, T050 | BOM, invalid UTF-8 and same-chunk error cases added; see U2 |
| FR-013 shared streams, resume, join rule | Yes | T044, T048, T052 | |
| FR-014 connection state | Yes | T047, T053 | |
| FR-015 web entry, routing, copy, host members | Yes | T057, T058, T060, T062, T063, T064 | `replace` read unconditionally (009 on `main`) |
| FR-016 shared fixtures, both runtimes | Yes | T002, T003, T004, T005, T006, T022, T035, T048 | |
| FR-017 #21 acceptance against stub | Yes | T009, T010, T083, T017-T020, T066-T072, T082 | browser run Deferred (A1) |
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
| `ServerState.core` | data-model.md:L28 | T015, T029 | consistent (`CoreSource::Real` always compiled, `Scripted` under `test-seams`) |
| `ServerState.status` | data-model.md:L29 | T026, T029 | consistent (re-read per request) |
| `ServerState.platform` | data-model.md:L30 | T015, T029 | consistent (`Platform` always compiled, `serve` uses `Platform::default()`) |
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
length, nullability or enum constraint contradicts data-model.md.

**Constitution Alignment Issues:** none found.

- I, II, III, V, VI, VII and X hold in the plan and tasks. II: loopback bind, own Host, Origin and fetch-metadata
  checks, no Spec Kit or project file read, and seams only under a non-default feature that now gates exactly the
  test-only items. The stub's query recording is opt-in, has no command-line option, and is a diagnostic of the test
  stub, not of the dashboard. The dashboard's "no request value echoed" rule (tasks.md:L61) is unaffected. VI: the
  new package is `@ocelle/studio-dashboard-web` and the crate is `studio-dashboard`.
- IV: operator decision L1 knowingly does not follow the shell README's SHOULD for external links. That README is not
  the constitution.
- VIII: every phase has a red commit or a planned one. Phase 2's red commit now holds T009, T010 and T083, all in
  `crates/studio-stub/tests/`. No existing test changes: `guard.rs` keeps passing because recording is off by
  default. T082 is still the only planned edit of an existing test, and it removes no assertion.
- IX: the tasks gate (A1, T1) and the drift-main gate (G1 a, G3 a, G4 a) carry the operator id. Agents merge nothing.

**Unmapped Tasks:** none. T001 (preconditions) serves every phase. T006 serves FR-016. T082 serves FR-017 and FR-018.
T083 and T084 serve FR-006 and FR-017.

**Checks not run:** `pnpm run hygiene` and the package scripts were not run, because this worktree has no
`node_modules`. This analysis records nothing as passing for them. No cargo build or test was run. The code checks
above are reads of the source at `origin/main` 36397b6, which matches the remote `main` 9013b30 on every cited path.

**Metrics:**

- Total Requirements: 28 (FR-001 to FR-021, SC-001 to SC-007)
- Total Tasks: 84 (T001-T084)
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- There is no CRITICAL or HIGH finding. `/speckit-implement` may proceed once T001's preconditions hold (op 034 on
  `main`, G1 a).
- U2 (LOW): before phase 1's T005, state the `sse-frames.json` chunk grammar (parts joined into one chunk) in research
  D-13 or contract §7 and in T005, and have T003 and T004 check it. Manually edit tasks.md and research.md.
- I4 (LOW): reword T008 and D-10 so that both T083 and T016 are named as setting `record_query`.
