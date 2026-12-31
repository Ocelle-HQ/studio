---
analyzed_at: 2026-12-31T22:18:04Z
input_digest: sha256:1e35fbea5c109983bc31aa5967ff6a67016abd4619bbe6c81a604d1fac439e6b
critical: 0
high: 3
medium: 2
low: 2
coverage: 100
---

## Specification Analysis Report

Feature `specs/016-desktop-host`, analysed at 6d6d58db (branch `claude/w2-design-hosts-016`; `.specify/feature.json`
names `specs/016-desktop-host`). Inputs: spec.md, plan.md, research.md (R1 to R22), data-model.md, contracts/ipc.md,
contracts/rust-api.md, contracts/ci.md, quickstart.md, tasks.md (T001 to T115), approvals.md, the phase-1 and phase-2
records under `reviews/`, and `.specify/memory/constitution.md`. `.specify/extensions.yml` registers no
`before_analyze` or `after_analyze` hook.

This is the eighth analysis. Since the seventh (422f5149), phases 1 and 2 were implemented and accepted (phase 1 at the
operator gate with I16's refusal accepted, `reviews/phase-1/operator-accepted.md`; phase 2 `tdd-check` `pass`). Then
the pre-phase-3 pass changed the design: 8aa13f88 (I14, U13, I15, I16, I17, phase-1 and phase-2 review notes, T114,
T115, op 034's scope rule, the **Legs** lines, typecheck script names), 4e6d1e0e (spec Assumption on the landing
order, G3) and 6d6d58db (operator decision OQ-1 = a: the typecheck wrapper lands in T036's scaffold; T044 keeps only
the probe). This analysis checks phases 3 to 7 against the code and tooling at HEAD and against op 034 as recorded.
Operator decisions (A1, T1, I3 a, D1 to D6, F1, F2, O1, G1 to G4, drift-fixes, phase-1-scope a, OQ-1 a) are not
re-opened.

**Op 034 as recorded.** Op 034 (#225) is not on `origin/main` (9013b30b). Its design branch
`origin/claude/034-apps-story-suites` is at df527f9e ("tasks approve by the operator"; fetched read-only for this
analysis, which updated only that remote-tracking ref). Its tasks re-pinned 016 at 46a422ba. The rules used here are
from `specs/034-apps-story-suites/` on that ref: contracts/legs-record.md, contracts/exit-mapping.md, plan D3, D5, D7,
D8 and D10, and the tasks "Re-pin record". They agree with the caller's summary. The `e2e-faults` leg runs `xvfb-run -a
cargo test -p studio-desktop --features e2e-faults` (D7). A cargo run with zero tests is 0 (014 mapping, unchanged).
A changed `.rs`, `Cargo.toml` or `build.rs` under `apps/desktop/src-tauri/` that mentions `e2e-faults` is an
`e2e-faults` input. Without that leg the cargo suite is 2, so the rule fails closed (D7, D8). Both legs need
`pkg-config --exists webkit2gtk-4.1` and `xvfb-run` wherever the full prerequisites apply (D7).

What holds at HEAD:

- **Resolved: I14, U13, I15, I16, I17.**
  - I14: T036 (tasks.md:395-405) drops `deps` from phase 3's `build_app` and keeps the contract parameter names. It
    uses them before `unimplemented!` with no `allow`. T034 (432-447) fixes a repository lint in its own commit and
    does not report it as D4. T052 adds `deps` in phase 4.
  - U13: T034 records the resource compiler. T046 (488-497) and contracts/ci.md:54 add `llvm`, and T046 checks
    `llvm-rc --version`. `llvm-rc` is present here (`/usr/bin/llvm-rc`, Ubuntu 24.04).
  - I15: T013's text now matches the README.
  - I16: T113 step 2 (145-156), research R15 (459-462) and Notes (1107-1116) describe the evidence as `red-t113.log`
    plus the scaffold run, and cite the operator's acceptance.
  - I17: quickstart §1 names `cross_target.rs` and the targets it needs.
- **Router.** `route-implementer.mjs N` without `--record` (nothing written) reads phase 3 as 17 paths, among them
  `apps/desktop/scripts/typecheck.mjs` from T036's new first line, and gives `mixed`, i.e. `implementer-ivan`.
  `routing.json` has one specialist (`rust-randy`), and phase 3 mixes Rust, TypeScript and CI paths, so that is the
  expected profile. Phases 4 to 7 route to `implementer-ivan` too (4 `mixed` because T074 names
  `gates/plants/desktop/plant.json`; 5 to 7 `unmatched`). The router reads only each task's first line, as designed.
- **Scaffold, red and green order against the story tooling.**
  - `scaffold.sh` checks only the scaffold commit itself (`sha^..sha`) for test files and allows one scaffold before
    the first red. T032's fixtures commit before the scaffold is fine: `apps/desktop/ipc-fixtures/**` matches no
    `test_pathspec` entry, now or under 034. T036's new `apps/desktop/scripts/typecheck.mjs` matches no entry either
    (`**/*.test.mjs` does not match it, and 034 adds only `apps/desktop/test/**`), so OQ-1 a can be carried out.
  - T034's lint-fix commit between the scaffold and the red commit is allowed: `red.sh` judges only the red commit's
    own diff, and `tdd-check`'s scaffold run uses `scaffold.sha`.
  - The red commit's files (T037 to T040) all match `test_pathspec` (`apps/*/src-tauri/tests/**`, `**/*.test.ts`).
  - `red.sh` (red.sh:46-47) keeps one `phase` line, and phases 3 to 7 each have one red commit.
  - In `tdd-check`'s final-tests-on-base run, phase 3's desktop suite (package absent on base) relies on 034's
    `packageRed`. Its `studio-desktop` leg (overlaid Tauri tests against the placeholder crate) relies on FR-016 per
    leg: E0432 or E0433 in overlaid files. Phase 2's base run shows how the existing rule counts (`tdd-check.json`
    `pass`, "rust compile-red").
  - The `gates/plants/**` changes of T048 and T114 are `test_pathspec` paths that the `node` suite runs
    (story-suites.mjs:103). They make that suite 1 on base, which counts as red.
  - See I19 for the `e2e-faults` leg on base.
- **T114.** The release-outputs assertion prints a `BTreeSet<(String, String)>` with `{:?}`
  (`crates/studio-workspace-check/tests/release_outputs.rs`, `default_members_build_only_the_dashboard_server_binary`),
  so `("studio-core", "plant_release_bin_rust")` appears in the planted failure. Gate-proof matches by substring
  (`scripts/gate-proof/lib.mjs:595`), so the parentheses are literal. The current pattern is still the bare name
  (`gates/plants/rust/plant.json:72`), as T114 expects.
- **Typecheck pairs.** T035's script texts (`node scripts/typecheck.mjs`, `node scripts/typecheck.mjs --full`) and
  T036's tsconfig names and suppression match 034's re-pin record exactly. 034 decides `typecheck:full` from
  `src/main.ts` at the phase HEAD, so phase 5's base run uses `tsconfig.full.json` without `src/main.ts`. T036 already
  requires that config not to fail in that case.
- **Phase 4's base** (phase 3's end) has the `e2e-faults` feature, and phases 4 to 6 opt in to the legs their changes
  need. Phase 6's opt-in follows 034's SPEC-3-01. Phase 5 changes nothing under `src-tauri/`, so it needs no
  `e2e-faults` opt-in. Phase 7 changes no crate file.
- **Spec change 4e6d1e0e** matches plan.md G3 (138) and research.md:15.

No finding conflicts with a constitution MUST.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I18 | Inconsistency | HIGH | tasks.md:328-332 (phase 3 **Legs**), 585-587 (phase 4), 799-802 (phase 5), 911-913 (phase 6), 988-991 (phase 7 "**Legs**: none."), 918 (T092 has "**Legs**:" mid-line), 1102-1103 (Notes); 034 at df527f9e: contracts/legs-record.md:13-19, plan D6, tasks T032 and T049 | Op 034's `legs.sh N` reads the phase's line `**Legs**: studio-desktop[, e2e-faults]`. "A second line, an unknown leg or any other text after `**Legs**:` is malformed" (exit 2), and "no line means no legs". Every 016 Legs line has prose after the leg names: backticks, "and", a parenthesis and sentences, for example `**Legs**: \`studio-desktop\` and \`e2e-faults\` (op 034 story-suite legs, …)`. Phase 7's `none.` is an unknown leg. So `legs.sh 3` (and 4 to 7) exits 2 before the red commit, which stops phase 3. T092's mid-line "(phase 6 **Legs**: …)" is a second line if `legs.sh` does not anchor its match at line start. 034 T049 lists the Legs line as an item that "fails closed with exit 2 until done". | Make each phase's line exactly the grammar (`**Legs**: studio-desktop, e2e-faults` for phases 3, 4 and 6; `**Legs**: studio-desktop` for phase 5). Move the explanations into a separate paragraph that does not start with `**Legs**:`. Remove phase 7's line, so that no line means no legs, and keep the explanation as prose. Rephrase T092's parenthesis without `**Legs**:`. This is a tasks.md edit that the operator approves at a tasks gate; it is not a decision. |
| I19 | Inconsistency | HIGH | tasks.md:328-332 (phase 3 opts in to `e2e-faults`), 366-373 (T033 adds `[features] e2e-faults = []`), 336-351 (T031), 565-569 (T050); `apps/desktop/src-tauri/Cargo.toml` at HEAD (no `[features]`; phase 3's base); 034 at df527f9e: plan D7 (284-285), D10 (355-358), contracts/exit-mapping.md `e2e-faults` row | Phase 3 must opt in to `e2e-faults`, because T033's `Cargo.toml` mentions the feature (D8 rule 1), and without the leg every run of the phase, `red.sh` included, is 2. `tdd-check` applies HEAD's legs to every run, including the final tests on base. Base is phase 2's end, whose placeholder crate declares no `e2e-faults` feature. So the `e2e-faults` leg's `--features e2e-faults` is refused there. 034 D10 says such a refusal "stays 2" and is never counted as red. 034 D10 assumes "016's design (feature from phase 3, phase 4 base already has it) avoids them, which T031's record confirms per phase". That holds for phase 4 but not phase 3. Result: `tdd-check.sh 3` reports `fail` ("final tests on base: unusable red evidence"), the same kind of predictable refusal as phase 1's I16. No task anticipates it. | Take an operator decision before T036 (not re-opening any earlier one). (a) Accept now that phase 3's base run is refused for this cause alone, have T050 record the `tdd-check.json` reason, and keep the red evidence to `red.sh` at the red commit plus the scaffold run. (b) Add `[features] e2e-faults = []` to the placeholder crate in a commit before `base.sh 3`, so base already has the feature. That is a change outside any phase. (c) Change 034 (014 lane) to count a `--features` refusal on base as red when the feature is absent at base and present at the scaffold, like `packageRed`. Have T031 record which option applies. |
| U14 | Underspecification | HIGH | tasks.md:336-351 (T031), 464-469 (T041), 488-497 (T046, CI only); quickstart.md:3-5; 034 at df527f9e: plan D7 (272), plan Technical Context (38) | Under 034, both legs need `pkg-config --exists webkit2gtk-4.1` and `xvfb-run` in every worktree where the crate is leg-only. That covers phase 3's scaffold, red commit and HEAD, and every run of phases 4 to 6. A missing prerequisite is exit 2 ("could not start: webkit2gtk-4.1 not found"). In this environment, `pkg-config --exists webkit2gtk-4.1` fails (`xvfb-run` and `llvm-rc` are present), so `red.sh 3 phase` would report 2, not red, at T041. T046 installs the packages for CI only. T031 checks that 034 offers the legs, not that the machine running `red.sh` and `tdd-check` has what they need. Quickstart assumes the `desktop-env` packages but no task checks them. | In T031, check the run environment: `pkg-config --exists webkit2gtk-4.1`, `xvfb-run`, and the other `desktop-env` apt packages Tauri needs to build on Linux. Stop and report if any is missing. Installing them is an environment change for the operator, outside this branch. Record what was found in `reviews/phase-3/story-runner.md`. |
| U15 | Underspecification | MEDIUM | tasks.md:399-400 (T036 `src/wire.rs`: "every wire type … fields and `serde` derives"), 451-455 (T037 asserts "the resulting `ReadRequest`, `StreamScope` or argument struct"), 473-476 (T042 adds "the mappings to `ReadRequest` and `StreamScope`"), 49-53 (scaffold rule); contracts/ipc.md:64, 192 | T037's request half needs public functions that map a deserialized `ReadParams` or `ScopeWire` to `studio_core::ReadRequest` and `StreamScope` (crates/studio-core/src/routes.rs:135, sse.rs:235). T036 lists only the wire types for the scaffold, and T042 adds the mappings in green. If the red test calls a mapping that does not exist yet, the red commit fails to compile and `red.sh 3 phase` reports 2, not red. The general rule (49-53) lets the scaffold add such signatures, but T036's explicit list does not name them, and nothing says `wire` is a `pub mod` of the library the integration test imports. | In T036, name the public mapping signatures that T037 calls (one for `op` plus `params` to the read request pairs, one for `ScopeWire` to `StreamScope` or its open error), with neutral bodies (for example an `Err` or `StreamScope::All`), and say that `src/lib.rs` exposes `pub mod wire`. |
| I20 | Inconsistency | MEDIUM | tasks.md:338-339 (T031: 034 "runs … the package's `typecheck` script"), 348-351 (T031 stops if 034 offers "the script names … differently"), 411-418 (T036), 467-469 (T041 "runs the package's `typecheck` script here, through the wrapper"), 1140-1145 (Notes, Decision OQ-1); contracts/ci.md:118-127; plan.md:294-296; 034 at df527f9e: plan D3 "Fixed command" (157-170), tasks "Re-pin record" (38-57) | 034's runner "never runs or parses the package's typecheck script". It requires the script text to equal `node scripts/typecheck.mjs` (or `--full`). It then runs `tsc --noEmit -p tsconfig.json --pretty false` (or `tsconfig.full.json`) itself, applies the `@spec-kitty/*` suppression itself, and checks with `tsc --showConfig` that the tsconfig covers every test file. 016's tasks, plan and contracts/ci.md say instead that the desktop suite runs the wrapper on the scaffold and at the red commit. The outcome is the same, because T035's texts and T036's wrapper match the re-pin pairs, so OQ-1 a stays valid and harmless. But T031's own stop rule compares 034 against this list, so a literal T031 would stop. T031 also does not list 034's precondition (the two pairs and the tsconfig names) as an item to confirm, which 034 T049 asks it to check. | Reword T031's suite item: 034 checks the `typecheck` script text against its fixed pairs (`node scripts/typecheck.mjs` ↔ `tsc --noEmit -p tsconfig.json --pretty false`, and the `--full` pair), runs that argv with the suppression, and checks coverage with `tsc --showConfig`. Add the pairs and tsconfig names as an item T031 confirms. Correct the wording in T041, T036, the OQ-1 note, contracts/ci.md and plan.md the same way, without changing the decision (the wrapper still lands in the scaffold). |
| I21 | Inconsistency | LOW | plan.md:298-299 (phase 3 delivers "… empty `e2e-faults` feature, release guard, …"); tasks.md:756-761 (T072, phase 4: the release guard in `src/lib.rs`), 320-321 (plan phase 4 plants "the release guard") | Plan phase 3 lists the release guard among its deliverables, but tasks place it in phase 4 (T072), together with its plant (T074). Tasks govern execution. Under 034 a guard in phase 3 would not change its legs (phase 3 already opts in to `e2e-faults`). | Drop "release guard" from plan phase 3's list, or say "release guard (phase 4)". |
| U16 | Underspecification | LOW | tasks.md:799-802 (phase 5: "If a change of this phase touches such a file, opt in to `e2e-faults` too before the red commit"), 988-991 (phase 7, likewise); 034 at df527f9e: contracts/legs-record.md (record from HEAD's `tasks.md`, written once by `legs.sh` before the red commit; `tdd-check` uses HEAD's record) | The conditional opt-ins in phases 5 and 7 do not say how to opt in. Under 034 the only source is the phase's `**Legs**:` line in `tasks.md`, which the operator approves at the tasks gate, recorded by `legs.sh` before the red commit. A later change needs a `tasks.md` edit and a new record, and the implementer may not write `legs.json` (scope-check). | Say that such a case stops the phase for a `tasks.md` Legs edit, which the operator approves, and a `legs.sh` re-run before the red commit. Or say it is not expected and the phase stops if it occurs. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 tauri-app-registers-elements-mounts-desktop | Yes | T033, T036, T064, T081, T089, T090 | running observation Deferred (F1) |
| FR-002 full-port-over-commands-and-channels | Yes | T042, T043, T062, T066, T079, T085, T090 | scaffold mapping signatures (U15) |
| FR-003 read-result-shapes | Yes | T055, T066, T079, T085 | |
| FR-004 channel-carries-raw-changes | Yes | T054, T065, T079 | |
| FR-005 connection-state-follows-hint | Yes | T055, T079, T085 | |
| FR-006 ipc-payloads-pinned-both-sides | Yes | T032, T037, T038, T039, T042, T043, T048 | red evidence through 034 legs (I18, I19, U14) |
| FR-007 csp-and-exact-capabilities | Yes | T061, T062, T071, T074 | |
| FR-008 real-webview-e2e-on-linux-ci | Yes | T093 to T100, T111 | Deferred (F1); launcher test active (T111) |
| FR-009 one-client-and-core-per-project | Yes | T055, T064, T081, T087 | |
| FR-010 history-push-replace | Yes | T082, T087 | |
| FR-011 reason-specific-degraded-copy | Yes | T080, T081, T086 | |
| FR-012 retry-native-menu-only | Yes | T055, T058, T069 | |
| FR-013 desktop-shellhost-members | Yes | T055 to T058, T066 to T068, T082, T083, T088 | |
| FR-014 about-licence-zoom-menu | Yes | T056, T058, T068, T069, T073 | built-bundle part Deferred (F1) |
| FR-015 exit-paths-await-stop | Yes | T059, T060, T064, T070, T072, T074 | |
| FR-016 job-object-pathext-exit-hook-proof | Yes | T017 to T019, T023 to T026, T029, T030, T034, T047, T059 | phase 2 done; runtime on macOS/Windows recorded not run |
| FR-017 studio-core-cross-target-warning-free | Yes | T002, T008, T113, T009, T010, T028, T030 | phases 1-2 done |
| FR-018 workspace-check-out-of-studio-core | Yes | T003, T004, T011, T012, T114 | phase 1 done; T114 tightens a plant pattern |
| FR-019 default-members-no-test-binaries | Yes | T005, T007, T015, T028 | phase 1 done |
| FR-020 tauri-gate-decision | Yes | T010, T011, T014, T034, T046, T047, T048, T049, T074, T109, T114, T115 | |
| FR-021 unsigned-installers-workflow | Yes | T036, T073, T103, T104, T106, T112 | Deferred (O1); release-binary test active (T112) |
| FR-022 readme-gates-and-limits | Yes | T013, T105 | |
| FR-023 shell-packages-unchanged | Yes | T107 | |
| FR-024 subscription-lifecycle | Yes | T020, T027, T054, T065, T079, T085 | |
| SC-001 nine-reads-five-changes-e2e | Yes | T096 | Deferred (F1) |
| SC-002 zero-outside-requests-and-csp | Yes | T061, T096 | CSP half active; webview half Deferred (F1) |
| SC-003 six-degraded-texts | Yes | T080, T097 | running-app part Deferred (F1) |
| SC-004 no-process-after-each-exit-path | Yes | T060, T074 | |
| SC-005 three-unsigned-installers | Yes | T104, T106 | Deferred (O1) |
| SC-006 rust-gate-budget-and-cross-target | Yes | T010, T012, T014, T109, T113, T115 | T115 CI numbers or not-run record |
| SC-007 workspace-member-change-no-core-edit | Yes | T004, T005, T015 | |
| SC-008 ten-switches-one-process | Yes | T055, T098 | data part Deferred (F1) |
| SC-009 about-text-and-menu-tests | Yes | T056, T058 | |
| SC-010 stream-outcome-tests | Yes | T054, T055 | |
| SC-011 link-confirmation-seam | Yes | T056 | |

**Constrained-Field Coverage:**

data-model.md is unchanged since the seventh analysis (`git diff 422f5149 HEAD` does not list it), and so are the task
citations below; T114 and T115 cite no data-model field.

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `SessionManager.id`, `.root`, `.core`, `.seq`, `.current_state` | data-model.md:13-17 | T064 (test T055) | covered; consistent |
| `SessionManager.subscriptions`, `.connections` | data-model.md:18-19 | T064 | covered |
| `SubscriptionTask.epoch`, `.last_cursor`, `.backoff_step` | data-model.md "SubscriptionTask" | T065 (test T054) | covered; 250 ms to 5 s and the 30 s reset match |
| `SubscriptionTask.outage` | data-model.md "SubscriptionTask" | T065 | covered |
| `DesktopClient.replaced`, `.lastSeq`, `.pendingUnsubscribe`, `.expectedEpoch`, `.lastDeliveredCursor` | data-model.md "DesktopClient" | T085 (test T079) | covered; consistent |
| `RecentProjects.version`, `.entries` | data-model.md "RecentProjects" | T067 (tests T055, T057) | covered; "version 1", "at most 10, newest first" match |
| `LinkPrompt.host_ascii`, `LinkPrompt.url` | data-model.md "NativeUi seam" | T068 (test T056) | covered; consistent |
| `AboutText.name`, `.version`, `.licence`, `.notices_pointer`, `.third_party_fallback` | data-model.md "NativeUi seam" | T068 (test T056) | covered; `Apache-2.0` matches |
| `ExitCoordinator.exiting`, `.stopped` | data-model.md "ExitCoordinator" | T070 (test T059) | covered; consistent |
| `NativeMenu` (zoom 0.5 to 3.0, Retry enabled rule) | data-model.md "NativeMenu" | T069 (test T058) | section citation; no named fields; values match R18 |

**Constitution Alignment Issues:** none. Notes for the operator:

- Principle VIII (a check that did not run is never a pass): I19 and U14 are cases where 034 correctly refuses to
  count, as 2, a leg that could not run. They need a decision or a provisioned environment. Neither weakens the
  principle.
- Principle IX (the operator decides): I19 needs an operator choice before phase 3's scaffold. I18, U14, U15, I20,
  I21 and U16 are edits to tasks.md, plan.md and contracts/ci.md (approved at the tasks gate) or environment
  provisioning.

**Unmapped Tasks:** none. T114 serves FR-018 and FR-020 (the rust gate's proof). T115 serves SC-006. Preconditions
and evidence tasks serve the stories of their phases.

**Metrics:**

- Total requirements: 35 (24 FR, 11 SC; every SC needs buildable work)
- Total tasks: 115 (T001 to T115)
- Coverage: 100% (35 of 35 requirements with at least one task; the deferred criteria are covered through the
  operator-approved F1/O1 record, A1 a)
- Ambiguity count: 0
- Duplication count: 0
- Critical issues count: 0

**Checks run and not run:**

- Run: `evidence.mjs digest tasks`; `check-prerequisites.sh`; `route-implementer.mjs 3` to `7` without `--record`
  (nothing written); `git fetch origin claude/034-apps-story-suites` (read-only; it moved the remote-tracking ref from
  041daffe to df527f9e); `git show` of 034's design files at that ref; `pkg-config --exists webkit2gtk-4.1` (false),
  `command -v xvfb-run` and `command -v llvm-rc` (present).
- Read: `scaffold.sh`, `red.sh`, `tdd-check.sh` (header), `story-config.yml`, `story-suites.mjs` (ownership of
  `gates/plants/**`), `scripts/gate-proof/lib.mjs` (substring match), the release-outputs test, `routing.json`,
  `phase-paths.mjs`, and the placeholder `apps/desktop/src-tauri/Cargo.toml`.
- Not run: `red.sh`, `scaffold.sh`, `tdd-check.sh`, `legs.sh` (not on this branch) and any cargo or pnpm build. They
  write phase records outside this step's scope or need op 034 and webkit2gtk. I18 and I19 are inferred from 034's
  recorded contracts and the HEAD tree, not from a run.

### Next Actions

- Phase 3 is held by T031 until op 034 (#225) is on `origin/main` and in this branch. Apart from op 034, three things
  block phase 3 as written:
  - I18: every Legs line is malformed for `legs.sh`. Fix this in tasks.md before the phase-3 legs step.
  - U14: webkit2gtk-4.1 is missing in this environment, so `red.sh 3` would give 2. Provision it, and add the
    environment check to T031.
  - I19: `tdd-check.sh 3`'s base run is predictably 2. This needs an operator decision (a, b or c above) before T036.
    It does not stop the phase from starting, but without a decision the phase-3 review starts from a `fail`.
- Before T036 (MEDIUM): name the wire mapping signatures in T036 (U15). Reword T031's typecheck item and the OQ-1
  rationale to 034's fixed-pair model, and add the pairs as a T031 check item (I20).
- LOW: plan phase 3 "release guard" (I21); how a mid-phase opt-in works (U16).
- Suggested commands: edit tasks.md (Legs lines, T092, T031, T036, T041, the OQ-1 note, phases 5 and 7 opt-in
  wording), plan.md (phase 3 list, OQ-1 wording) and contracts/ci.md (OQ-1 wording). Put I19 to the operator. Then
  re-run `/speckit-squad-analyze`. I19 needs an operator decision; the others do not.
