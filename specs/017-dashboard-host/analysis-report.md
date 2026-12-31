---
analyzed_at: 2026-12-31T22:38:15Z
input_digest: sha256:60d6efc958648e5788f59aedaa9333b7eed1eaf03bfd582d3572f8bdc07c846d
critical: 0
high: 0
medium: 0
low: 0
coverage: 100
---

## Specification Analysis Report

Feature: `specs/017-dashboard-host` (Studio #21). Artifacts analysed: spec.md, plan.md, tasks.md, data-model.md,
research.md, contracts/{proxy-adapter,status-stream,degraded-copy}.md and quickstart.md, checked against
`.specify/memory/constitution.md`. This run follows 2dc8c79f. That commit applied the two lows of the previous
analysis (a915eaf8) and mission 034's hand-off. Since a915eaf8, only contracts/proxy-adapter.md, plan.md, research.md
and tasks.md changed (and approvals.md, gate drift-fixes). spec.md, data-model.md, quickstart.md and the other two
contracts did not change. No `before_analyze` or `after_analyze` hook is registered in `.specify/extensions.yml`.

These operator decisions stand and are not findings: A1, T1, K1 to K5, L1, F-1, G1 a, G3 a (016 is not a
prerequisite), G4 a and drift-fixes. The rows marked "Deferred (A1)" count as covered by that record. Phase 1 stops in
T001 until op 034 (#225) is on `main` (G1 a). `base.sh 1` is recorded only after T001's merge of `main`, so the phase
base includes 034. Both are handled by ordering and are not findings.

Mission 034's design was read at `origin/claude/034-apps-story-suites` df527f9e (tasks gate approved) with `git show`,
not checked out.

**Prior findings (a915eaf8):**

- U2 (LOW): resolved. The chunk encoding of `sse-frames.json` is now defined once, in contracts/proxy-adapter.md §7
  "Shared fixtures" (L129-L142).
  - A case's `chunks` is a non-empty array. Each chunk is a string, or a non-empty array of parts joined into one
    chunk. A part is a string, `{"repeat","count"}` or `{"hex"}`, each descriptor with exactly those keys, and a lone
    descriptor is written as a one-part array.
  - Every reader cites it. Research D-13 (L375-L378) points to it. T003 (L197-L201) checks the shape and requires each
    same-chunk error case to be one chunk. T004 (L208-L209) makes the same shape check. T005 (L218-L223) encodes the
    data by it. T033 (L476-L477, the relay cases), T035 (L493-L494, `feed_partial`) and T048 (L580-L581) expand the
    chunks by it.
  - Nothing still describes the encoding the old way: no "arrays of strings" or "generator descriptor" wording is
    left in any artifact.
  - The contract's example `["data: 1\n\n", {"repeat": "a", "count": 1048577}]` matches the core. In
    `crates/studio-core/src/sse.rs` (`origin/main` 9013b30), `push` returns `FrameError::TooLarge` once
    `since_boundary > FRAME_CAP` (1 MiB). The core test at L764-L765 feeds `FRAME_CAP + 1` bytes of `a` and expects
    exactly that error. So the frame before it is kept by `feed_partial`, and the case still tests what T035 says.
- I4 (LOW): resolved. T008 (L251-L253) and research D-10 (L266-L268) now both say that only in-process tests opt in
  to `record_query`, by passing `Additions` to `app_with`, and they name T083 and T016. T083 (L281), T016 (L344) and
  plan.md L266/L273 agree. No other passage says the opt-in belongs to T016 alone.

**Mission 034 hand-off (T002's `pnpm-workspace.yaml` entry), checked against 034 at df527f9e:**

- Plan D2 "Workspace membership": a manifest whose directory is not a member of the worktree's `pnpm-workspace.yaml`
  gives exit 2, `could not start: not a pnpm workspace package`. `apps/*` does not match `apps/dashboard/web`.
  - T002 (L150-L154) adds the entry in the scaffold commit, together with the package manifest.
  - T002's Paths (L162) list `pnpm-workspace.yaml`, and so does plan phase 1 (L252-L254).
  - The scaffold, red and HEAD runs therefore find a member. The base run finds no manifest at all (the absent-root 2
    that 034 D10 FR-012 `packageRed` counts when the scaffold's entry is exit 1).
  - The `pnpm-workspace.yaml` on this branch lists `packages/*`, `apps/*` and `vendor/ocelle/*`, which confirms the
    nested package is not a member today.
- Plan D9: `story-setup.sh` installs a package only when the workspace lists it. The entry also makes T002's
  `pnpm install --lockfile-only` write the importer for `apps/dashboard/web`. Before the edit it could not have, because
  a non-member has no importer, so the edit removes a latent contradiction in T002 ("only the new importer entry
  changes").
- T049 lists "for 017 T001, `apps/dashboard/web` added to `pnpm-workspace.yaml` (D2)" as an item the other lane changes
  in its own tasks.md. That item is now done. T001 (L119-L122) says its absence on the phase base is expected and is not
  a stop, so it does not contradict T001's stop rule.
- The typecheck script text matches 034. 034 tasks.md L58-L60 re-pins `dashboard-web`'s expected `typecheck` to
  `svelte-check --tsconfig ./tsconfig.json --fail-on-warnings --output human-verbose`, which is exactly T002's script
  (L136-L137). The runner's argv differs only in `--output machine-verbose`.
- The other parts of 034's `dashboard-web` suite agree with this design:
  - The tsconfig includes `test/**`, which satisfies the coverage check.
  - `vitest.config.ts` collects only `test/unit/**/*.test.ts`, so the dormant e2e spec is not collected (D4).
  - Phase 1 has no `test/integration/**/*.test.ts`, so the integration tool records `skipped` (D4, T001 c2).
- No Legs line. 034 defines legs only for `studio-desktop` and `e2e-faults`. Its contracts/legs-record.md says "no line
  means no legs" (`{"legs": []}`), so 017's tasks.md correctly has no `**Legs**:` line.

**Router, phase 1 paths:** `node tooling/speckit/bin/route-implementer.mjs 1` (no `--record`) exits 0 with these paths:
`apps/dashboard/fixtures/README.md`, `apps/dashboard/server/Cargo.toml`, `apps/dashboard/server/tests/fixtures.rs`,
`apps/dashboard/web/test/unit/fixtures.test.ts`. The rule is `mixed` and the profile is `implementer-ivan`.

- The router reads only the first line of each task. T002's reworded first line adds the token `pnpm-workspace.yaml`.
  That token is not in `governance/root-files.json` and has no `/`, so it is not extracted.
- The paths and the routing are therefore what they were before the edit.
- The scope check's `implement` role allows `*`, so the workspace file is in scope.
- `review-plan.mjs phase 1` adds the changed files of `base..HEAD`. A phase 1 diff touching `pnpm-workspace.yaml`
  therefore brings in the `security` area of `classes.json`. That comes from the tooling and is consistent, not a
  finding.

**Phase 1 order (scaffold, red, green) with the story tooling:**

1. T002 is the scaffold: manifests, workspace entry, lockfile and six empty fixture arrays, recorded with
   `scaffold.sh 1`.
2. T003 and T004 are the red commit (`test_pathspec` only, `red.sh 1 phase`).
3. T005 and T006 are green.
4. T007 is the evidence.

`tdd-check.sh` (header L26-L30) runs the final tests on base and on the scaffold with HEAD's
`pnpm-workspace.yaml`/`pnpm-lock.yaml` overlaid for the install, then restores the run commit's copies. Red commits run
with no overlay. The package and its workspace entry are in the scaffold, before the red commit, as that header and 014
US2-10 require.

On the base run, HEAD's lockfile holds an importer for `apps/dashboard/web`, but the directory has no manifest (only
the overlaid test file). A local experiment reproduced that layout in the scratchpad and ran
`pnpm install --frozen-lockfile --offline --ignore-scripts --ignore-pnpmfile`, which exited 0 ("Lockfile is up to
date").

- That run used pnpm 10.28.0, the version the scratch directory resolved. It rejects `--trust-lockfile`, so that flag
  was left out.
- It is not a run of the main checkout's pnpm 11.18 with `story-setup.sh`'s exact flags. This report records it as
  supporting evidence, not as a pass.
- T001 already stops for the operator if a 034 rule makes a base run unusable.

`pnpm-workspace.yaml` is also a shared input of `story-suites.mjs` (`SHARED_FILES`). That agrees with T007's statement
that every suite is selected in phase 1.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|

No findings.

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 server binary, project root, port in use | Yes | T015, T020, T023, T029, T080 | |
| FR-002 loopback-only bind | Yes | T015, T020, T024 | |
| FR-003 Host allowlist | Yes | T003, T017, T025 | |
| FR-004 Origin and `Sec-Fetch-Site` | Yes | T003, T017, T025 | |
| FR-005 path and method rules | Yes | T017, T025 | |
| FR-006 upstream headers, response allowlist | Yes | T018, T026, T075, T083, T084 | query half through `Additions.record_query` (T083, T016 opt in) |
| FR-007 read limits, `/events` exempt | Yes | T019, T026, T033, T037 | |
| FR-008 unbuffered `/events`, disconnect bound | Yes | T033, T037 | relay cases expanded by contract §7 |
| FR-009 not-ready local answers, degraded table, current endpoint | Yes | T003, T018, T022, T026, T027, T032, T036, T059, T061, T070 | |
| FR-010 await `stop()` on signal | Yes | T034, T038, T071 | |
| FR-011 HTTP adapter reads | Yes | T042, T048, T049, T054 | |
| FR-012 SSE over fetch, framing | Yes | T003, T035, T043, T048, T050 | chunk encoding defined once (contract §7) |
| FR-013 shared streams, resume, join rule | Yes | T044, T048, T052 | |
| FR-014 connection state | Yes | T047, T053 | |
| FR-015 web entry, routing, copy, host members | Yes | T057, T058, T060, T062, T063, T064 | |
| FR-016 shared fixtures, both runtimes | Yes | T002, T003, T004, T005, T006, T022, T035, T048 | |
| FR-017 #21 acceptance against stub | Yes | T009, T010, T083, T017-T020, T066-T072, T082 | browser run Deferred (A1) |
| FR-018 gates | Yes | T073, T074, T079, T080, T082 | as on `main` (G3 a) |
| FR-019 README | Yes | T080 | |
| FR-020 mission-ui/mission-shell unchanged | Yes | Rules, T002, T040, T064 | |
| FR-021 host status stream | Yes | T031, T032, T036, T046, T053 | |
| SC-001 nine reads, five Change kinds in a browser | Yes | T072, T081 | browser run Deferred (A1) |
| SC-002 a test per security rule, zero forwarded | Yes | T017, T018, T020, T075 | |
| SC-003 first-event latency | Yes | T010, T012, T067 | |
| SC-004 K upstream streams for N listeners | Yes | T044, T068 | |
| SC-005 no loss or repeat, one `resync` | Yes | T044, T069 | |
| SC-006 seven degraded rows, transition and recovery | Yes | T032, T059, T069, T070, T072 | rendered banner Deferred (A1) |
| SC-007 no service process after signal | Yes | T071 | |

**Constrained-Field Coverage:**

data-model.md did not change since a915eaf8. The edited tasks changed none of the field citations that the previous
report checked: T003's citations of `Local answer.*`, `StatusMessage.*` and `SharedStream.*` are unchanged, and so are
those of T015, T023, T025-T029, T031, T036, T038 and T052. All 25 constrained fields (`Config.*` 5, `ServerState.*` 5,
`StatusMessage.*` 4, `Local answer.*` 3, `SharedStream.*` 8) still have an explicit implementing-task citation. No
task-stated constraint contradicts data-model.md, and no citation is unresolved.

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Config.project_root`, `.port`, `.web_root`, `.read_limits`, `.header_read_timeout` | data-model.md:L9-L13 | T015, T023 (T026, T028, T037) | consistent |
| `ServerState.bound_port`, `.core`, `.status`, `.platform`, `.shutdown` | data-model.md:L27-L31 | T015, T025, T026, T029, T038 | consistent |
| `StatusMessage.state`, `.cause`, `.macos`, `.generation` | data-model.md:L47-L50 | T031, T036 | consistent |
| `Local answer.status`, `.marker`, `.problem` | data-model.md:L73 | T027 | consistent |
| `SharedStream.key`, `.listeners`, `.startCursor`, `.resumeCursor`, `.delivered`, `.generation`, `.phase`, `.retry` | data-model.md:L83-L90 | T052 | consistent |

**Constitution Alignment Issues:** none.

- VIII:
  - Phase 1 keeps scaffold, then red alone, then green.
  - The new workspace entry and lockfile change sit in the scaffold, so no manifest is in the red commit.
  - No existing test is edited by the new text.
- VII: the edits add no absolute or sandbox path.
- IX: the drift-fixes gate carries the operator id. 2dc8c79f applies its "lows fixed before phase 1" condition.
- VI: the entry names `apps/dashboard/web` and the package keeps `@ocelle/studio-dashboard-web`.

**Unmapped Tasks:** none.

**Checks not run:**

- No cargo build or test was run.
- No `pnpm run hygiene` or package script was run.
- Op 034's runner is not on `main`, so its `dashboard-web` suite could not be exercised.
- The pnpm experiment above used pnpm 10.28.0, not 11.18.
- The code reads are of `origin/main` 9013b30 (`crates/studio-core/src/sse.rs`) and of this branch's tooling
  (`route-implementer.mjs`, `lib/phase-paths.mjs`, `review-plan.mjs`, `scope-check.sh`, `story-suites.mjs`,
  `tdd-check.sh`, `story-setup.sh`).

**Metrics:**

- Total Requirements: 28 (FR-001 to FR-021, SC-001 to SC-007)
- Total Tasks: 84 (T001-T084)
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- There are no findings. U2 and I4 are resolved, and the edits in 2dc8c79f introduced no inconsistency with the
  contract, the readers (T003, T004, T005, T033, T035, T048), mission 034's `dashboard-web` suite (D2, D9, T049), the
  router's phase 1 paths, or the story tooling's phase 1 order.
- `/speckit-implement` phase 1 may start once T001's preconditions hold: op 034 (#225) on `main` (G1 a), `main` merged
  in, then `base.sh 1`. Nothing else blocks phase 1.
