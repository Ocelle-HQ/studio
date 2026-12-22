# Squad round 1: fixes 1

Fix pass 1 of squad round 1 (plan). Operator decisions relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck on
2026-12-22: F-1 option A (already recorded in refute.md), K1 (a) PLAN-CONTRACT-1-007, K2 (b) PLAN-CONTRACT-1-009, K3
(a) PLAN-FRONTEND-1-001, K4 (a) PLAN-SECURITY-1-003, K5 (a) PLAN-SECURITY-1-004. The operator allowed the spec
amendments these need (FR-004 and US2-3, FR-009 and SC-006, FR-015) without re-recording the spec gate. Dashboard
retry stays deferred to #102. Duplicates are resolved with the finding they duplicate; PLAN-TESTABILITY-1-009 was
refuted.

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-CORRECTNESS-1-001 | fixed | research D-10 (run-time launcher, pid and port file), D-16; plan phase 7 (`test/integration/launcher.ts`) |
| PLAN-CORRECTNESS-1-002 | fixed | research D-10 (open-stream gauge, `--stream-capacity`), plan Scale/Scope and phase 2 |
| PLAN-CORRECTNESS-1-003 | fixed | research D-16 (SC-006 row-by-row mapping, corrected conditions), D-17 (rendered banner not run); spec US4 Independent Test |
| PLAN-CORRECTNESS-1-007 | fixed | research D-07 (resume cursor, delivered flag, join cases); data-model SharedStream; D-13 `join-rule.json` |
| PLAN-CORRECTNESS-1-009 | fixed | research D-01, D-05 (generation from `CoreStatus.generation` via `select!`); plan Names, Dependencies, tree (D-01 to D-20) |
| PLAN-TESTABILITY-1-001 | fixed | research D-10 (stub request counter), plan phase 3 (`tests/forwarding.rs`, `tests/security.rs`); quickstart |
| PLAN-TESTABILITY-1-004 | fixed | research D-10 (`--time-scale 4`, held frame fails the 500 ms bound; relay-hold plant D-14) |
| PLAN-TESTABILITY-1-005 | fixed | research D-16 (test-driven `ScriptedCore`, chosen generation); data-model ServerState (`HostStatus.ready`) |
| PLAN-TESTABILITY-1-006 | fixed | research D-12 (`start.ts`, `test/unit/entry.test.ts`); plan tree and phase 6 |
| PLAN-TESTABILITY-1-007 | fixed | research D-05 (`ReadLimits` in `Config`, `tests/limits.rs` with a fake upstream); data-model Config |
| PLAN-TESTABILITY-1-008 | fixed | research D-10, D-16 (pid file, kill after the second event at `--time-scale 1`, crashing launcher, cursor sequence once each), D-20 (SC-007) |
| PLAN-TESTABILITY-1-010 | fixed | plan Phases (red tests per phase, `crates/studio-stub/tests/`, named `test/unit/*.test.ts`, `tests/cli.rs` exits); Constitution Check VIII |
| PLAN-CONTRACT-1-001 | fixed | research D-05 (keep-alive only at frame boundaries); proxy-adapter §4; D-13 `sse-frames.json` relay cases, `tests/events.rs` |
| PLAN-CONTRACT-1-002 | fixed | proxy-adapter §4 "Stream outcome" (ordered, declared statuses only); D-13 `stream-outcomes.json` |
| PLAN-CONTRACT-1-003 | fixed | research D-06 (`X-Studio-Generation`, wait against the latest status, one resync per reconnect); proxy-adapter §4, §5; status-stream adapter rules; data-model SharedStream |
| PLAN-CONTRACT-1-004 | fixed | proxy-adapter §4 framing (per-frame id, empty id, NUL id, data-less frame, 1 MiB cap); D-05 relay frame cap; D-13 cases run through `FrameReader` |
| PLAN-CONTRACT-1-005 | fixed | research D-13 (`src/adapter/routes.ts` reads the route table, unreserved encoding, `routes.test.ts`); proxy-adapter §3 |
| PLAN-CONTRACT-1-006 | fixed | data-model StatusMessage mapping table (unknown reason → degraded with `null` cause; `null` state only for host stop); proxy-adapter §5; status-stream Wire |
| PLAN-CONTRACT-1-007 | decided: (a) | spec FR-009 table, US4 and US4-3, SC-006 (seven rows); data-model mapping (`pin-unreadable`); degraded-copy.md; proxy-adapter §5; research D-16 |
| PLAN-CONTRACT-1-009 | decided: (b) | research D-18 (skew out of scope, no build stamp); spec Assumptions; quickstart Build |
| PLAN-CONTRACT-1-011 | fixed | research D-03 (four markers, proxy-adapter §6 the single list) |
| PLAN-FRONTEND-1-001 | decided: (a) | spec FR-015; research D-19 (`src/host.ts`, `test/unit/host.test.ts`); data-model Host; plan tree and phase 6 |
| PLAN-FRONTEND-1-003 | fixed | research D-14 (`svelte-check` typecheck first in the gate step and plant `ciCommand`); quickstart |
| PLAN-FRONTEND-1-004 | fixed | research D-04, D-19 (`data-theme`, linked `layout.css`, no inline script or style) |
| PLAN-FRONTEND-1-005 | fixed | research D-15 (route = hash without `#`, never decoded; empty hash; `'#' + route`; compare before `setRoute`; test) |
| PLAN-FRONTEND-1-006 | fixed | research D-08; plan tree and phase 1 (`.gitignore`, `eslint.config.mjs`) |
| PLAN-RUST-HOST-1-002 | fixed | research D-05 (gauge on body drop, keep-alive 500 ms, bound restated, `--heartbeat-ms 100`); D-10; plan Performance Goals |
| PLAN-RUST-HOST-1-003 | fixed | research D-20 (signals per OS, order, 10 s deadline, exit codes, `tests/shutdown.rs`); D-02 exit codes |
| PLAN-RUST-HOST-1-005 | fixed | research D-20 (`http1::Builder` with timer and `header_read_timeout`, `tests/serve.rs`); plan tree `src/serve.rs` |
| PLAN-RUST-HOST-1-007 | fixed | research D-20 status pump; data-model Status pump; plan phase 4 (`tests/status.rs`, more than 64 transitions) |
| PLAN-SECURITY-1-001 | fixed | research D-08 (exact resolver rule and cases in `tests/security.rs`, `local-answers.json`) |
| PLAN-SECURITY-1-003 | decided: (a) | spec FR-004, US2 Independent Test and US2-3, Edge Cases, SC-002; research D-03 step 3; proxy-adapter §2 rule 3; D-13 `local-answers.json` |
| PLAN-SECURITY-1-004 | decided: (a) | research D-16 (`test-seams` feature, self dev-dependency for `Gate: rust`, CLI test); plan Primary Dependencies, tree, Constitution Check II |
| PLAN-SECURITY-1-005 | fixed | research D-08 (missing-bundle problem body, fixed title, security headers); proxy-adapter §1, §6 |
| PLAN-CI-PERF-1-001 | fixed | research D-14 (dashboard plants caught by its own tests, `prepare` builds the binaries, Rust toolchain in the proof leg, Origin plant moved to `Gate: rust`) |
| PLAN-CI-PERF-1-002 | fixed | research D-14, D-17 (`dashboard-e2e` dormant gate with `gates/plants/dashboard-e2e/`); plan Summary, Dependencies, tree; quickstart |
| PLAN-CI-PERF-1-003 | fixed | research D-14; plan tree and phase 7 (gate-proof-record schema enum) |
| PLAN-CI-PERF-1-005 | fixed | research D-14 (re-activating `unit-tests` removes the duplicate in the same PR, docs/ci.md step); plan phase 7 |
| PLAN-DOCS-HYGIENE-1-001 | fixed | contracts/degraded-copy.md not-found and cannot-execute rows; spec FR-009 table |
| PLAN-DOCS-HYGIENE-1-002 | fixed | quickstart "Run against the stub"; plan phase 7 README; research D-17 |
| PLAN-DOCS-HYGIENE-1-003 | fixed | spec US3 "Why this priority" (path and §2) |
| PLAN-DOCS-HYGIENE-1-004 | fixed | plan Constitution Check, Quality gates row (item content and branch path) |
| PLAN-DOCS-HYGIENE-1-005 | fixed | research D-17 (27 import lines in 19 files, with the grep) |
| PLAN-DOCS-HYGIENE-1-008 | fixed | spec Assumptions (retry deferred to #102) |

Open question for the operator raised by this pass (not decided): research D-19, whether the dashboard shows an
external link's destination before opening it (the shell README's SHOULD); the plan opens it directly in a new tab.
