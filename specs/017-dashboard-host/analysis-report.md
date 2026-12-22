---
analyzed_at: 2026-12-22T01:25:13Z
input_digest: sha256:14eab42f801d26dc524aeb7979d2f822cad7e1715e56db621788072146aa622c
critical: 0
high: 4
medium: 3
low: 4
coverage: 100
---

## Specification Analysis Report

Feature: `specs/017-dashboard-host` (Studio #21). Artifacts analysed: spec.md, plan.md, tasks.md, data-model.md,
research.md, contracts/{proxy-adapter,status-stream,degraded-copy}.md, quickstart.md, against
`.specify/memory/constitution.md` 1.0.0. No `before_analyze` or `after_analyze` hook is registered in
`.specify/extensions.yml`.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I1 | Inconsistency | HIGH | tasks.md:L84-85 (T002), tasks.md:L389 (T040); plan.md:L54-55, plan.md:L100 | T002 makes the web package depend on `@ocelle/mission-shell` and `@ocelle/mission-ui` (`workspace:*`), and T040 types the adapter against `@ocelle/mission-shell`. The plan names `@moes-media/mission-shell` and `@moes-media/mission-ui`, and says existing `@moes-media/*` packages are renamed by #6, not here. `packages/mission-shell/package.json` on this branch and on `origin/main` is `@moes-media/mission-shell`. A `workspace:*` dependency on a name no workspace package has fails `pnpm install`, and renaming the packages to fix it would break FR-020 and constitution VI ("existing names change in the rename PR, not piecemeal"). | Edit T002 and T040 to use `@moes-media/mission-shell` and `@moes-media/mission-ui`, as the plan says. |
| I2 | Inconsistency | HIGH | tasks.md:L76-80 (T002); plan.md:L49-51; Cargo.toml `[workspace.dependencies]`; research D-01 | The plan says "no new crate" and lists only the workspace's exact pins. T002 adds `thiserror`, which is not in `Cargo.lock` at all, so it is a new crate that has not gone through the 14-day age gate D-01 cites. T002 also adds `http` and `bytes`, which are only transitive in `Cargo.lock` and have no workspace pin, and the `tokio` `test-util` feature, which no research decision records. | Remove `thiserror`, or have the plan or research record it as a new pinned dependency with operator approval. Pin `http` and `bytes` in `[workspace.dependencies]` at the lockfile versions, or drop them in favour of axum's re-exports. Record `test-util` in the plan's Technical Context. |
| U1 | Underspecification | HIGH | tasks.md:L392, L444, L465, L493 (phases 5 and 6 `red.sh`/`tdd-check.sh`), tasks.md:L612-619 (Notes); `tooling/speckit/bin/story-test.sh`; `.specify/extensions/story/scripts/tdd-check.sh` L1-18 | `story-test.sh` runs only `node --test` over `*.test.mjs` and `cargo test`, so it never runs vitest `*.test.ts`. The red commits of phases 5 and 6 change only TypeScript tests. For those phases, `red.sh N phase` sees no assertion failure and records nothing. `tdd-check.sh` checks "final tests fail against base" and "fail against scaffold" with the same command, so it will report `fail`, and the review must record that as a blocking finding. The tasks list this as an open item (`red-ts.log` as stand-in evidence) and do not resolve it. This is not graded as a constitution conflict: VIII's substance (a red commit on its own, with test output on a named commit) can still be met. As written, though, the phase 5 and 6 steps cannot pass the flow's own gate. | Before phase 5 starts, get an operator or tooling decision: either (a) add a `vitest` suite to `story-test.sh`, which is a tooling change outside this mission, or (b) have each TypeScript phase record its accepted evidence form (for example `tdd-exempt.md`, or a documented `red-ts.log` check the review accepts). Then edit T048, T055, T057 and T065 to follow that decision. |
| E1 | Coverage | HIGH | data-model.md:L73 (`Local answer`); tasks.md:L287-289 (T027), L104-105 (T003), L267-270 (T022) | Constrained field `Local answer.status` has no explicit citation in an implementing task. T027, which implements the local answers, cites only `Local answer.marker` and `Local answer.problem`. `Local answer.status` is cited only in the test tasks T003 and T022, which do not count as coverage. | Add `Local answer.status` (data-model.md) to T027's citations. |
| U2 | Underspecification | MEDIUM | tasks.md:L507, L567, L620-624 (phase 7) | Phase 7 has no scaffold. Its integration tests are vitest, so `story-test.sh` cannot see them, and they "may pass on their first run". The rest of the phase is CI, plants and docs. No red commit or `tdd-exempt.md` kind is planned, but T081 runs `tdd-check.sh 7`, which will report `fail` (no red, final tests not failing on base under the test command). | State phase 7's TDD path explicitly: a `tdd-exempt.md` (kind `no-behaviour` for the CI and docs part, with the acceptance tests listed), or the TypeScript evidence form U1 decides. |
| C1 | Coverage | MEDIUM | spec.md:L94-96 (US2-7), L271-275 (FR-007, FR-008); tasks.md:L252-255 (T019), L335-342 (T033) | FR-007 and US2-7 say `/events` is exempt from the read body cap and deadline, and FR-008 says it has no server-side timeout. No task tests either: T019 covers reads only, and T033 does not keep a stream open past `Config.read_limits.deadline` or past a body larger than the cap. A relay that applied the read limits would pass every listed test. | Add to T033 (or T019) a case with small `Config.read_limits`: an `/events` stream that stays open past the deadline and relays more bytes than the body cap. |
| C2 | Coverage | MEDIUM | spec.md:L207-209 (Edge Cases), L252-258 (FR-003, FR-004); contracts/proxy-adapter.md §2 rules 1-3; tasks.md:L232-236 (T017) | T017 omits several stated request-rule cases. On Host: a trailing dot, `[::1]:<port>` and no Host at all (FR-003: "Any other Host, or none, MUST get 403"). On Origin: `file://` (Edge Cases) and two `Origin` headers. On fetch metadata: two `Sec-Fetch-Site` headers (FR-004: "exactly one"). Only some of these are in T003's `local-answers.json` list. | Add these cases to T017's list and to the `local-answers.json` case list in T003. |
| C3 | Coverage | LOW | spec.md:L222-223 (Edge Cases); tasks.md:L283-286 (T026), L519-522 (T069) | Edge case: when the service restarts on a new port, the proxy uses the new endpoint for the next read. The read path (T026) has no test where the scripted core's ready endpoint moves between two reads. Streams are covered by `relay_ends_on_generation_change`. | Add a `tests/forwarding.rs` case: script a ready endpoint on a second port with a new generation, and assert that the next read reaches it. |
| F1 | Inconsistency | LOW | tasks.md:L477-480 (T060); spec.md:L336-340 (FR-015); research D-19 | T060's wording drops parts of FR-015 and D-19: it names only `noopener`, but D-19 says `noopener,noreferrer`. It does not mention the mixed-case scheme case, or `copyText` returning `manual` when the Clipboard API is absent or rejects. T060 cites D-19, which lists all of these, so this is wording drift, not a gap. | Spell out in T060 `'noopener,noreferrer'`, the mixed-case `HTTPS:` and `javascript:` hrefs, and the clipboard rejection and absence cases. |
| F2 | Inconsistency | LOW | plan.md:L235-237 (phase 1 red rule); tasks.md:L606-611 (Notes) | The plan says each phase 1 fixture test fails "until the phase named for that file". The tasks split each fixture test into a phase 1 shape test and a later behaviour test. The Notes explain and justify this, but the plan text is not updated. | Optionally align the plan's phase 1 sentence with the split in the tasks. Execution is not affected. |
| F3 | Inconsistency | LOW | tasks.md:L510-514 (T066); `tooling/speckit/bin/story-test.sh` (CARGO_TARGET_DIR) | T066's launcher starts `target/debug/studio-dashboard`. In story worktrees, `CARGO_TARGET_DIR` points at the main checkout's `target/`, so the worktree's own `target/debug` may not hold the binary that was just built. | Have the launcher resolve the binary from `CARGO_TARGET_DIR` when it is set, falling back to `target/debug`. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 server binary, project root, port in use | Yes | T015, T020, T023, T029, T080 | |
| FR-002 loopback-only bind | Yes | T015, T020, T024 | |
| FR-003 Host allowlist | Yes | T003, T017, T025 | missing edge cases (C2) |
| FR-004 Origin and `Sec-Fetch-Site` | Yes | T003, T017, T025 | duplicate-header cases missing (C2) |
| FR-005 path and method rules | Yes | T017, T025 | |
| FR-006 upstream headers, response allowlist | Yes | T018, T026, T075 | |
| FR-007 read limits, `/events` exempt | Yes | T019, T026 | exemption untested (C1) |
| FR-008 unbuffered `/events`, disconnect bound | Yes | T033, T037 | no-timeout untested (C1) |
| FR-009 not-ready local answers, degraded table | Yes | T003, T022, T027, T032, T036, T059, T061, T070 | |
| FR-010 await `stop()` on signal | Yes | T034, T038, T071 | |
| FR-011 HTTP adapter reads | Yes | T042, T048, T049, T054 | |
| FR-012 SSE over fetch, framing | Yes | T043, T048, T050, T055 | |
| FR-013 shared streams, resume, join rule | Yes | T044, T048, T052 | |
| FR-014 connection state | Yes | T047, T053 | |
| FR-015 web entry, routing, copy, host members | Yes | T057, T058, T060, T062, T063, T064 | T060 wording (F1) |
| FR-016 shared fixtures, both runtimes | Yes | T003, T004, T005, T006, T022, T035, T048 | |
| FR-017 #21 acceptance against stub | Yes | T009, T010, T017-T020, T066-T072, T073 | browser run in dormant `dashboard-e2e` |
| FR-018 gates | Yes | T030, T073, T074, T079, T080 | |
| FR-019 README | Yes | T080 | |
| FR-020 mission-ui/mission-shell unchanged | Yes | Rules, T064 | I1 must not be resolved by renaming |
| FR-021 host status stream | Yes | T031, T032, T036, T046, T053 | |
| SC-001 nine reads, five Change kinds in a browser | Yes | T072 | written; not run until #9-#14 (dormant, operator F-1) |
| SC-002 a test per security rule, zero forwarded | Yes | T017, T018, T020, T075 | |
| SC-003 first-event latency | Yes | T010, T012, T067, T074 | |
| SC-004 K upstream streams for N listeners | Yes | T044, T068 | |
| SC-005 no loss or repeat, one `resync` | Yes | T044, T069 | |
| SC-006 seven degraded rows, transition and recovery | Yes | T032, T059, T069, T070, T072 | rendered banner dormant |
| SC-007 no service process after signal | Yes | T071 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Config.project_root` | data-model.md:L9 | T015, T023 | consistent (exit 2, names the option, not the path; T020) |
| `Config.port` | data-model.md:L10 | T015, T023 | consistent; default `6280` asserted by no test, only in the README (T080) |
| `Config.web_root` | data-model.md:L11 | T015, T023, T028 | consistent |
| `Config.read_limits` | data-model.md:L12 | T015, T026 | consistent (no option, T023) |
| `Config.header_read_timeout` | data-model.md:L13 | T015, T023 | consistent (T021) |
| `ServerState.bound_port` | data-model.md:L27 | T025, T029 | consistent |
| `ServerState.core` | data-model.md:L28 | T029 | consistent |
| `ServerState.status` | data-model.md:L29 | T026, T029 | consistent |
| `ServerState.platform` | data-model.md:L30 | T029 | consistent |
| `ServerState.shutdown` | data-model.md:L31 | T029, T038 | consistent |
| `StatusMessage.state` | data-model.md:L47 | T031, T036 (map_status via T035) | consistent (`null` only for host stop) |
| `StatusMessage.cause` | data-model.md:L48 | T031, T035 | consistent (six values plus `null`) |
| `StatusMessage.macos` | data-model.md:L49 | T031 | consistent |
| `StatusMessage.generation` | data-model.md:L50 | T031 | consistent |
| `Local answer.status` | data-model.md:L73 | none | uncovered: cited only by the test tasks T003 and T022, not by T027 (E1); the values agree with contracts §2 and §5 |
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

No unresolved field citations. One field, `Local answer.status`, has no implementing-task citation (E1). No task-stated constraint contradicts data-model.md.

**Constitution Alignment Issues:** none found. Principles I, II, III, V, VI, VII and X hold in the plan and tasks. On
IV: the constitution-check table records operator decision L1, which knowingly does not follow the shell README's
SHOULD for external links; that README is not the constitution. On VIII: see U1 and U2, which are flow-tooling gaps,
not principle conflicts. If I1 were fixed by renaming `packages/*`, it would conflict with VI and FR-020; the
recommended fix does not.

**Unmapped Tasks:** none. T001 (preconditions) serves every phase and its stories; T006 serves FR-016.

**Metrics:**

- Total Requirements: 28 (FR-001 to FR-021, SC-001 to SC-007)
- Total Tasks: 81 (T001-T081)
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- There are no CRITICAL issues. Resolve the four HIGH findings before `/speckit-implement`:
  - I1: edit T002 and T040 in `tasks.md` to `@moes-media/mission-shell` and `@moes-media/mission-ui`.
  - I2: settle the server crate's direct dependencies (`thiserror`, `http`, `bytes`, `tokio` `test-util`). Either
    edit T002, or record the additions in the plan or research with operator approval, since `thiserror` is a new crate.
  - U1: get the operator or tooling decision on TypeScript red and green evidence before phase 5. Then update T048,
    T055, T057, T065, and the matching phase 7 path (U2).
  - E1: add the `Local answer.status` citation to T027.
- MEDIUM findings: manually edit `tasks.md` to add the `/events` limits-exemption case (C1) and the missing
  request-rule cases (C2), and state phase 7's TDD path (U2).
- LOW findings (C3, F1, F2, F3) are optional wording and test-list improvements.
