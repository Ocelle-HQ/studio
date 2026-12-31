---

description: "Task list for the dashboard host of Studio #21"
---

# Tasks: Dashboard host, a loopback proxy and same-origin bundle (Studio #21)

**Input**: Design documents from `specs/017-dashboard-host/` (spec.md, plan.md, research.md D-01–D-20,
data-model.md, contracts/proxy-adapter.md, contracts/status-stream.md, contracts/degraded-copy.md, quickstart.md,
reviews/plan/round-1).

**Prerequisites**: the crate rename (`specs/005-rust-crate-rename`, PR #95), the studio-core follow-ups
(`specs/006-studio-core-follow-ups`, PR #91: `classify`, `RouteMatch`, `DegradedReason::SupervisorPanicked`,
`Actual::PinUnreadable`) and mission 009 (PR #68: `routeChanged(route, change?: { replace })` in
`packages/mission-shell/src/core/host.ts`) are on `main`, and `main` is merged into this branch before phase 1, so they
are on the base of every phase. All paths are the post-rename ones (`studio-core`, `studio-stub`, `studio_core`); the
placeholder crate `apps/dashboard/server` is named `studio-dashboard` after 005. The desktop host
(`specs/016-desktop-host`, #20) is not a prerequisite (operator decision G3 a, gate drift-main): nothing here depends on
its option, and T080 edits the README `Gate: unit-tests` row as it is on `main`. The entry reads `routeChanged`'s
`replace` flag unconditionally (FR-015, research D-15).

**TypeScript test evidence prerequisite** (operator decision T1, relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck on 2026-12-22; operator decision G1 a, gate drift-main): mission 014
(`specs/014-story-test-ts-suites`), which rewrites `tooling/speckit/bin/story-test.sh` with vitest suites and
path-based suite selection, is on `main`; op 034 (#225), the 014 follow-up op that adds the `apps/*` vitest suites
(the dashboard web package and the desktop TypeScript) to 014's suite mapping, is not yet. **Phase 1 of this feature
does not start until op 034 (#225) is on `main`.** TypeScript red and green evidence then comes from that suite
through `red.sh` and `tdd-check.sh`, like the Rust evidence (Notes, "TypeScript red and green evidence").

**Tests**: required. Constitution VIII and FR-017: every behaviour item starts with a red test, committed alone. Rust
red tests live in `apps/dashboard/server/tests/` and `crates/studio-stub/tests/` (an inline `#[cfg(test)]` module is
source, not a test file). TypeScript red tests live in `apps/dashboard/web/test/` and are run by the dashboard web
suite of op 034 (#225) (Prerequisites; Notes, "TypeScript red and green evidence").

**Organization**: seven phases, exactly the plan's Phases (plan § Phases), each one unit of implementation and review.
Rust and TypeScript work are in separate phases except phase 1 (the shared fixtures, whose two readers must change
together) and phase 7 (integration, CI and docs). Tasks are profile-neutral: they assume nothing about who implements a
phase.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: the user story (spec.md) the task serves; a task that serves the whole phase carries every story of it
- Every task names its files and the FR / SC / research decision it serves

## Rules that hold in every phase

- **Red before green.** Each phase opens with its red tests. A new public signature or manifest change a red test
  needs is first added as one **scaffold** commit (signatures only, bodies `unimplemented!("Studio #21: ...")` or a
  neutral value; no test file), recorded with `scaffold.sh N`, so the red tests compile and fail on their assertions:
  `red.sh` records a red commit only on an assertion failure (exit 1) and treats a compile error as unusable (exit 2).
  The red commit changes only test files (`test_pathspec` of `.specify/extensions/story/story-config.yml`) and the
  feature directory; record it with `red.sh N phase`.
- **Existing tests** are edited only mechanically; no test is removed, skipped, `#[ignore]`d or `.skip`ped. The one
  planned edit of an existing test's expectations is phase 7's red (T082): it adds the two new gate ids to the pinned
  gate lists of `scripts/gate-proof/gate-proof.test.mjs` and removes no assertion.
- **Unchanged packages**: `packages/mission-ui` and `packages/mission-shell` are not changed by any task (FR-020).
  Every phase's review checks `git diff --stat <base>..HEAD -- packages/mission-ui packages/mission-shell` is empty.
- **References to the issue**: new code comments and docs cite "Studio #21" (or the named issue, e.g. "Studio #102"),
  never a bare issue number.
- **No request value echoed**: no local answer, log line or error message carries a request value or a resolved path
  (contracts/proxy-adapter.md §6; research D-02).
- **Timing evidence** (latency, disconnect bound, shutdown deadline) is taken on a loaded machine (a second terminal
  looping `cargo test --workspace -q`), and each measured worst case goes into the phase notes.
- **Evidence** is redacted with `tooling/speckit/bin/redact-sandbox-paths.sh` before it is committed under
  `specs/017-dashboard-host/reviews/phase-N/`. A check that did not run is reported as not run, never as a pass.

---

## Phase 1: Contract fixtures and both wire-format tests (Priority: P1) — User Story 1, User Story 2, User Story 3, User Story 4 (FR-016)

**Goal**: the proxy-to-adapter interface is pinned in one place both runtimes read (`apps/dashboard/fixtures/`), with
a reader on each side that loads every file and checks its shape. The behaviour each fixture pins is asserted against
it in the phase that builds that behaviour (Notes, "Fixture tests across phases").

**Independent test**: `cargo test -p studio-dashboard --test fixtures` and `pnpm --filter @ocelle/studio-dashboard-web
exec vitest run test/unit/fixtures.test.ts` pass; both fail on the phase base.

### Preconditions and scaffold

- [ ] T001 [US1] [US2] [US3] [US4] Merge `main` into this branch before phase 1, then confirm the phase base has 005,
  006 and 009: `crates/studio-core/Cargo.toml` exists and `crates/kitty-core` does not; `studio_core::classify`,
  `RouteMatch`, `DegradedReason::SupervisorPanicked` and `Actual::PinUnreadable` exist in `crates/studio-core/src/`;
  `apps/dashboard/server/Cargo.toml` names the package `studio-dashboard`; `packages/mission-shell/src/core/host.ts`
  declares `routeChanged(route, change?: { replace })`; `.specify/extensions/story/scripts/tdd-check.sh` has the "final
  tests on scaffold" check. Confirm also that mission 014 and op 034 (#225) are on `main` (Prerequisites; operator
  decision G1 a): 014's `tooling/speckit/bin/story-suites.mjs` exists and `story-test.sh` selects suites from changed
  paths; op 034's mapping gives `apps/dashboard/web/**` to a dashboard web suite that runs `test/unit/**/*.test.ts`
  with vitest (Node environment) and the package's typecheck under 014's 0/1/2 exit contract, and gives
  `apps/dashboard/fixtures/*.json` an owner that selects both `cargo` and the dashboard web suite, so a change to a
  shared fixture alone selects both readers; `test_pathspec` in `.specify/extensions/story/story-config.yml` matches
  `apps/dashboard/web/test/integration/launcher.ts` (today no entry does: it is not `*.test.ts` and there is no
  `apps/dashboard/web/test/**` entry); and op 034's documented rules say how that suite counts (a) the
  final-tests-on-base run of a phase whose tests import modules or files the phase's scaffold adds (phases 1, 5, 6;
  014 FR-018 for mission-shell `logic`), including phase 1, where `apps/dashboard/web` itself is absent on base, (b)
  the helpers under `apps/dashboard/web/test/**` that are not `*.test.ts` (test files, as mission-shell's `test/**`
  helpers are in 014, through a `test_pathspec` entry), and (c) `test/integration/**/*.test.ts` and
  `test/e2e/**/*.spec.ts` (phase 7; 014 reports any test file no selected suite runs as `uncovered`, exit 2). For
  (c), confirm each of these in op 034's documented rules: (c1) which leg runs the integration tests, with
  `vitest.integration.config.ts` (on phase 7's base from phase 6, T056) and `test/integration/launcher.ts` (a test
  file by (b), so overlaid from HEAD in the final-tests-on-base run), and that the leg builds `studio-dashboard` and
  `studio-stub` in every worktree it runs in (the red commit, base and scaffold with the final tests overlaid, HEAD)
  before it runs them, or else how it covers those files without running them; (c2) that a run selecting the
  dashboard web suite while no `apps/dashboard/web/test/integration/**/*.test.ts` file exists is not exit 2 for zero
  integration tests collected, whether or not `apps/dashboard/web/vitest.integration.config.ts` exists (the leg is
  skipped or counts as 0 in both cases; mission-shell's suite maps zero tests to exit 2,
  `tooling/speckit/bin/story-test.sh` header, so op 034 must make zero integration tests a non-2 outcome for this
  leg). The runs this covers: phase 1's red commit, base and HEAD (T007; no config, and on base no
  `apps/dashboard/web` at all), phase 5's red commit, base and HEAD (T055; no config), phase 6's final-tests-on-base
  run (T065; no config on the phase 6 base) and its red commit and HEAD (config from T056, no integration test), and
  phase 7's red commit of T082 (T081; config from phase 6, and no `test/integration/**/*.test.ts` yet, since
  T066–T071 come after it); (c3) how the dormant
  `test/e2e/**/*.spec.ts` is kept both from failing at HEAD and from being `uncovered`: neither vitest config collects
  it and Playwright is not run, and the package typecheck covers it with a log line saying its runtime assertions did
  not run, as 014 FR-002 does for mission-shell's dormant browser-mode `unit` project. Phase 7's final-tests-on-base
  run must then come out exit 1 (T082's `node` red; the integration tests 0 or 1; the e2e spec covered by the
  typecheck). These are requirements on op 034 that this task verifies. Stop and report to the operator if any is
  missing, or if a rule makes a run that `tdd-check.sh` needs as an assertion red (exit 1) or as a pass (exit 0) come
  out unusable (exit 2); do not work around it in this mission. Op 034 also requires `apps/dashboard/web` to be listed
  in `pnpm-workspace.yaml` (034 plan D2, D9); that entry is this mission's change and T002 adds it, so its absence on
  the phase base is expected and is not a stop. Prerequisites: none (op 034 on `main`). No repository
  file changes besides the merge (plan § Dependencies and landing order)
- [ ] T002 [US1] [US2] [US3] [US4] Scaffold commit (no test file), `pnpm-workspace.yaml` entry included: in `apps/dashboard/server/Cargo.toml` add the
  dependencies of plan § Technical Context (`studio-core` by path; `tokio`, `hyper`, `hyper-util`, `axum`, `http`,
  `http-body-util`, `bytes`, `serde`, `serde_json` as `workspace = true`), the non-default feature
  `test-seams`, and the dev-dependencies (`studio-dashboard = { path = ".", features = ["test-seams"] }`,
  `studio-stub`, `serde_json`, `tokio` with the `test-util` feature) (research D-01, D-16). No new crate (plan
  § Technical Context, research D-01 "No new crate"): no `thiserror` or other error-derive crate, the error types
  (`BindError`, `ServeError`, the usage error of `Config::from_args`) are hand-written enums implementing `Display`
  and `std::error::Error`; `http` and `bytes` are added to `[workspace.dependencies]` in the root `Cargo.toml`
  exactly pinned (`"=x.y.z"`) to the versions `Cargo.lock` already holds at the phase base (today `http 1.5.0`,
  `bytes 1.12.1`, both there through `axum`/`hyper`), with a comment saying so; `tokio`'s `test-util` is enabled only
  in `[dev-dependencies]`, never in `[dependencies]` or the workspace entry. `Cargo.lock` gains no `[[package]]`
  entry (`git diff <base> -- Cargo.lock` shows only the `studio-dashboard` dependency list changing); record that
  diff in the phase notes. Add `apps/dashboard/server/src/lib.rs` with no items besides a crate doc
  comment citing Studio #21 and keep `src/main.rs` compiling; add `apps/dashboard/web/package.json` (name
  `@ocelle/studio-dashboard-web`, private, `type: module`, scripts `build`, `typecheck` = `svelte-check --tsconfig
  ./tsconfig.json --fail-on-warnings --output human-verbose` (the flags of `packages/mission-shell/package.json`'s
  `typecheck`, or the command op 034 (#225) specifies for this suite if it differs), `test` = `vitest run`,
  `test:integration` = `vitest run --config
  vitest.integration.config.ts`, `e2e` = `playwright test`; dependencies `@moes-media/mission-shell` and
  `@moes-media/mission-ui` as `workspace:*`, the names `packages/mission-shell/package.json` and
  `packages/mission-ui/package.json` carry, which this mission does not rename (FR-020, constitution VI; plan
  § Technical Context); devDependencies at the workspace's pinned versions of `typescript`, `vite`,
  `vitest`, `svelte-check`, `@playwright/test`, and `svelte` `5.60.2` and `@sveltejs/vite-plugin-svelte` `6.2.4`
  (the versions `pnpm-lock.yaml` holds since op 033, #219)),
  `apps/dashboard/web/tsconfig.json` (strict, `resolveJsonModule`,
  including `src/**`, `test/**` (so the typecheck covers the unit, integration and dormant e2e test files, T001
  (c3)), `../fixtures/*.json` and `../../../contracts/fixtures/mission-status.routes.json`),
  `apps/dashboard/web/vitest.config.ts` (Node environment, `test/unit/**/*.test.ts`); add the entry
  `apps/dashboard/web` to the `packages` list of `pnpm-workspace.yaml` (its `apps/*` glob does not match the nested
  package, and op 034's dashboard web suite exits 2, `could not start: not a pnpm workspace package`, for a package
  root the workspace does not list: 034 plan D2, D9, its T049 hand-off; the entry goes in with the package's manifest,
  so the scaffold and HEAD runs find a member and the base run finds no package at all); add `apps/dashboard/web/dist/`
  to `.gitignore` and the ignore list of `eslint.config.mjs`; update `pnpm-lock.yaml` with
  `pnpm install --lockfile-only` after the workspace entry (only the new importer entry changes); add the six fixture files
  `apps/dashboard/fixtures/{local-answers,status-messages,read-outcomes,stream-outcomes,sse-frames,join-rule}.json`
  each holding an empty array `[]`, so T004's JSON imports resolve and both readers' red is an assertion failure
  (exit 1), not a missing module (exit 2 under 014; the manifest and lockfile change sits before the red commit as
  014 US2-10 requires). Run `cargo build -p studio-dashboard` and `cargo build -p studio-dashboard --features
  test-seams`; record `scaffold.sh 1` (research D-01, D-08, D-13, D-14, D-16). Paths: modifies `Cargo.toml`,
  `Cargo.lock`, `apps/dashboard/server/Cargo.toml`, `apps/dashboard/server/src/main.rs` (if needed to compile),
  `.gitignore`, `eslint.config.mjs`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`; adds `apps/dashboard/server/src/lib.rs`,
  `apps/dashboard/web/package.json`, `apps/dashboard/web/tsconfig.json`, `apps/dashboard/web/vitest.config.ts` and the
  six fixture files

### Red tests (commit alone, then `red.sh 1 phase`)

- [ ] T003 [P] [US1] [US2] [US3] [US4] Write `apps/dashboard/server/tests/fixtures.rs` with one test function per
  fixture file (`local_answers_shape`, `status_messages_shape`, `read_outcomes_shape`, `stream_outcomes_shape`,
  `sse_frames_shape`, `join_rule_shape`), each reading `apps/dashboard/fixtures/<file>.json` from
  `env!("CARGO_MANIFEST_DIR")/../fixtures/` and asserting: the file parses as a JSON array; every case has a unique
  `name`; every case has the input and expected fields of research D-13 for that file; and the required case list
  below is present by name (FR-016, research D-13, contracts/proxy-adapter.md §7):
  - `local-answers.json`: one case per rule of contracts/proxy-adapter.md §2 (foreign Host, two Host headers, a Host
    with a trailing dot, `[::1]:<port>`, no Host, foreign Origin, a `file://` Origin, two Origin headers, cross-site
    `Sec-Fetch-Site` on a read, two `Sec-Fetch-Site` headers, cross-site navigation to a bundle path that passes,
    no-match path, non-`GET` with `Allow: GET`), one per not-ready row of §5 (each degraded cause including `null`,
    `connecting`, `reconnecting`, host stop) with `X-Studio-Generation`, and the missing-bundle `404` title of §6;
    each expected answer has data-model.md `Local answer.status`, `Local answer.marker` and `Local answer.problem`;
  - `status-messages.json`: one case per row of the data-model.md "StatusMessage" mapping table, including the
    macOS variant of not-found, a future `#[non_exhaustive]` reason (cause `null`) and host stop (`state: null`);
    each expected message has data-model.md `StatusMessage.state`, `StatusMessage.cause`, `StatusMessage.macos` and
    `StatusMessage.generation`;
  - `read-outcomes.json`: per operation of `contracts/fixtures/mission-status.routes.json`, a `200` JSON case, one
    case per declared refusal status, an undeclared status, a wrong content type, an unparsable body, each local
    marker (`degraded` with each cause, `transport`, `refused`, `not-found`), matching the five mapping steps of
    contracts/proxy-adapter.md §3;
  - `stream-outcomes.json`: one case per outcome of contracts/proxy-adapter.md §4 "Stream outcome" (actions `open`,
    `refused`, `backoff`, `wait-for-ready`, `reconnect-now`), plus the races of research D-06 (a `connected` status
    before and after a local `503`; a generation message and a relay end for one restart give one `resync`);
  - `sse-frames.json`: the cases of research D-13 (a frame split across chunks with a pause, several frames in one
    chunk, comments, CRLF and CR line ends, `id` reset per frame, a data-less frame, an `id` containing NUL, an empty
    `id:`, a frame over 1 MiB, an unknown event name, non-JSON `data`, a mission-scoped frame without `id`, a leading
    UTF-8 BOM (skipped, also split across chunks), a BOM not at the start of the stream (kept as part of its line), a
    line that is not valid UTF-8, and good frames followed in the same chunk by a frame over 1 MiB and by a line that
    is not valid UTF-8 (the earlier frames delivered, then the error)), with the
    ones the relay also runs marked `"relay": true`; every chunk of every case matches the chunk encoding of
    contracts/proxy-adapter.md §7 (a string, or a non-empty array of parts, each a string, a `repeat` descriptor or a
    `hex` descriptor with exactly its keys), and each same-chunk error case puts the good frames and the error in one
    chunk; each expected result has the frame-level fields (frames with `event`, `id`, `data`, and the reader error if
    any) and the `Change` sequence and stream action;
  - `join-rule.json`: the join rule of data-model.md `SharedStream` (cases cite `SharedStream.startCursor`,
    `SharedStream.resumeCursor`, `SharedStream.delivered`): absent cursor, "before the first event" with the start
    cursor and with another cursor, at the resume cursor, a stale cursor, "after `log-truncated`" (`resumeCursor:
    null`)
- [ ] T004 [P] [US1] [US2] [US3] [US4] Write `apps/dashboard/web/test/unit/fixtures.test.ts` with one `describe` per
  fixture file making the same shape assertions as T003 (unique names, required fields, required case names, and
  every `sse-frames.json` chunk matching the chunk encoding of contracts/proxy-adapter.md §7), importing
  each file as JSON (FR-016, research D-13). Against T002's empty arrays the required case names are missing, so the
  file fails on assertions

### Green

- [ ] T005 [US1] [US2] [US3] [US4] Fill the six files `apps/dashboard/fixtures/{local-answers,status-messages,
  read-outcomes,stream-outcomes,sse-frames,join-rule}.json` with every case T003 requires, values taken from
  contracts/proxy-adapter.md §2–§6, contracts/status-stream.md and data-model.md (`Local answer`, `StatusMessage`,
  `SharedStream`); the chunks of `sse-frames.json` in the chunk encoding of contracts/proxy-adapter.md §7 (the one
  definition, which this task implements in the data): a chunk is a string (UTF-8, explicit `\r`/`\n`) or an array of
  parts joined into one chunk, the over-1 MiB frame as a repeat descriptor (`{"repeat": "a", "count": 1048577}`), and
  bytes a JSON string cannot carry (a BOM split across chunks, a line that is not valid UTF-8) as a byte descriptor
  (`{"hex": "efbb"}`); good frames followed in the same chunk by an error are one chunk of parts. Both T003 and T004
  pass (FR-016)
- [ ] T006 [US1] Add `apps/dashboard/fixtures/README.md`: one paragraph per file naming the readers (T003, T004 and the
  later phases' behaviour tests), and the rule that a field changed on one side only fails one of them (research D-13)

### Evidence

- [ ] T007 [US1] [US2] [US3] [US4] Run `tdd-check.sh 1`, `cargo test -p studio-dashboard --test fixtures`,
  `cargo clippy -p studio-dashboard --all-targets -- -D warnings`, `pnpm --filter @ocelle/studio-dashboard-web test`
  and `pnpm --filter @ocelle/studio-dashboard-web typecheck`; record results (redacted) in
  `specs/017-dashboard-host/reviews/phase-1/notes.md`, with the suites `tdd-check.json` ran (phase 1 changes shared
  inputs of 014's mapping, `Cargo.toml`, `Cargo.lock` and `pnpm-lock.yaml`, so every suite is selected) and the
  `Cargo.lock` diff of T002

---

## Phase 2: Stub additions (Priority: P1) — User Story 2, User Story 3 (FR-017, SC-002, SC-003, SC-004)

**Goal**: `studio-stub` gains the request counter, the open-stream gauge, `--stream-capacity`, `--send-log` and the
opt-in query recording of `/__stub/last-request`, each selected at start-up; the new routes answer no request value
(research D-10).

**Independent test**: `cargo test -p studio-stub --test stats --test send_log --test last_request_query` passes and
fails on the phase base; the stub's existing tests are unchanged and pass.

### Scaffold

- [ ] T008 [US2] [US3] Scaffold commit (no test file): in `crates/studio-stub/src/lib.rs` leave `Options` and
      `app(fixtures, options)` unchanged and add a separate `pub struct Additions { pub stream_capacity: Option<usize>,
      pub send_log: bool, pub record_query: bool }` deriving `Default` (no capacity, no send log, no query recording;
      `record_query` has no command-line option; only in-process tests opt in to it, by passing `Additions` to
      `app_with`: the stub's own T083 and the dashboard server's T016), a `pub fn app_with(fixtures:
      Fixtures, options: Options, additions: Additions) -> Router`, with `app` delegating to it with
      `Additions::default()`, and the routes `GET /__stub/stats` and `GET /__stub/sent` answering
      `{"requests":0,"openStreams":0}` and `{"streams":[]}`; in `crates/studio-stub/src/main.rs` parse
      `--stream-capacity <n>` and `--send-log` into an `Additions` and call `app_with`; the scaffold accepts
      `record_query` but does not act on it, so `/__stub/last-request` keeps today's `{ method, path, headers }` entry;
      record `scaffold.sh 2` (research D-10). Why a separate struct: `Options` is built as a struct literal in
      `crates/studio-stub/tests/common/mod.rs` and `crates/studio-core/tests/common/mod.rs`, so new fields on it would
      stop both helpers compiling, and a scaffold commit may not touch a test file; a `Default` on `Options` alone would
      not help either, since those literals have no `..Default::default()`. With `Additions` no existing test changes.
      Prerequisites: none. Paths: modifies `crates/studio-stub/src/lib.rs`, `crates/studio-stub/src/main.rs`

### Red tests (commit alone, then `red.sh 2 phase`)

- [ ] T009 [P] [US2] [US3] Write `crates/studio-stub/tests/stats.rs` (research D-10, US2 Independent test, US3-6):
  - the request counter increments for every request that reaches the router, including those the stub's own guard
    refuses (foreign Host, foreign Origin), and not for `/__stub/*`;
  - the open-stream gauge rises when a stream body starts and falls when the client drops the body (with
    `--heartbeat-ms 100`, within 1 s) and when the stream ends;
  - with `--stream-capacity 1`, a second concurrent stream request answers `503 application/problem+json` naming
    `stream_capacity_reached` (the shape of `docs/research/025-phase-4-upstream-status.md` §2), and a third after the
    first closes is accepted;
  - no answer of `/__stub/stats` contains a request value
- [ ] T010 [P] [US1] Write `crates/studio-stub/tests/send_log.rs`: with `--send-log`, `GET /__stub/sent` lists one entry
  per stream response in order with `seq` and `firstFrameAtMs` (ms since the Unix epoch, within the test's own
  before/after wall-clock bracket of the first frame's arrival); without `--send-log` the list stays empty (research
  D-10, SC-003)
- [ ] T083 [P] [US2] Write `crates/studio-stub/tests/last_request_query.rs` (FR-006, FR-017, research D-10), each stub
  built in-process with `studio_stub::app_with`: with `Additions { record_query: true, ..Additions::default() }`, after
  `GET /api/v1/missions/abc/artifacts?limit=5&cursor=a%2Fb` the `/__stub/last-request` entry has `path`
  `/api/v1/missions/abc/artifacts` and `query` `"limit=5&cursor=a%2Fb"` (the raw query as received: no leading `?`,
  not decoded), and after `GET /api/v1/project` with no query it has `"query": null`; with `Additions::default()` the
  entry after the same query request is exactly `{ "method", "path", "headers" }` with no `query` key (the shape
  `crates/studio-stub/tests/guard.rs` pins through `app`, which stays unchanged). Against T008's scaffold the
  `record_query: true` cases fail on their assertions (exit 1). Prerequisites: T008. Paths: adds
  `crates/studio-stub/tests/last_request_query.rs`

### Green

- [ ] T011 [US2] [US3] Implement the counter, gauge and capacity in `crates/studio-stub/src/lib.rs`: a request-counting
  layer outermost in the router (so guard refusals count), skipping `/__stub/*`; a gauge incremented when a stream body
  starts and decremented in the body's `Drop`; the capacity check before the stream starts (research D-10)
- [ ] T012 [US1] Implement the send log in `crates/studio-stub/src/lib.rs`: record `SystemTime` of the first frame
  written per stream response when `send_log` is set (research D-10)
- [ ] T084 [US2] Implement the query recording in `crates/studio-stub/src/lib.rs`: when `Additions.record_query` is
  set, the `record` layer adds `"query"` to the `/__stub/last-request` entry, the raw `req.uri().query()` or `null`;
  when it is not set, the entry is unchanged (research D-10). T083 passes and `crates/studio-stub/tests/guard.rs`
  passes unchanged. Prerequisites: T083 (red commit), T008. Paths: modifies `crates/studio-stub/src/lib.rs`
- [ ] T013 [P] [US2] Document the additions in `crates/studio-stub/README.md` (the options `--stream-capacity` and
  `--send-log`, `/__stub/stats`, `/__stub/sent`, and the library-only `Additions.record_query` with the `query` field
  it adds to `/__stub/last-request`), citing Studio #21

### Evidence

- [ ] T014 [US2] [US3] Run `tdd-check.sh 2`, `cargo test -p studio-stub`, `cargo clippy -p studio-stub --all-targets --
  -D warnings`; record in `specs/017-dashboard-host/reviews/phase-2/notes.md`

---

## Phase 3: Server request rules, reads, seams and serve loop (Priority: P1) — User Story 2, User Story 4, User Story 5 (FR-001–FR-007, FR-009, FR-017)

**Goal**: `studio-dashboard` binds loopback only, applies the request rules in order, forwards reads through
`forward()` within the read limits, answers not-ready reads locally, serves the bundle directory, and exposes the
test seams only under `test-seams`.

**Independent test**: `cargo test -p studio-dashboard --test security --test forwarding --test limits --test cli
--test serve --test fixtures` passes; each new test fails on the phase base.

### Scaffold

- [ ] T015 [US2] [US4] [US5] Scaffold commit (no test file) in `apps/dashboard/server/src/`: `config.rs` with
  `pub struct Config` (fields of data-model.md `Config.project_root`, `Config.port`, `Config.web_root`,
  `Config.read_limits`, `Config.header_read_timeout`), `ReadLimits` and `Config::from_args` returning a usage error
  type; `bind.rs` with `pub fn bind_loopback(addr: SocketAddr) -> Result<TcpListener, BindError>` and
  `BindError::NotLoopback`; `route.rs` with `pub enum RequestClass` (data-model.md `RequestClass`); `seams.rs`, an
  always-compiled module, with `pub struct Platform { pub macos: bool }` (default `cfg!(target_os = "macos")`) and
  `pub enum CoreSource` with the variant `Real`, both used by the plain server (data-model.md `ServerState.core`,
  `ServerState.platform`; `map_status`, T031), and, each behind `#[cfg(feature = "test-seams")]` and nothing else
  behind it, `Seams`, `ScriptedCore` and the variant `CoreSource::Scripted(ScriptedCore)` (research D-16);
  `guard.rs`, `proxy.rs`, `degraded.rs`, `bundle.rs`, `serve.rs` as empty modules with the function signatures the
  later tasks fill; `lib.rs` with `pub async fn serve(config: Config, shutdown: impl Future<Output = ()>) ->
  Result<(), ServeError>` and, under `#[cfg(feature = "test-seams")]`, `serve_with_seams(config, shutdown, seams)`,
  both `unimplemented!("Studio #21: serve")`, plus a `Started` handle or callback reporting the bound port (needed for
  port 0); `main.rs` calling `Config::from_args`. Both `cargo build -p studio-dashboard` (no feature) and `cargo build
  -p studio-dashboard --features test-seams` compile. Record `scaffold.sh 3`. Prerequisites: phases 1 and 2. Paths:
  modifies `apps/dashboard/server/src/lib.rs`, `apps/dashboard/server/src/main.rs`; adds
  `apps/dashboard/server/src/{config,bind,route,seams,guard,proxy,degraded,bundle,serve}.rs`

### Red tests (commit alone, then `red.sh 3 phase`)

- [ ] T016 [P] [US2] [US4] Write `apps/dashboard/server/tests/common/mod.rs`: start an in-process `studio-stub` on
  port 0 (through `studio_stub::app_with` with `Additions { record_query: true, ..Additions::default() }`, T008,
  T084, so `/__stub/last-request` reports the query); start the server through `serve_with_seams` on port 0 with a
  `ScriptedCore` publishing `Ready { endpoint: ServiceEndpoint::loopback(port).expect("bound stub port is not 0") }`
  (`loopback` returns `Result<Self, EndpointError>`, refuses port 0 and always gives generation 0, so `port` is the
  stub's bound port, never 0) and a chosen `CoreStatus.generation`, and a way to start a second stub and publish a new
  ready endpoint with a new `CoreStatus.generation` mid-test. The server takes the generation it sends in
  `X-Studio-Generation` and compares in the relay only from `CoreStatus.generation`, never from
  `endpoint.generation()` (0 for every `loopback` endpoint); a raw fake upstream (test-owned TCP listener
  writing hand-made responses) for the limit cases; a temporary bundle directory with `index.html` and an asset; a
  request helper that sets exact headers (Host, Origin, `Sec-Fetch-*`) and reads status, headers and body; a helper
  that reads the stub's `/__stub/stats` (research D-05, D-10, D-16)
- [ ] T017 [P] [US2] Write `apps/dashboard/server/tests/security.rs` (FR-003–FR-005, US2-2 to US2-6, SC-002,
  contracts/proxy-adapter.md §1–§2, research D-03, D-04, D-08):
  - foreign Host, two Host headers, a Host with the wrong port, a Host with a trailing dot (`127.0.0.1.:<port>` and
    `localhost.:<port>`), `[::1]:<port>` and a request with no Host header → `403 refused` (FR-003, spec Edge Cases);
    `LOCALHOST:<port>` accepted (case-insensitive name);
  - foreign Origin, `Origin: null`, a `file://` Origin and two `Origin` headers (even when both carry the allowed
    origin) → `403 refused` (FR-004, rule 2 "exactly one"); both allowed origins pass;
  - `Sec-Fetch-Site: cross-site` and `same-site` on a read, on `/events` and on `/__studio/status` → `403`; two
    `Sec-Fetch-Site` headers (even both `same-origin`) → `403 refused` (FR-004 "exactly one"); `none` and
    `same-origin` pass; `cross-site` with `Sec-Fetch-Mode: navigate` and `Sec-Fetch-Dest: document` to `/`
    passes and the same to `/api/v1/project` is refused;
  - rule order: a request failing Host and Origin answers the Host refusal; a no-match path with `POST` answers `404`;
  - every other `/api/v1/...` path, every unsafe target of 006's `classify` Edge Cases (`..`, `%2F`, `%5C`, `;`, `%2e`)
    → `404 not-found`; `POST`, `PUT`, `DELETE`, `HEAD` and `OPTIONS` on a read path → `405 refused` with `Allow: GET`;
  - bundle resolver: `/` serves `index.html`, an asset serves with its content type, `/../`, `%2e%2e`, an absolute
    path, a backslash and a symlink out of the web root → `404`; a missing web root → the missing-bundle `404`;
  - every refusal leaves the stub's request counter unchanged; every local answer carries
    `application/problem+json`, `X-Studio-Dashboard` and the security headers of research D-04 and echoes no request
    value
- [ ] T018 [P] [US2] Write `apps/dashboard/server/tests/forwarding.rs` (FR-006, US2-5, research D-04, D-10;
      prerequisites: T016, T084 (phase 2, the stub's query recording); adds that file only): an allowed `GET` with a
      query string, carrying `Origin`, `Forwarded`, `X-Forwarded-For`, `Cookie`, `Authorization`, `Last-Event-ID` and
      `Sec-Fetch-Site: same-origin` reaches the stub with the stub's `200` body; the stub's `last-request` `path` and
      `query` (T084) equal the request's path and raw query (checked first), and its header set is exactly `Host:
      127.0.0.1:<service port>` plus `Accept` (the browser's, or the default when absent); the relayed response has only
      `Content-Type`, `Content-Length`, `Cache-Control` plus the security headers, and no `X-Studio-Dashboard` or
      `X-Studio-Generation`; a declared refusal status from upstream is relayed unchanged; after a restart on a new port
      (the scripted core publishes `Ready` with a second stub's endpoint and a greater generation), the next read
      reaches the second stub (its request counter rises and its `last-request` shows the read) and the first stub's
      counter does not change (FR-009 "current ready endpoint", spec Edge Cases "The service restarts on a new port")
- [ ] T019 [P] [US2] Write `apps/dashboard/server/tests/limits.rs` with small `Config.read_limits` against the raw fake
  upstream (FR-007, US2-7, research D-05): a slow head → `504 transport`; an oversized `Content-Length` → `502
  transport`; an oversized chunked body before any byte relayed → `502 transport`; a slow body after some bytes and an
  oversized body after the first byte → the connection is aborted (the client's body read fails)
- [ ] T020 [P] [US2] [US5] Write `apps/dashboard/server/tests/cli.rs` (FR-001, FR-002, US2-1, US5-2, research D-02,
  D-16): `bind_loopback` refuses `0.0.0.0`, `[::1]`, `127.0.0.2` and a LAN-form address with
  `BindError::NotLoopback` and accepts `127.0.0.1:0`; the built binary (`env!("CARGO_BIN_EXE_studio-dashboard")`)
  with `--host 0.0.0.0`, `--bind`, `--address` and any unknown option exits 2; `--help` lists exactly
  `--project-root`, `--port`, `--web-root`, `--help`; a missing and a non-directory `--project-root` exit 2 with a
  message naming `--project-root` and not the path (data-model.md `Config.project_root`); a port held by a listener
  the test opened exits 1 with a message naming the port (data-model.md `Config.port`); with `--port 0` and the stub
  as `STUDIO_MISSION_STATUS_SERVICE` it prints `studio-dashboard: http://127.0.0.1:<port>/`
- [ ] T021 [P] [US2] Write `apps/dashboard/server/tests/serve.rs`: with a short `Config.header_read_timeout`
  (data-model.md `Config.header_read_timeout`), a connection that sends a partial request header is closed after the
  timeout (research D-20)
- [ ] T022 [US2] [US4] Add to `apps/dashboard/server/tests/fixtures.rs` the test `local_answers_served`: for every case
  of `local-answers.json`, set the scripted core to the case's status, send the case's request and assert the exact
  status, headers and problem body (data-model.md `Local answer.status`, `Local answer.marker`,
  `Local answer.problem`; FR-009, FR-016)

### Green

- [ ] T023 [US5] Implement `apps/dashboard/server/src/config.rs` and `apps/dashboard/server/src/main.rs`: argument
  parsing of exactly the four options, exit codes 0/1/2 and their messages (data-model.md `Config.project_root`,
  `Config.port`, `Config.web_root`; `Config.read_limits` and `Config.header_read_timeout` have library defaults and no
  option) (FR-001, research D-02)
- [ ] T024 [US2] Implement `apps/dashboard/server/src/bind.rs` and `apps/dashboard/server/src/serve.rs`
  (`bind_loopback`, FR-002; own accept loop, `hyper::server::conn::http1::Builder` with a Tokio timer and
  `header_read_timeout`, as `studio-stub`'s `run_server`) (research D-20)
- [ ] T025 [US2] Implement `apps/dashboard/server/src/guard.rs` (rules 1–3 and 5 of contracts/proxy-adapter.md §2 in
  order, against `ServerState.bound_port` of data-model.md) and `src/route.rs` (`RequestClass` from
  `studio_core::classify` and the path table of §1) (FR-003–FR-005, research D-03)
- [ ] T026 [US2] Implement `apps/dashboard/server/src/proxy.rs`: reads through `studio_core`'s `forward()` to the
  ready endpoint of `ServerState.status`, read again for every request so a restart on a new port is used by the
  next read, the response header allowlist, the security headers of research D-04, the
  body cap and whole-response deadline of `Config.read_limits` with the `502`/`504`/abort branches (FR-006, FR-007,
  research D-05)
- [ ] T027 [US4] Implement `apps/dashboard/server/src/degraded.rs`: the local answers of contracts/proxy-adapter.md §5
  and §6 with `X-Studio-Generation` (data-model.md `Local answer.status`, `Local answer.marker`,
  `Local answer.problem`; `cause` only on `degraded`) (FR-009)
- [ ] T028 [US1] Implement `apps/dashboard/server/src/bundle.rs`: the path resolver of research D-08 under
  `Config.web_root`, content types, `index.html` for `/`, the missing-bundle `404` (data-model.md `Config.web_root`)
- [ ] T029 [US2] [US4] Implement `apps/dashboard/server/src/seams.rs` and `apps/dashboard/server/src/lib.rs`:
  `ServerState` (data-model.md
  `ServerState.bound_port`, `ServerState.core`, `ServerState.status`, `ServerState.platform`, `ServerState.shutdown`),
  `serve` with `Platform::default()` and `CoreSource::Real` (a real `studio_core::Core`), `serve_with_seams`, `Seams`,
  `ScriptedCore` and `CoreSource::Scripted` under `test-seams` only, `Platform` and `CoreSource::Real` always compiled
  (research D-16); a minimal
  status watch fed from the core so reads know ready/not-ready (the full pump is phase 4). `main` never references a
  seam and reads no environment variable of its own (research D-16)

### Evidence

- [ ] T030 [US2] [US4] [US5] Run `tdd-check.sh 3`, `cargo test -p studio-dashboard`, `cargo test --workspace`,
  `cargo clippy --workspace --all-targets -- -D warnings`, `cargo build -p studio-dashboard` (no `test-seams`) and
  check with `cargo tree -p studio-dashboard -e features` that `test-seams` is not enabled in the plain build; record
  in `specs/017-dashboard-host/reviews/phase-3/notes.md`

---

## Phase 4: Server status stream, events relay and shutdown (Priority: P1) — User Story 1, User Story 3, User Story 4 (FR-008, FR-009, FR-010, FR-021, SC-006, SC-007)

**Goal**: `/__studio/status` publishes the mapped core status; `/events` is relayed unbuffered with keep-alives only
at frame boundaries, the 1 MiB cap, the generation rule and the disconnect bound; shutdown ends both streams and
awaits `stop()`.

**Independent test**: `cargo test -p studio-dashboard --test status --test events --test shutdown --test fixtures`
passes; each new test fails on the phase base.

### Scaffold

- [ ] T031 [US1] [US3] [US4] Scaffold commit (no test file) in `apps/dashboard/server/src/`: `status.rs` with
  `pub struct StatusMessage` (data-model.md `StatusMessage.state`, `StatusMessage.cause`, `StatusMessage.macos`,
  `StatusMessage.generation`), `pub fn map_status(status: &CoreStatus, platform: Platform, started: bool) ->
  StatusMessage` returning a neutral value, and the route `GET /__studio/status` answering `200` with an empty stream;
  `events.rs` with the relay function signature; `shutdown.rs` with the per-OS signal future signature; record
  `scaffold.sh 4`

### Red tests (commit alone, then `red.sh 4 phase`)

- [ ] T032 [P] [US4] Write `apps/dashboard/server/tests/status.rs` (FR-009, FR-021, US4-5, US4-6, US4-7, SC-006,
  contracts/status-stream.md, research D-16, D-20): through the scripted core, every row of the data-model.md
  "StatusMessage" mapping, including `Stopped(ServiceMissing(NotFound))` with `Platform { macos: true }`,
  `Stopped(ContractMismatch(PinUnreadable))` and `Stopped(SupervisorPanicked)`, asserting the status frame and the
  local answer of a read and of `/events` for each degraded row; the first frame at open is the current status; a
  transition that maps to the same message sends no frame; more than 64 scripted transitions published without the pump
  reading → the last status is published; the core's subscription closing → `state: null` and the stream ends; the
  pump task ending unexpectedly → degraded `supervisor-panicked`; `: keep-alive` only between frames
- [ ] T033 [P] [US3] Write `apps/dashboard/server/tests/events.rs` (FR-008, US3-6, US3-7, research D-05): response
  headers (`text/event-stream`, `Cache-Control: no-cache`, `X-Accel-Buffering: no`, `X-Studio-Generation`, no
  compression); a whole-frame and a split-frame upstream with a pause longer than 500 ms relay the upstream bytes plus
  keep-alives only at boundaries; every `sse-frames.json` case marked `relay` through the relay (chunks expanded by
  contracts/proxy-adapter.md §7); more than 1 MiB without
  a boundary ends the response; dropping the client drops the upstream within 2 s (the stub's open-stream gauge, stub
  run with `--heartbeat-ms 100`); `relay_ends_on_generation_change` (the scripted generation moves) and the core leaving
  ready ends the response; upstream non-`200` answers (`400`, `404`, `409`, `503 stream_capacity_reached`) are relayed
  as read responses; `Last-Event-ID` is not forwarded; with small `Config.read_limits` (a deadline of a few hundred
  ms and a body cap of a few KiB, through the library), an `/events` stream stays open well past the read deadline
  and relays more bytes than the body cap (in whole frames) without being ended or aborted, and no other server-side
  timeout ends it while upstream keeps sending (FR-007 "`/events` MUST be exempt", FR-008 "no server-side timeout",
  US2-7)
- [ ] T034 [P] [US4] Write `apps/dashboard/server/tests/shutdown.rs` (FR-010, research D-20): with a status stream and
  an `/events` stream open, trigger the shutdown future: the status stream's last message has `state: null` and it
  ends; `/events` ends; a request arriving during shutdown gets `503 transport`; `serve` returns `Ok` within the
  deadline when `stop()` returns `Ok`, and an error when the scripted `stop()` reports `SupervisorPanicked` or exceeds
  the deadline (short deadline through the library); a second trigger changes nothing
- [ ] T035 [US3] [US4] Add to `apps/dashboard/server/tests/fixtures.rs` the tests `status_messages_produced` (every
  `status-messages.json` case through `map_status`, data-model.md `StatusMessage.state`, `StatusMessage.cause`) and
  `sse_frames_framing` (every `sse-frames.json` case through one `studio_core::sse::FrameReader` per case, each chunk
  expanded by the chunk encoding of contracts/proxy-adapter.md §7, in order through `FrameReader::feed_partial` into one frame list, stopping at the first error; asserting
  frame-level fields only: the frames' `event`, `id` (`IdField`) and `data`, and `FrameError::TooLarge` or
  `FrameError::Malformed` where the case expects the stream to end). `feed_partial`, not `feed`: on an error `feed`
  drops the frames completed earlier in the same chunk, while the adapter delivers them before it ends the stream
  (contracts/proxy-adapter.md §4), so only `feed_partial` gives the one expected frame list both readers share.
  `FrameReader` returns `Frame`s, not `Change`s, and the
  core's frame-to-item step (`relay` in `crates/studio-core/src/sse.rs`) is private, so the expected `Change` sequence
  and stream action of each case are asserted on the TypeScript side only (T048) (FR-016, research D-13)

### Green

- [ ] T036 [US4] Implement `apps/dashboard/server/src/status.rs`: the status pump of data-model.md (initial status,
  transitions, `Lagged` → re-read, `Closed` → host stop, pump end → `supervisor-panicked`), `map_status` per the
  mapping table independent of `connection_state_hint` for degraded and unknown statuses, `HostStatus` with the ready
  pair, and the `/__studio/status` stream with dedup and 15 s keep-alive (FR-021, contracts/status-stream.md)
- [ ] T037 [US3] Implement `apps/dashboard/server/src/events.rs`: the relay of research D-05 (`tokio::select!` over
  upstream body, downstream sender and the status watch; frame-boundary tracking for all line-end forms; keep-alive
  every 500 ms only at a boundary; 1 MiB cap; generation and ready checks; drop the upstream on disconnect; neither
  the body cap nor the deadline of `Config.read_limits` and no other timeout applied to the stream) (FR-007, FR-008)
- [ ] T038 [US4] Implement `apps/dashboard/server/src/shutdown.rs` and the shutdown order in
  `apps/dashboard/server/src/lib.rs` and `apps/dashboard/server/src/main.rs`: Unix `SIGINT`/`SIGTERM`, Windows
  `ctrl_c`/`ctrl_break`/`ctrl_close`; stop accepting, publish host stop, end relays, answer late requests
  `503 transport`, await `core.stop()` under 10 s, exit 0 or 1 with one line on standard error (`ServerState.shutdown` of
  data-model.md) (FR-010, research D-20)

### Evidence

- [ ] T039 [US1] [US3] [US4] Run `tdd-check.sh 4`, `cargo test -p studio-dashboard` under load (Rules), `cargo test
  --workspace`, `cargo clippy --workspace --all-targets -- -D warnings`; record the measured disconnect and shutdown
  worst cases in `specs/017-dashboard-host/reviews/phase-4/notes.md`. The Windows signal branch compiles in
  `Gate: rust` only if that gate builds Windows; otherwise record it as not run

---

## Phase 5: HTTP adapter (Priority: P1) — User Story 1, User Story 3, User Story 4 (FR-011–FR-014, FR-016)

**Goal**: `createHttpClient()` implements the whole `MissionStatusClient` port over `fetch` with no `EventSource`:
reads, the byte-fed SSE parser, shared streams with the join rule and stream outcomes, bounded backoff, the status
client and the connection reducer.

**Independent test**: `pnpm --filter @ocelle/studio-dashboard-web test` and `typecheck` pass; each new test file fails
on the phase base.

### Scaffold

- [ ] T040 [US1] [US3] [US4] Scaffold commit (no test file): `apps/dashboard/web/src/adapter/{client,routes,reads,sse,
  streams,backoff,status,connection}.ts` exporting the functions and types the tests import, each body throwing
  `new Error('Studio #21: not implemented')` or returning a neutral value, typed against `@moes-media/mission-shell`'s
  `MissionStatusClient` (the package name in `packages/mission-shell/package.json`, unchanged by this mission,
  FR-020); record `scaffold.sh 5`

### Red tests (commit alone, then `red.sh 5 phase`; run by the dashboard web suite, Notes)

- [ ] T041 [P] [US1] Write `apps/dashboard/web/test/unit/routes.test.ts`: the table matches
  `contracts/fixtures/mission-status.routes.json` (every operation's path template, query names, declared refusal
  statuses); encoding percent-encodes every byte except `A-Z a-z 0-9 - . _ ~` in path and query values, including
  `/`, `%`, space, `;` and non-ASCII (research D-13)
- [ ] T042 [P] [US1] [US4] Write `apps/dashboard/web/test/unit/reads.test.ts`: the five mapping steps of
  contracts/proxy-adapter.md §3 with a fake `fetch`, including `application/json; charset=utf-8`, a network error, a
  body read failure; abort through `signal` rejects with `AbortError` and nothing else rejects (FR-011)
- [ ] T043 [P] [US3] Write `apps/dashboard/web/test/unit/sse.test.ts`: the framing rules of contracts/proxy-adapter.md
  §4 "Adapter framing" fed byte by byte and in arbitrary chunks, UTF-8 split across chunks, a leading BOM skipped and
  a later one kept, `id` per frame never carried over, unknown event names ignored, the malformed cases with the frames
  completed before them delivered (FR-012, US3-7, US3-9)
- [ ] T044 [P] [US3] Write `apps/dashboard/web/test/unit/streams.test.ts` (FR-013, US3-1 to US3-5, US3-8, research D-06,
  D-07): one connection per distinct scope (data-model.md `SharedStream.key`: empty and absent `missionId` share);
  last listener leaving aborts (`SharedStream.listeners`, `SharedStream.phase` `closed`); the join rule
  (`SharedStream.startCursor`, `SharedStream.resumeCursor`, `SharedStream.delivered`); every stream outcome; a reconnect
  sends `streamCursor = resumeCursor` and omits it after `log-truncated`; exactly one `resync` per reconnect delivered
  when the `200` arrives, whatever the number of triggers; a status message with a greater generation reconnects only
  older streams (`SharedStream.generation`); `connected` before and after a local `503` with `X-Studio-Generation`
  releases the waiting stream (`SharedStream.phase` `waiting`); a declared refusal gives one `refused` per listener and
  no retry
- [ ] T045 [P] [US3] Write `apps/dashboard/web/test/unit/backoff.test.ts` with fake timers and a mocked `Math.random`:
  250 ms first, doubling, 10 s cap, full jitter in `[0, delay]`, reset after 30 s open or an event
  (data-model.md `SharedStream.retry`; research D-06)
- [ ] T046 [P] [US4] Write `apps/dashboard/web/test/unit/status.test.ts`: opens `/__studio/status` once at creation;
  parses `status` frames; reconnects under the backoff after first contact; `onStatus` listeners run before the
  reducer in the same task; unknown fields ignored; unknown `state`/`cause` treated as `null` cause; non-object `data`
  ends and reconnects (contracts/status-stream.md, FR-021, research D-11, D-12)
- [ ] T047 [P] [US4] Write `apps/dashboard/web/test/unit/connection.test.ts`: starts `connecting`; the FR-014 rules of
  data-model.md "ConnectionReducer" (degraded wins; status stream lost after first contact or a shared stream retrying
  while ready → `reconnecting`; `null` hint keeps the previous state until the stream ends); only changes are emitted;
  `refused` does not touch it (FR-014)
- [ ] T048 [US1] [US3] [US4] Add to `apps/dashboard/web/test/unit/fixtures.test.ts` the behaviour cases: every
  `read-outcomes.json` case through `reads.ts`, every `stream-outcomes.json` case through `streams.ts`, every
  `sse-frames.json` case through `sse.ts` (each chunk expanded by contracts/proxy-adapter.md §7 into one
  byte chunk, fed in order), every `join-rule.json` case through the join rule, every
  `status-messages.json` message through `status.ts` and `connection.ts` (FR-016)

### Green

- [ ] T049 [P] [US1] Implement `apps/dashboard/web/src/adapter/routes.ts` and `reads.ts` (FR-011, research D-13)
- [ ] T050 [P] [US3] Implement `apps/dashboard/web/src/adapter/sse.ts` (FR-012)
- [ ] T051 [P] [US3] Implement `apps/dashboard/web/src/adapter/backoff.ts` (research D-06)
- [ ] T052 [US3] Implement `apps/dashboard/web/src/adapter/streams.ts` per data-model.md "SharedStream" transitions
  (`SharedStream.key`, `SharedStream.listeners`, `SharedStream.startCursor`, `SharedStream.resumeCursor`,
  `SharedStream.delivered`, `SharedStream.generation`, `SharedStream.phase`, `SharedStream.retry`) (FR-013)
- [ ] T053 [US4] Implement `apps/dashboard/web/src/adapter/status.ts` and `connection.ts` (FR-014, FR-021)
- [ ] T054 [US1] [US3] [US4] Implement `apps/dashboard/web/src/adapter/client.ts`: `createHttpClient()` wiring the
  modules into the whole `MissionStatusClient` port with no I/O outside `fetch`; never calls `retry()` (Studio #102
  deferred) (FR-011)

### Evidence

- [ ] T055 [US1] [US3] [US4] Run `tdd-check.sh 5` (status `pass` from the dashboard web suite, Notes),
  `pnpm --filter @ocelle/studio-dashboard-web test`, `typecheck`, and `grep -rn EventSource apps/dashboard/web/src`
  (no match); record in `specs/017-dashboard-host/reviews/phase-5/notes.md`

---

## Phase 6: Web entry, host and bundle sources (Priority: P1) — User Story 1, User Story 4 (FR-009, FR-015, FR-020, SC-006)

**Goal**: the web entry registers mission-ui's elements, sets the theme and copy, mounts the shell in dashboard mode,
routes by hash, and provides the host members. `vite build` is not run here (dormant `dashboard-e2e`, research D-17).

**Independent test**: `pnpm --filter @ocelle/studio-dashboard-web test` and `typecheck` pass; the four new test files
fail on the phase base.

### Scaffold

- [ ] T056 [US1] [US4] Scaffold commit (no test file): `apps/dashboard/web/src/{start,routing,copy,host}.ts` exporting
  `start(deps)`, the routing functions, `copyFor(cause, macos)` and `createHost(...)` with neutral bodies;
  `src/main.ts` importing the real modules and calling `start()`; `src/layout.css`; `index.html` (lang, title, linked
  stylesheet and module script only, no inline script or style); `vite.config.ts`; and
  `apps/dashboard/web/vitest.integration.config.ts` (complete, not a stub: Node environment,
  `test/integration/**/*.test.ts`, no parallel files), which phase 7's integration tests need and which is not a test
  file, so it must be on phase 7's base for `tdd-check.sh 7`'s final-tests-on-base run (014 has no rule that counts a
  missing config, and no scaffold could make the integration tests count: they pass on a phase 7 scaffold, since
  their behaviour is built in phases 4 and 6; Notes, "Phase 7 red"); record `scaffold.sh 6`. Prerequisites: T055.
  Paths: adds `apps/dashboard/web/src/{start,routing,copy,host,main}.ts`, `apps/dashboard/web/src/layout.css`,
  `apps/dashboard/web/index.html`, `apps/dashboard/web/vite.config.ts`,
  `apps/dashboard/web/vitest.integration.config.ts`

### Red tests (commit alone, then `red.sh 6 phase`; run by the dashboard web suite, Notes)

- [ ] T057 [P] [US1] [US4] Write `apps/dashboard/web/test/unit/entry.test.ts` with injected fakes (FR-015, research
  D-12, D-19): elements registered before mount; `mode: 'dashboard'`; the one `data-theme` value set; `setCopy` called
  with the exact strings of contracts/degraded-copy.md before the reducer sees the status, for each cause; no call to
  `retry()`
- [ ] T058 [P] [US1] Write `apps/dashboard/web/test/unit/routing.test.ts`: hash route read at start (default
  `#/missions`), written on `routeChanged` with replace/push/skip per research D-15 (`change.replace === true` and a
  call made synchronously inside `mount`, `setRoute` or `setClient` both replace; 009's `routeChanged(route, change?:
  { replace })` is on `main`), `hashchange` and reload restore the route (US1-5)
- [ ] T059 [P] [US4] Write `apps/dashboard/web/test/unit/copy.test.ts`: the seven causes and `null` per data-model.md
  "Copy" (`copyFor`) and contracts/degraded-copy.md, exact strings, the macOS variant only for `not-found` with
  `macos: true` (SC-006 copy half)
- [ ] T060 [P] [US1] Write `apps/dashboard/web/test/unit/host.test.ts` (research D-19, operator decision L1): scheme
  re-check of `openExternalLink`: `http`, `https` and `mailto` open, a mixed-case `HTTPS:` href opens (the check is
  case-insensitive), a `javascript:` href and every other scheme open nothing; `window.open` arguments exactly
  `(href, '_blank', 'noopener,noreferrer')`; the dashboard's own window is never assigned or navigated, for allowed
  and refused hrefs alike; no `confirm` or other prompt before `window.open`; `copyText` resolves `'copied'` when
  `navigator.clipboard.writeText` resolves, and `'manual'` when it rejects and when the Clipboard API is absent;
  `onWindowRefocus` on `focus` and on `visibilitychange` to `visible`, with an unsubscribe that removes both (FR-015)

### Green

- [ ] T061 [P] [US4] Implement `apps/dashboard/web/src/copy.ts` (data-model.md "Copy", contracts/degraded-copy.md)
- [ ] T062 [P] [US1] Implement `apps/dashboard/web/src/routing.ts` (FR-015, research D-15)
- [ ] T063 [P] [US1] Implement `apps/dashboard/web/src/host.ts` (data-model.md "Host", research D-19)
- [ ] T064 [US1] [US4] Implement `apps/dashboard/web/src/start.ts`, `apps/dashboard/web/src/main.ts`,
  `apps/dashboard/web/src/layout.css`, `apps/dashboard/web/index.html`, `apps/dashboard/web/vite.config.ts` (FR-015, research D-08, D-12, D-19); `packages/mission-ui` and `packages/mission-shell` unchanged
  (FR-020)

### Evidence

- [ ] T065 [US1] [US4] Run `tdd-check.sh 6` (status `pass` from the dashboard web suite, Notes),
  `pnpm --filter @ocelle/studio-dashboard-web test`, `typecheck`; record `vite build` as not run (dormant
  `dashboard-e2e`, #9–#14) and that `vitest.integration.config.ts` has no test file to run until phase 7 (the
  suite's handling of that per T001 (c2)) in `specs/017-dashboard-host/reviews/phase-6/notes.md`

---

## Phase 7: Integration, end-to-end, CI and docs (Priority: P1) — User Story 1, User Story 2, User Story 3, User Story 4, User Story 5 (FR-017–FR-019, SC-001–SC-007)

**Goal**: the acceptance items run against real binaries; `Gate: dashboard` runs them in CI with plants; the e2e and
bundle build sit in the dormant gate `dashboard-e2e`; the README and `docs/ci.md` document it all.

**Independent test**: `pnpm --filter @ocelle/studio-dashboard-web test:integration` passes against the phase 4 and 6
builds; the gate-proof run of `dashboard` catches both plants; `cargo test --workspace` catches the rust Origin plant.

### Red test (commit alone, then `red.sh 7 phase`)

Phase 7 adds no product behaviour (the server and web sources are done in phases 4 and 6), but it adds a CI gate, a
dormant gate and their plants, which `scripts/gate-proof/gate-proof.test.mjs` pins. Its red is that test's pinned gate
set, which fails before T073–T077 and passes after them. No scaffold: the red test needs no new signature, and the
integration config the phase's integration tests need is already on the phase base (T056, phase 6; T001 (c1)).

- [ ] T082 [US2] [US3] Red commit, test file only (prerequisites: none in this phase; T001 confirmed on `main` that
  014's mapping gives `scripts/**` `*.test.mjs` to the `node` suite): in `scripts/gate-proof/gate-proof.test.mjs`
  (modifies that file only), in the test "dormant: the real list is read, every entry has a reason and a plant, and the
  active set ...", add `dashboard` to the expected `activePlantDirs(ROOT)` list (in its sorted place) and assert
  `dormantGates(ROOT)` includes `dashboard-e2e`; remove no assertion. Against the phase base it fails on the
  `deepEqual` (exit 1 from the `node` suite); `red.sh 7 phase` records it. It passes once T073 (job, matrix,
  `all.needs`), T074 (`gates/plants/dashboard/`), T076 (`gates/dormant.json`, `gates/plants/dashboard-e2e/`) and T077
  (schema enum, which the existing "a registered gate id without a real proof entry still fails" test then checks for
  `dashboard`) are in (FR-017, FR-018, research D-14)

### Integration and e2e tests (acceptance tests against phases 4 and 6; Notes, "Phase 7 red")

- [ ] T066 [P] [US1] [US3] [US4] Write `apps/dashboard/web/test/integration/launcher.ts` (prerequisites: T082; adds that
  file only; a test file by T001 (b), so `tdd-check.sh 7` overlays it from HEAD on the phase base; the integration
  config it runs under is on the phase base from T056): builds the
  `/bin/sh` launcher of research D-10 in a temporary directory (exec of the built `studio-stub` with the core's
  arguments plus the test's flags, pid and port written next to it), the crashing variant, the `--openapi` mismatch
  variant, the non-existent path, the non-executable file and the invalid-format executable; starts the built
  `studio-dashboard` on port 0 with `STUDIO_MISSION_STATUS_SERVICE` and reads the printed URL. Both binaries
  (`studio-dashboard`, `studio-stub`) are resolved from `$CARGO_TARGET_DIR/debug/` when `CARGO_TARGET_DIR` is set (a
  story worktree shares the main checkout's target directory, `story-test.sh`), else from the repository's
  `target/debug/`; a missing binary fails the test setup with a message naming the path it looked at
- [ ] T067 [P] [US1] Write `apps/dashboard/web/test/integration/latency.test.ts` (SC-003, US1-4, research D-10):
  `--send-log --time-scale 4`, 20 fresh adapters on a mission scope; median ≤ 100 ms, every sample ≤ 500 ms
- [ ] T068 [P] [US3] Write `apps/dashboard/web/test/integration/streams.test.ts` (SC-004, US3-1): N = 10 listeners over
  K = 3 scopes with differing cursors → exactly K open streams on the stub's gauge
- [ ] T069 [P] [US3] [US4] Write `apps/dashboard/web/test/integration/recovery.test.ts` (SC-005, US4-4, US4-7, research
  D-16): kill the service after the second event at `--time-scale 1` → `reconnecting` → `connected`, one `resync` per
  listener, the fixture's cursor sequence delivered exactly once; a second case starts with no binary, keeps the
  adapter open, restarts the dashboard on the same port with the launcher → `connected` without a reload
- [ ] T070 [P] [US4] Write `apps/dashboard/web/test/integration/degraded.test.ts`: the four real-condition rows of the
  research D-16 SC-006 table (not found, also as a non-executable file; cannot execute; crashing; contract mismatch):
  status message, read and `/events` local answers, the server keeps running (SC-006, US4-1 to US4-3)
- [ ] T071 [P] [US4] Write `apps/dashboard/web/test/integration/shutdown.test.ts` (SC-007, FR-010): `SIGINT` and, in a
  second case, `SIGTERM` to the binary → exit 0 and no service process remains (launcher pid file)
- [ ] T072 [P] [US1] [US4] Write `apps/dashboard/web/playwright.config.ts` (Chromium, the dashboard started by the
  config against the built bundle) and `apps/dashboard/web/test/e2e/dashboard.spec.ts`: the shell in dashboard mode on
  `#/missions`, all nine reads and all five `Change` kinds (SC-001, US1-1 to US1-3), the degraded banners of the
  seven rows (SC-006 rendered half), the dashboard-mode check the `dashboard-e2e` plant breaks. Not run until #9–#14
  (dormant): neither `vitest.config.ts` (`test/unit/**`) nor `vitest.integration.config.ts` (`test/integration/**`)
  collects it, and the package typecheck alone covers it (T001 (c3)), so it neither fails at HEAD nor is `uncovered`.
  Paths: adds `apps/dashboard/web/playwright.config.ts`, `apps/dashboard/web/test/e2e/dashboard.spec.ts`

### CI and plants

- [ ] T073 [US2] [US3] Add the `dashboard` job ("Gate: dashboard", ubuntu-24.04, timeout 8 min) to
  `.github/workflows/ci.yml` per research D-14 (checkout, pinned Rust toolchain, the repository's node action with
  install, `cargo build --locked -p studio-dashboard -p studio-stub` without `test-seams`, one `id: gate` step running
  the plant's `ciCommand`); add `dashboard` to the proof-leg matrix's `gate` list and an `include` entry with every
  key the other entries carry (`ci.yml` proof-leg `include`; pinned by the test "ci.yml: every proof-leg entry sets
  jobs and deadline_ms ..." of `scripts/gate-proof/gate-proof.test.mjs`): `gate: dashboard`, `timeout` (about twice
  the measured leg, T078), `pnpm: 'true'`, `fetch: ''`, `install: 'true'`, `jobs: 1`, `deadline_ms: ''`; widen both
  proof-leg step conditions that are `matrix.gate == 'rust'` today, "Install the pinned Rust toolchain" and "Fetch
  locked crates", to `matrix.gate == 'rust' || matrix.gate == 'dashboard'`; add `dashboard` to `all.needs` (FR-017,
  FR-018). Prerequisites: T082. Paths: modifies `.github/workflows/ci.yml`
- [ ] T074 [P] [US3] Add `gates/plants/dashboard/plant.json` with `prepare` (the cargo build), `ciCommand` (typecheck,
  test, test:integration) and the two overlays of research D-14 (the `sse.ts` id carry-over, the `events.rs` hold)
- [ ] T075 [P] [US2] Add the upstream Origin overlay to `gates/plants/rust/plant.json` (caught by
  `apps/dashboard/server/tests/security.rs` and `apps/dashboard/server/tests/forwarding.rs`) (research D-14)
- [ ] T076 [P] [US1] Add `dashboard-e2e` to `gates/dormant.json` with the reason of research D-14 and
  `gates/plants/dashboard-e2e/plant.json` (`prepare`: cargo build and `playwright install chromium`; `ciCommand`:
  build and e2e; overlay: the entry mounts with `mode: 'desktop'`); no job, no matrix entry (operator decision F-1 A)
- [ ] T077 [P] [US2] Add `dashboard` and `dashboard-e2e` to the gate enum of
  `kitty-specs/storybook-scaffold-01M3SYDA/contracts/gate-proof-record.schema.json`
- [ ] T078 [US2] [US3] Run the gate-proof for `dashboard` and `rust` locally (`scripts/gate-proof`) and record that
  each plant is caught and the measured leg times (redacted) in `specs/017-dashboard-host/reviews/phase-7/notes.md`;
  set the `dashboard` proof timeout to about twice its measured leg

### Docs

- [ ] T079 [P] [US5] Update `docs/ci.md`: `Gate: dashboard` with budget and measured time, the rust leg re-measured,
  `dashboard-e2e` under "Dormant gates" with its re-activation, and the `unit-tests` re-activation step of research
  D-14 (remove `test` from Gate: dashboard's step and plant `ciCommand`, move the `sse.ts` plant to
  `gates/plants/unit-tests/`) (FR-018)
- [ ] T080 [P] [US5] Update `README.md` (FR-019, US5-1, US5-2, research D-08, D-09, D-18): a dashboard section with
  building both from one checkout, running against `studio-stub` and against a service, the four options, the
  loopback-only rule, platform limits, the missing-bundle answer until #9–#14, exit codes; add
  `@ocelle/studio-dashboard-web` to the `Gate: unit-tests` row of the README's gate table as it is on `main`
  (operator decision G3 a; no 016 note is assumed) (FR-018). Paths: modifies `README.md`

### Evidence

- [ ] T081 [US1] [US2] [US3] [US4] [US5] Run `tdd-check.sh 7` (status `pass`: the red commit of T082 and the final
  tests on base, under the suites 014 and op 034 (#225) select; the final-tests-on-base run comes out 1 from
  T082's `node` red, with the integration tests 0 or 1 on the phase 6 config and the binaries the leg builds, and
  the dormant e2e spec covered by the typecheck only, T001 (c); an exit 2 there is a stop for the operator, not a
  workaround), `cargo test --workspace`, `cargo clippy --workspace
  --all-targets -- -D warnings`, the package's `typecheck`, `test` and `test:integration` under load (Rules),
  `pnpm run hygiene` (or "not run" with the reason), and the README commands in a clean worktree (US5 Independent
  test); record each SC as passed or not run (SC-001 browser run, SC-006 rendered banner and US5-1 "serves the shell"
  are not run until `dashboard-e2e` returns) in `specs/017-dashboard-host/reviews/phase-7/notes.md`

---

## Dependencies and execution order

- **Phase prerequisites** (plan § Phases): 1 and 2 have none within this feature, and phase 1 does not start until
  op 034 (#225) is on `main` (Prerequisites, T001); 3 needs 1 and 2; 4 needs
  3; 5 needs 1; 6 needs 5; 7 needs 4 and 6. One valid serial order is 1 → 2 → 3 → 4 → 5 → 6 → 7; phases 5–6 can run
  beside 2–4 when two implementers are available, since their files do not overlap (Rust under `apps/dashboard/server` and `crates/studio-stub`,
  TypeScript under `apps/dashboard/web`).
- **Within a phase**: scaffold → red tests (one red commit) → green → evidence.
- **User stories**: US2 (security) is complete at the end of phase 3; US3 at the end of phase 5 (unit) and phase 7
  (integration); US4 at the end of phase 6 (state and copy) and phase 7 (real conditions); US1's browser run and US5's
  "serves the shell" wait on #9–#14 (dormant gate).

## Parallel opportunities

- Phase 1: T003 ∥ T004.
- Phase 2: T009 ∥ T010 ∥ T083; T013 beside T011, T012 and T084 (these three edit `crates/studio-stub/src/lib.rs`, so
  one after another).
- Phase 3: T016–T021 in parallel (T022 after T016); T023 ∥ T024 ∥ T028 once the red commit is in, then T025 → T026
  → T027 → T029.
- Phase 4: T032 ∥ T033 ∥ T034, then T035; T036 before T037 (the relay watches the status), T038 last.
- Phase 5: T041–T047 in parallel, then T048; T049 ∥ T050 ∥ T051, then T052 → T053 → T054.
- Phase 6: T056 (scaffold, with the integration config) first; T057–T060 in parallel; T061 ∥ T062 ∥ T063, then T064.
- Phase 7: T082 first, alone (the red commit); then T066–T072 in parallel (T067–T071 after T066, the launcher);
  T074–T077 in parallel after T073; T079 ∥ T080.

## Implementation strategy

- **MVP**: phases 1–3 give a loopback-only proxy that forwards reads safely and answers not-ready reads locally (US2,
  P1), testable with `curl` against the stub. Phase 4 adds the live stream and the status stream.
- **Increments**: phases 5–6 give the browser side; phase 7 proves the whole against real binaries in CI. The browser
  render (SC-001) arrives when #9–#14 re-activate `dashboard-e2e`.

## Notes

- **Fixture tests across phases.** A phase's review needs its own tests green, so this task list (and plan § Phases,
  item 1) splits each fixture test in two: phase 1's
  shape tests (T003, T004), which go green in phase 1, and the behaviour tests added in the phase that builds the
  behaviour (local answers: T022, phase 3; status messages and SSE frames: T035, phase 4; the TypeScript side of all
  six: T048, phase 5). Every fixture file is still read by both runtimes, and a one-sided field change still fails one
  test (FR-016).
- **TypeScript red and green evidence** (operator decision T1, relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck on 2026-12-22). Today's `story-test.sh` runs only `node --test` and `cargo test`
  and cannot see vitest. This task list is written against mission 014's model (`specs/014-story-test-ts-suites`,
  `contracts/story-suites.md`, `contracts/exit-mapping.md`) plus op 034 (#225), the 014 follow-up op that adds the
  `apps/*` suites, both on
  `main` before phase 1 (Prerequisites, T001):
  - `story-test.sh` runs only the suites that own a path the change touches (`story-suites.mjs --from --to`): here
    `apps/dashboard/server/**` and `crates/**` → `cargo`; `scripts/**` `*.test.mjs` and `gates/plants/**` → `node`;
    `apps/dashboard/web/**` → the dashboard web suite of op 034; shared inputs (`Cargo.toml`, `Cargo.lock`,
    `pnpm-lock.yaml`, `package.json`, `contracts/**`) → every suite; `specs/017-dashboard-host/**` ignored. Each
    suite maps onto the 0/1/2 contract; a test file no selected suite runs is `uncovered` (exit 2); each worktree
    installs Node dependencies offline from the shared store, and a missing module or package is exit 2, never 1.
  - So `red.sh N phase` and `tdd-check.sh N` judge phases 1, 5 and 6 from the dashboard web suite (and phase 1 also
    from `cargo`) like any Rust phase; no hand-reviewed log stands in for them, and no TypeScript phase records
    `tdd-exempt.md`.
  - What the tasks do for that model: every module or JSON file a red test imports exists from the phase's scaffold
    (T002's six fixture files as `[]`, T040, T056), so a red is an assertion failure; the web package's manifest and
    lockfile change is in the scaffold, before the red commit (014 US2-10); phase 1 touches shared inputs, so every
    suite runs in its checks (T007 records which).
  - What the tasks rely on op 034 for, checked by T001 and not worked around here: the suite's command and
    exit mapping, its counting of modules the scaffold adds when the final tests run on base (phase 1, where the
    package itself is absent on base; phases 5 and 6), test helpers under `apps/dashboard/web/test/**` as test files
    (so T066's launcher is overlaid from HEAD), and, for phase 7, a leg that runs `test/integration/**` with the
    binaries built in each worktree and the dormant `test/e2e/**/*.spec.ts` covered by the typecheck only (as 014
    FR-002 covers mission-shell's dormant `unit` project), so that neither is `uncovered` and the e2e spec never
    fails at HEAD (T001 (c1)–(c3)). If op 034 on `main` differs, T001 stops and the question goes to the operator.
- **Scaffold per phase.** Phases 1–6 have exactly one scaffold commit each (T002, T008, T015, T031, T040, T056), so the
  red tests compile and fail on assertions. Phase 7 needs none: its red test (T082) needs no new signature, and its
  integration tests import the phase 5–6 modules and the binaries already built. The one non-test file they need,
  `vitest.integration.config.ts`, is in phase 6's scaffold (T056) so it is on phase 7's base: a phase 7 scaffold
  would not help, because 014 keeps a missing config at exit 2 and its FR-018 counts a missing module as red only
  when the same file is assertion red on the scaffold, which these acceptance tests are not.
- **Phase 7 red.** The phase's red commit is T082 (the pinned gate set of `scripts/gate-proof/gate-proof.test.mjs`,
  `node` suite), recorded with `red.sh 7 phase`; it fails on the phase base and passes after T073–T077. The
  integration and e2e tests (T066–T072) run against behaviour built in phases 4 and 6, so they may pass on their first
  run; they are recorded as acceptance tests in the phase notes (plan § Phases, item 7), not as red evidence, and they
  are among the final tests `tdd-check.sh 7` runs on base and at HEAD under op 034's rules (T001 (c)).
