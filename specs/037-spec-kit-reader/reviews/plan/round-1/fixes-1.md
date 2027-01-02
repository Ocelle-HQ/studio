# Squad round 1: fixes 1

Confirmed findings of `refute.md`, with the operator's Decision for each fork (relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck on 2027-01-02). Duplicates are resolved through the finding they duplicate. Two
questions the fixes raised are left to the operator in plan.md § Operator decisions: Q-1 (a run whose `state.json`
gives no `workflow_id`; needed before phase 3) and Q-2 (no phase draws the `security` lens, and only phase 2 draws
`ci-perf`).

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-ARCHITECTURE-1-003 | fixed | contracts/event-mapping.md § Settling "Directories", rows 6 and 9, notes on a subfolder moved and `.specify/` moved; research.md R9 Settling; data-model.md Index; spec.md US3 s3, FR-022; research.md R10 `stream.rs`, `watch.rs` |
| PLAN-ARCHITECTURE-1-004 | fixed | research.md R3 § Boundary scan (word-bounded API paths, `studio_core::spec_kit` only, `OpenOptions`/`libc::` in `safe.rs` read-only only, `#![forbid(unsafe_code)]`, seeded pass and fail samples); plan.md Constitution Check II |
| PLAN-ARCHITECTURE-1-005 | fixed | research.md R2 "Mapping to the port"; contracts/reader-api.md "Intended mapping to the port" ("one to one" dropped) |
| PLAN-ARCHITECTURE-1-006 | fixed | plan.md Constitution Check II (FR-001's exclusivity: Not touched + scope-check here, #35 afterwards, crate README); plan.md phase 3 |
| PLAN-CI-PERF-1-001 | decided: (a) | research.md R13 "The rust plant" (overlay to `EvidenceWorkflowRun`, gate-proof leg evidence), R14 (`featureId` never set), R3 boundary pin; plan.md phase 2 (in phase 2, as the operator specified), phase 3 re-run, Not touched, Paths shared, Risks; quickstart.md |
| PLAN-CI-PERF-1-002 | fixed | research.md R13 (medians of at least three runs a side, run and job ids); plan.md Technical Context, phases 2 and 6 |
| PLAN-CI-PERF-1-003 | fixed | plan.md § Risks (two jobs, rerun rule, evidence); research.md R10 Latency (count, p50, p95, max in the failure message) |
| PLAN-CI-PERF-1-004 | fixed | spec.md SC-006 (cites R13's four budgets); plan.md phase 2 (budgets and base into docs/ci.md), phase 6 (growth only); research.md R13 |
| PLAN-CONTRACT-1-001 | fixed | contracts/event-mapping.md definitions, § Resource paths, rows 3 and 4; spec.md US3 s2 and s3; research.md R6 "Document paths", R9 Mapping, R10 (exact resource JSON); contracts/reader-api.md Change stream |
| PLAN-CONTRACT-1-002 | fixed | contracts/reader-api.md `document_content` (root-relative path, Ok exactly for listed paths, NotFound without opening); research.md R10 trust cases |
| PLAN-CONTRACT-1-003 | decided: (a) | research.md R6 "Document kinds: the one rule"; spec.md US2 s4 and the case-only edge case; research.md R10 damaged cases |
| PLAN-CONTRACT-1-004 | fixed | research.md R10 Coherence (rules 1 to 6; rule 5 in damaged and trust), R7 "Single-read coherence"; data-model.md What a read computes; contracts/reader-api.md Reads |
| PLAN-CONTRACT-1-006 | fixed | research.md R14 (field mapping, status rule, `endedAt` terminal only, steps in key order, `featureId` never set, damaged cases, the 1.4.8 status set recorded as phase 3's first task); plan.md phase 3; open question Q-1 for the run without `workflow_id` |
| PLAN-CONTRACT-1-007 | fixed | data-model.md Subscription (seq assigned at delivery); research.md R9 Stream; contracts/reader-api.md Change stream; contracts/event-mapping.md Stream-level events; research.md R10 `stream.rs` (queue of 2, refill after reset) |
| PLAN-CONTRACT-1-008 | fixed | research.md R12 (four seeded directions); plan.md phase 1; quickstart.md |
| PLAN-CONTRACT-1-009 | fixed | research.md R11 "Contract prose"; plan.md phase 2, Source tree, Not touched, Paths shared, Constitution Check III |
| PLAN-CONTRACT-1-010 | fixed | research.md R2 (three reads plus the stream); spec.md US1 s4 (clarified); contracts/reader-api.md Reads |
| PLAN-CORRECTNESS-1-001 | decided: (a) | spec.md FR-004, FR-013, FR-018, FR-022, US3 independent test and s10, US4 independent test and s2, Edge Cases, Key Entities; research.md R5; contracts/event-mapping.md (old row 1 dropped, row 10); data-model.md FD; plan.md Input, Operator decisions; research.md R10 trust and watch cases. Edits the approved spec; the operator re-approves it at the plan gate |
| PLAN-CORRECTNESS-1-002 | fixed | research.md R9 "Watch set", "Targets that appear and disappear", "A failed watch add"; contracts/event-mapping.md § Watched and ignored, the first-run note, Stream-level events; data-model.md Watch set; spec.md FR-013, Edge Cases; research.md R10 `watch.rs` |
| PLAN-CORRECTNESS-1-006 | decided: (a) | moot under PLAN-CORRECTNESS-1-001 (a): `feature.json` is not read, so no existence rule remains (research.md R5) |
| PLAN-CORRECTNESS-1-008 | fixed | one `settle(now, probe)` signature in research.md R9, data-model.md Debouncer and contracts/reader-api.md § Test surface; contracts/reader-api.md Opening (only `subscribe` starts the watcher) |
| PLAN-CORRECTNESS-1-009 | fixed | research.md R7 (keywords present in the bundle, annotations ignored, schema positions only; "exactly the constructs rust-safe.mjs admits" dropped) |
| PLAN-DOCS-HYGIENE-1-001 | fixed | plan.md D-1 (option B described as not viable, with its real cost and 018 R18 alternative C) |
| PLAN-DOCS-HYGIENE-1-003 | fixed | plan.md § Phases "Review lenses" table (computed with `phaseLenses` from the new phase paths); open question Q-2 for the security and ci-perf gap |
| PLAN-DOCS-HYGIENE-1-004 | fixed | plan.md phase 6 (limits in the crate README, linked from the layout row; no "Known limits" reference); Source tree |
| PLAN-RUST-HOST-1-001 | decided: (a) | research.md R3 step 5 (Linux `/proc/self/fd` via `AsRawFd`, fail closed with `handle-unverified`; macOS, other Unix and Windows documented limits; alternatives corrected on `libc`); spec.md FR-018, US4 s1; data-model.md Diagnostics |
| PLAN-RUST-HOST-1-002 | fixed | research.md R3 steps 3 and 4 (regular file before and on the handle, `O_NONBLOCK` via read-only `OpenOptions` in `safe.rs` only), § Boundary scan; data-model.md `not-a-regular-file`; spec.md FR-018, US4 test list; research.md R10 FIFO case |
| PLAN-RUST-HOST-1-005 | fixed | contracts/reader-api.md Change stream (`subscribe -> Result`, `watcher-start`, `EndReason` `WatcherFailed` and `ReaderDropped`, `thread::Builder`); research.md R2, R9 End and Start; data-model.md; research.md R10 `stream.rs` through `subscribe_with` |
| PLAN-RUST-HOST-1-006 | fixed | research.md R7 "`Malformed` on the read path"; contracts/reader-api.md § Test surface (`before_validate`); research.md R10 `schema.rs` |
| PLAN-RUST-HOST-1-008 | fixed | contracts/reader-api.md (`Reader: Send + Sync`, `Subscription: Send`); research.md R2, R10 `api.rs`; plan.md phases 3 and 5 |
| PLAN-RUST-HOST-1-009 | fixed | data-model.md § Limits (one behaviour, `OpenError::InvalidLimits`, ranges for every field); research.md R4 Validation; contracts/reader-api.md Opening |
| PLAN-SECURITY-1-001 | fixed | research.md R8 (`with_follow_symlinks(false)`, `NonRecursive` only), R9 Watch set (R3 steps 1-2 before each watch, events under symlinked entries dropped), R4 (`max_watches`); spec.md FR-018, FR-019, US4 s1; contracts/event-mapping.md; research.md R10 symlinked-folder watch cases |
| PLAN-SECURITY-1-005 | fixed | research.md R8 (`event_kinds` without access kinds), R9 Debounce (access events dropped); contracts/event-mapping.md § Watched and ignored; spec.md FR-013; research.md R10 read-while-subscribed case |
| PLAN-SECURITY-1-006 | fixed | research.md R4 (`max_pending`, `raw_queue`), R9 "Bounded input"; data-model.md Limits and Pending; spec.md FR-019; contracts/event-mapping.md Stream-level events; research.md R10 `stream.rs` |
| PLAN-TESTABILITY-1-001 | decided: (a) | research.md R12 "Red evidence" (`tdd-exempt.md` kind `no-behaviour`, seeded cases against an accept-all stub, not recorded with `red.sh`); plan.md phase 1, Constitution Check VIII |
| PLAN-TESTABILITY-1-002 | fixed | plan.md phases 3, 4 and 5 (scaffold commits with `scaffold.sh`, named items and paths); Constitution Check VIII; research.md R10 |
| PLAN-TESTABILITY-1-003 | fixed | contracts/reader-api.md § Test surface (`Debouncer`, `Probe`, `Settled`, `subscribe_with`, `EventSource`, `SourceEvent`); research.md R2, R9; plan.md phase 5 scaffold |
| PLAN-TESTABILITY-1-004 | fixed | research.md R10 Derivation (`tests/derivation.rs`), R6 Stage; plan.md phase 3 paths; quickstart.md |
| PLAN-TESTABILITY-1-005 | fixed | research.md R3 (hooks between check and open and between metadata and read); contracts/reader-api.md § Test surface (`after_check`, `after_metadata`); plan.md phase 4 scaffold; research.md R10 trust cases |
| PLAN-TESTABILITY-1-006 | fixed | research.md R10 "Unreadable root" (root replaced by a file, always; `chmod 000` when uid is not 0, CI evidence); spec.md FR-022; quickstart.md |
| PLAN-TESTABILITY-1-009 | fixed | research.md R10 "Waiting and absence" (sentinel event, consecutive seq, no sleep) |
| PLAN-TESTABILITY-1-010 | fixed | research.md R3 § Tree check (before/after snapshots in trust and damaged), § Boundary scan (comments and strings removed, seeded samples); research.md R10 |
| PLAN-TESTABILITY-1-011 | fixed | research.md R4 (sparse 8 GiB file as tasks, document and JSON, 2 s bound, `cap read`); R10 limits cases |
| PLAN-TESTABILITY-1-012 | fixed | research.md R6 Text (cut only past `DOCUMENT_TEXT_CAP`; an incomplete last code point under the cap is `binary`; cases on both sides); data-model.md § Text content |
