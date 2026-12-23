---
analyzed_at: 2026-12-22T01:43:28Z
input_digest: sha256:9ef36d28d813493f885ed9f71cdfefa45c99f244a40f1a864c104eacced757f3
critical: 0
high: 0
medium: 1
low: 1
coverage: 100
---

## Specification Analysis Report

Feature: `specs/017-dashboard-host` (Studio #21). Artifacts analysed: spec.md, plan.md, tasks.md, data-model.md,
research.md, contracts/{proxy-adapter,status-stream,degraded-copy}.md and quickstart.md, against
`.specify/memory/constitution.md`. This run follows 8e5422c (tasks after the second analysis, 90da4f4). No
`before_analyze` or `after_analyze` hook is registered in `.specify/extensions.yml`. The operator-approved deferrals
marked "Deferred (A1)" are treated as covered by their record: SC-001's browser run, SC-006's rendered banner, US1's
Independent Test and US1-1 to US1-3, US4's rendered banner, US5's "serves the shell", and FR-017's browser run. The
prerequisite that phase 1 waits for missions 005, 006 and 014 and for the 014 follow-up op to land on `main` is known
and accepted, so it is not a finding. The U1 fix was checked against mission 014's model (branch
`claude/tooling-story-test-suites`, `specs/014-story-test-ts-suites/spec.md` FR-001, FR-002, FR-008, FR-018 and
`contracts/story-suites.md`).

**Prior findings (90da4f4), now resolved:**

- U1 (phase 7): `vitest.integration.config.ts` is now in phase 6's scaffold (T056), so it is on phase 7's base.
  `launcher.ts` is a test file by T001 (b), so `tdd-check.sh 7` overlays it from HEAD, matching 014's handling of
  mission-shell `test/**` helpers through a `test_pathspec` entry (014 FR-008). The dormant e2e spec is collected by
  neither vitest config and covered by the typecheck only (T001 (c3), T072, tsconfig `test/**` in T002), matching
  014 FR-002's handling of mission-shell's dormant `unit` project. T001 (c1) asks the leg to build both binaries in
  every worktree. The Notes' reasoning that a phase 7 scaffold would not help agrees with 014: a missing config is a
  config error (FR-001, exit 2), and FR-018 condition 3 needs the same file assertion red on the scaffold. Phase 7's
  final-tests-on-base run is now specified to come out 1 (T081). One edge of the same mechanism remains; see U1 below.
- F1: plan.md now lists the `http`/`bytes` pins and the root `Cargo.toml`/`Cargo.lock` in phase 1, the shape/behaviour
  split of the fixture tests, T082's gate-proof red in phase 7, the integration config in phase 6, and 014 (T1) in
  "Dependencies and landing order".
- F2: FR-017's browser item now carries "Deferred (A1): the browser run".

Prior U2 is unchanged in the artifacts and remains below; the orchestrator reports it will be closed by the tasks-gate
record naming A1 and T1.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U1 | Underspecification | MEDIUM | tasks.md:L94-105 (T001 (c1)-(c2)), L514 (T055), L528-541 (T056), L574-577 (T065), L589-604 (T082 before T066-T071); plan.md:L278-283; `specs/014-story-test-ts-suites/spec.md` FR-001 ("config error", "zero tests collected" are exit 2), L354 ("A suite that runs zero tests ... is exit 2") | T001 (c2) confirms only the case where `vitest.integration.config.ts` exists and `test/integration/` holds no `*.test.ts` file. It does not ask how the dashboard web suite treats the integration leg when the config itself is absent: at HEAD and base of phases 1 and 5 (the suite is selected there: phase 1 touches shared inputs, phase 5 changes `apps/dashboard/web/**`), and in phase 6's final-tests-on-base run, where T056's scaffold adds the config but the base lacks it and the overlay carries only test files. Under 014's model a missing config is a config error (exit 2). If the op runs the leg whenever the dashboard web suite is selected, or decides by the config's presence, then `tdd-check.sh 6` (T065) and possibly T007/T055 come out 2. T001 would not have caught that in advance. The same no-integration-test condition also holds in phase 7's T082 red-commit worktree, which `tdd-check.sh 7` re-runs with its own selection. (c2)'s wording covers that case but names only phase 6. Either way the result is an operator stop, not a false pass. | Extend T001 (c2) to confirm that the integration leg gives no exit 2 when there is no `test/integration/**/*.test.ts`, whether or not `vitest.integration.config.ts` exists. For example, the leg runs only when such a file is present. Name the affected worktrees: phases 1 and 5, phase 6 base, and phase 7's red commit. |
| U2 | Underspecification | LOW | spec.md:L19-29; tasks.md:L21-28, L723-724; specs/017-dashboard-host/approvals.md:L7-8; constitution VIII | A1 (deferral of the browser-run acceptance items) and T1 (014 as the TypeScript evidence source) are recorded as relayed by an orchestrator session. approvals.md's only rows (spec, plan) predate both. Constitution VIII judges acceptance on "operator decisions with the operator's id", and A1 changes what acceptance needs. This is not a conflict yet, because the tasks gate is still to be recorded. | When the tasks gate is recorded, name A1 and T1 in its note (as planned), so the deferral and the evidence decision are bound to an operator id before phase 7's acceptance relies on them. |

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
| FR-017 #21 acceptance against stub | Yes | T009, T010, T017-T020, T066-T072, T082 | browser item: T072, run Deferred (A1), now marked in FR-017 |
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
- VI: the package names follow the existing `@moes-media/*` names, which this mission does not rename.
- IV: operator decision L1 knowingly does not follow the shell README's SHOULD for external links. That README is not
  the constitution.
- VIII: every phase has a red commit or a planned one. T082 is the only planned edit of an existing test, and it
  removes no assertion. Moving the complete integration config into T056's scaffold adds no behaviour and no test
  file. It is test configuration like phase 1's `vitest.config.ts` in T002, so the scaffold rule of
  `.specify/extensions/story/scripts/scaffold.sh` holds. On recording A1 and T1 with an operator id, see U2. On the
  tooling edge in the TypeScript evidence runs, see U1. Neither is a principle conflict.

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
- U1 (MEDIUM): extend T001 (c2) to cover the config-absent case and name the affected worktrees (manual edit of
  tasks.md). Otherwise, accept that an op that differs will surface as an operator stop at T007, T055 or T065
  rather than at T001.
- When recording the tasks gate, name A1 and T1 in the gate note (U2).
