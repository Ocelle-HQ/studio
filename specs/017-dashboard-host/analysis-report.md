---
analyzed_at: 2026-12-22T01:38:05Z
input_digest: sha256:bd98a14cf873ada48e91cfbcdc0bf07b9ce4ea9742977411b2dc1cc0998145dc
critical: 0
high: 0
medium: 1
low: 3
coverage: 100
---

## Specification Analysis Report

Feature: `specs/017-dashboard-host` (Studio #21). Artifacts analysed: spec.md, plan.md, tasks.md, data-model.md,
research.md, contracts/{proxy-adapter,status-stream,degraded-copy}.md and quickstart.md, against
`.specify/memory/constitution.md`. This run follows 43ea0e3 (tasks after analysis) and 947dce5 (the spec's plan-gate
amendments and the A1 deferrals). No `before_analyze` or `after_analyze` hook is registered in
`.specify/extensions.yml`. The operator-approved deferrals marked "Deferred (A1)" are treated as covered by their
record: SC-001's browser run, SC-006's rendered banner, US1's Independent Test and US1-1 to US1-3, US4's rendered
banner, and US5's "serves the shell". The prerequisite that phase 1 waits for missions 005, 006 and 014 and for the
014 follow-up op to land on `main` is known and accepted, so it is not a finding.

**Prior findings (c3c1f44), now resolved:**

- I1: T002 and T040 now use `@moes-media/mission-shell` and `@moes-media/mission-ui`.
- I2: `thiserror` is dropped. `http 1.5.0` and `bytes 1.12.1` get exact workspace pins at the versions `Cargo.lock`
  already holds (verified). `test-util` is enabled for dev only. Research D-01 records this.
- U1: operator decision T1 makes the 014 suites the source of TypeScript evidence.
- E1: T027 now cites `Local answer.status`.
- U2: phase 7 now has a red commit, T082.
- C1: the `/events` exemption cases are in T033.
- C2: the Host, Origin and `Sec-Fetch-Site` edge cases are in T003 and T017.
- C3: the read after a restart on a new port is tested in T018.
- F1: T060 now spells out the host members.
- F3: T066 resolves the binaries from `CARGO_TARGET_DIR`.

Prior F2 (stale plan text) remains and is folded into F1 below.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U1 | Underspecification | MEDIUM | tasks.md:L568-572, L586-594 (T066), L611-612 (T072), L647-652 (T081), L713-725 (Notes); tasks.md:L81-97 (T001 (a)-(c)); `.specify/extensions/story/story-config.yml`:L14 (`test_pathspec`); `specs/014-story-test-ts-suites/spec.md` US6-5, US6-7 (branch `claude/tooling-story-test-suites`) | T081 expects `tdd-check.sh 7` to report `pass`. Its final-tests-on-base run puts phase 7's test files on top of the code from before phase 7. Several files those tests need are added in phase 7 itself and fall outside `test_pathspec`, so they are missing on base: `apps/dashboard/web/vitest.integration.config.ts` always, and `test/integration/launcher.ts` unless rule (b) counts it as a test file. Phase 7 has no scaffold, and 014 keeps a missing-module base run at exit 2 when there is no scaffold ("no scaffold each keep it at 2"). One unusable suite keeps the whole run at 2, even though T082's `node` suite gives 1. T001's rule (a) names only phases 1, 5 and 6. Rule (c) asks only that `test/integration/**` and `test/e2e/**/*.spec.ts` are not `uncovered`. Neither says how the base run treats a missing integration config, a missing launcher, or binaries that are not built. Neither says how the dormant `dashboard-e2e` spec, which matches `**/*.spec.ts` and cannot pass before #9–#14, is kept from both failing at HEAD and being `uncovered`. | Extend T001 (c) so it confirms the follow-up op's rule for phase 7's integration and e2e files in the final-tests-on-base run and at HEAD, and stops if that rule gives exit 2. Alternatively, move `vitest.integration.config.ts` and `launcher.ts` into phase 6 (scaffold or green) so they are on phase 7's base, and state how the dormant e2e spec is excluded from the dashboard web suite. |
| F1 | Inconsistency | LOW | plan.md:L49-55 (Primary Dependencies), L112-136 (Dependencies and landing order), L229-237 (phase 1), L268-279 (phase 7); tasks.md:L21-28, L98-131 (T002), L574-582 (T082), L689-694 (Notes) | The plan text was not updated after the tasks changes. It says the Rust deps are "the workspace pins already in `Cargo.toml`", but T002 adds `http` and `bytes` pins to the root `Cargo.toml` (research D-01 records this). Phase 1's file list omits the root `Cargo.toml` and `Cargo.lock`. Phase 1's red sentence ("failing until the phase named for that file") does not match the tasks' split into shape tests and behaviour tests. Phase 7's red is still "the integration tests", but the tasks use T082 (`scripts/gate-proof/gate-proof.test.mjs`, absent from the plan's phase 7 file list). The 014 prerequisite (operator decision T1) is missing from "Dependencies and landing order". The tasks' Prerequisites and Notes explain each point, so execution is not affected. | Optionally align plan.md's Technical Context, the phase 1 and phase 7 entries, and the landing order with the tasks at the next plan edit. |
| F2 | Inconsistency | LOW | spec.md:L25-29 (A1 record), L364-367 (FR-017); tasks.md:L608-612 (T072) | A1 says "Each affected line is marked 'Deferred (A1)'". FR-017 still lists "end-to-end in a browser" without that mark, and its browser run is exactly what A1 defers. FR-017 asks only that the item be a test, and T072 writes it, so FR-017 is met as worded. Only the deferral record's marking is incomplete. | Optionally add "Deferred (A1): the browser run" to FR-017's browser item. |
| U2 | Underspecification | LOW | spec.md:L19-29; tasks.md:L21-28; specs/017-dashboard-host/approvals.md:L7-8; constitution VIII | A1 (deferral of the browser-run acceptance items) and T1 (014 as the TypeScript evidence source) are recorded as relayed by an orchestrator session. approvals.md's only rows (spec, plan) predate 43ea0e3 and 947dce5. Constitution VIII judges acceptance on "operator decisions with the operator's id", and A1 changes what acceptance needs. This is not a conflict yet, because the tasks gate is still to be recorded. | When the tasks gate is recorded, name A1 and T1 in its note, so the deferral and the evidence decision are bound to an operator id before phase 7's acceptance relies on them. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 server binary, project root, port in use | Yes | T015, T020, T023, T029, T080 | |
| FR-002 loopback-only bind | Yes | T015, T020, T024 | |
| FR-003 Host allowlist | Yes | T003, T017, T025 | trailing dot, `[::1]`, no Host, two Hosts, case-insensitive name |
| FR-004 Origin and `Sec-Fetch-Site` | Yes | T003, T017, T025 | `file://`, two Origins, two `Sec-Fetch-Site`, navigation exception |
| FR-005 path and method rules | Yes | T017, T025 | `HEAD` refused (contract §2) |
| FR-006 upstream headers, response allowlist | Yes | T018, T026, T075 | |
| FR-007 read limits, `/events` exempt | Yes | T019, T026, T033, T037 | |
| FR-008 unbuffered `/events`, disconnect bound | Yes | T033, T037 | no-timeout case in T033 |
| FR-009 not-ready local answers, degraded table, current endpoint | Yes | T003, T018, T022, T026, T027, T032, T036, T059, T061, T070 | |
| FR-010 await `stop()` on signal | Yes | T034, T038, T071 | |
| FR-011 HTTP adapter reads | Yes | T042, T048, T049, T054 | |
| FR-012 SSE over fetch, framing | Yes | T043, T048, T050, T035 | |
| FR-013 shared streams, resume, join rule | Yes | T044, T048, T052 | |
| FR-014 connection state | Yes | T047, T053 | |
| FR-015 web entry, routing, copy, host members | Yes | T057, T058, T060, T062, T063, T064 | |
| FR-016 shared fixtures, both runtimes | Yes | T002, T003, T004, T005, T006, T022, T035, T048 | |
| FR-017 #21 acceptance against stub | Yes | T009, T010, T017-T020, T066-T072, T082 | browser item: T072, run Deferred (A1) (F2) |
| FR-018 gates | Yes | T073, T074, T079, T080, T082 | |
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
| `Config.port` | data-model.md:L10 | T015, T023 | consistent; no test asserts the default `6280`, only the README states it (T080) |
| `Config.web_root` | data-model.md:L11 | T015, T023, T028 | consistent |
| `Config.read_limits` | data-model.md:L12 | T015, T023, T026, T037 | consistent (no option; not applied to `/events`) |
| `Config.header_read_timeout` | data-model.md:L13 | T015, T023 | consistent (T021) |
| `ServerState.bound_port` | data-model.md:L27 | T025, T029 | consistent |
| `ServerState.core` | data-model.md:L28 | T029 | consistent |
| `ServerState.status` | data-model.md:L29 | T026, T029 | consistent (re-read per request) |
| `ServerState.platform` | data-model.md:L30 | T029 | consistent |
| `ServerState.shutdown` | data-model.md:L31 | T029, T038 | consistent |
| `StatusMessage.state` | data-model.md:L47 | T031, T036 | consistent (`null` only for host stop) |
| `StatusMessage.cause` | data-model.md:L48 | T031, T036 | consistent (six values plus `null`) |
| `StatusMessage.macos` | data-model.md:L49 | T031 | consistent |
| `StatusMessage.generation` | data-model.md:L50 | T031 | consistent |
| `Local answer.status` | data-model.md:L73 | T027 | consistent (contracts §2, §5, §6) |
| `Local answer.marker` | data-model.md:L73 | T027 | consistent (four markers) |
| `Local answer.problem` | data-model.md:L73 | T027 | consistent (`cause` only on `degraded`) |
| `SharedStream.key` | data-model.md:L83 | T052 | consistent |
| `SharedStream.listeners` | data-model.md:L84 | T052 | consistent |
| `SharedStream.startCursor` | data-model.md:L85 | T052 | consistent |
| `SharedStream.resumeCursor` | data-model.md:L86 | T052 | consistent |
| `SharedStream.delivered` | data-model.md:L87 | T052 | consistent |
| `SharedStream.generation` | data-model.md:L88 | T052 | consistent |
| `SharedStream.phase` | data-model.md:L89 | T052 | consistent |
| `SharedStream.retry` | data-model.md:L90 | T052 | consistent (D-06 values in T045) |

Every constrained field has an implementing-task citation, and no field citation is unresolved. No task-stated
constraint contradicts data-model.md.

**Constitution Alignment Issues:** none found.

- I, II, III, V, VI, VII and X hold in the plan and tasks.
- VI: the package names now follow the existing `@moes-media/*` names, which this mission does not rename.
- IV: operator decision L1 knowingly does not follow the shell README's SHOULD for external links. That README is not
  the constitution.
- VIII: every phase has a red commit or a planned one. T082 is the only planned edit of an existing test, and it
  removes no assertion. On recording A1 and T1 with an operator id, see U2. On the tooling risk in phase 7's evidence
  run, see U1. Neither is a principle conflict.

**Unmapped Tasks:** none. T001 (preconditions) serves every phase. T006 serves FR-016. T082 serves FR-017 and FR-018.

**Checks not run:** `pnpm run hygiene` and the package scripts did not run in this analysis, because `node_modules` is
absent in this worktree. This analysis records nothing as passing for them.

**Metrics:**

- Total Requirements: 28 (FR-001 to FR-021, SC-001 to SC-007)
- Total Tasks: 82 (T001-T082)
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- There are no CRITICAL or HIGH findings, so `/speckit-implement` may proceed once the tasks gate is approved and the
  phase 1 prerequisites (005, 006, 014 and the 014 follow-up op on `main`) are met.
- Before phase 7 starts (better, inside T001): settle U1. Have T001 (c) confirm the follow-up op's rule for phase 7's
  integration files and the dormant e2e spec, or move `vitest.integration.config.ts` and `launcher.ts` into phase 6.
- When recording the tasks gate: name A1 and T1 in the gate note (U2).
- LOW findings F1 and F2 are optional wording alignments in plan.md and spec.md.
