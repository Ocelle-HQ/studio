---
analyzed_at: 2026-12-31T22:29:01Z
input_digest: sha256:1fb74488cb45f837e045d04b948a8f6c84831d96bd13217ad18549eacaa021ed
critical: 0
high: 0
medium: 1
low: 2
coverage: 100
---

## Specification Analysis Report

Feature `specs/016-desktop-host`, analysed at f62e21c3 (branch `claude/w2-design-hosts-016`; `.specify/feature.json`
names `specs/016-desktop-host`). Inputs: spec.md, plan.md, research.md, data-model.md, contracts/ipc.md,
contracts/rust-api.md, contracts/ci.md, quickstart.md, tasks.md (T001 to T116), approvals.md and
`.specify/memory/constitution.md`. `.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hook.

This is the ninth analysis. Since the eighth (33043a02), 42eafa45 recorded the spec re-approval and f62e21c3 applied
I18, I20, I21, U15 and U16, the operator's I19 = (b) (a pre-base `chore(016)` commit that declares
`[features] e2e-faults = []` on the placeholder crate before `base.sh 3`) and Sonar = (a) (T116 in phase 3). U14 is
resolved by provisioning this session. Op 034 is checked as recorded at `origin/claude/034-apps-story-suites`
(df527f9e): contracts/legs-record.md and plan D6, D10. `legs.sh` does not exist there yet, so the Legs lines are
checked against that contract, not by a run. Operator decisions (A1, T1, I3 a, D1 to D6, F1, F2, O1, G1 to G4,
drift-fixes, phase-1-scope a, OQ-1 a, I19 b, Sonar a) are not re-opened.

**Carried note, not a finding.** `units.sh --require-phase 2` now reports phase 2 stale: design-file edits after
phase 2's review count as code under `story_same_code`. tasks.md:1244-1256 states this and leaves it to the operator
to choose how to refresh it before `base.sh 3`. That is being handled outside the design and is not counted here.

What holds at HEAD:

- **Resolved: I18.** Phases 3, 4 and 6 have exactly `**Legs**: studio-desktop, e2e-faults` (tasks.md:328, 659, 992).
  Phase 5 has `**Legs**: studio-desktop` (875). Each is alone on its line and uses the contract's grammar ("in any
  order"). The explanations are in separate paragraphs that do not contain `**Legs**:`. Phase 7 has no line
  (1072-1078), so it records `{"legs": []}`. T092 no longer has `**Legs**:` mid-line. `grep 'Legs\*\*'` finds exactly
  the four lines. T031's expected record `{"legs": ["e2e-faults", "studio-desktop"]}` is the sorted form
  legs-record.md prescribes.
- **Resolved: I19 (b).** The pre-base paragraph (336-345), T031's first check (348-350), T033 ("keeps … does not add it
  again", 404-405), the dependency notes (1135-1136, 1155-1156), Notes "Decision I19 = (b)" (1244-1256) and
  plan.md:157-159 and 314 agree. The placeholder `apps/desktop/src-tauri/Cargo.toml` at HEAD is bin-only with an empty
  `[dependencies]`. With the feature declared there, `tdd-check.sh 3`'s base run with `--features e2e-faults` reaches
  rustc. The overlaid `tests/ipc_fixtures.rs` then fails to resolve `studio_desktop::wire` in the test file. That is
  the E0432/E0433 case that 034 D10 counts per leg ("FR-016 for the legs"). The refusal D10 keeps at 2 no longer
  applies. Adding a feature changes no `Cargo.lock` entry, as the paragraph says.
- **Resolved: U14.** `pkg-config --exists webkit2gtk-4.1` exits 0 (modversion 2.52.6). `xvfb-run` and `llvm-rc` are
  on `PATH`. `dpkg-query -W` gives exactly T031's expected versions: `libwebkit2gtk-4.1-dev 2.52.6-0ubuntu0.24.04.2`,
  `libayatana-appindicator3-dev 0.5.93-1build3`, `librsvg2-dev 2.58.0+dfsg-1ubuntu0.1`,
  `xvfb 2:21.1.12-1ubuntu1.9` and `llvm 1:18.0-59~exp2`. T031 (368-376), T041 (513-517), T050 and quickstart.md:5-6
  now check the environment.
- **Resolved: U15.** T036 (432-442) declares `pub mod wire;`, `read_pairs` and `stream_scope` with neutral bodies.
  T037 (498-504) calls only those. T042 (527-531) fills their bodies "per contracts/ipc.md 'Scope mapping'" (that
  section exists, contracts/ipc.md:71). `studio_core::StreamScope::All` and `StreamOpenError` exist and are
  re-exported (crates/studio-core/src/lib.rs:39). See U17 and U18 for two small gaps in the new signatures.
- **Resolved: I20.** T031 (353-357, 362-368), T035, T036 (452-459), T041 (521-524), Notes OQ-1 (1231-1243),
  contracts/ci.md:119-130 and plan.md:61-63, 153-156 and 309-312 now use 034's fixed-pair model. No text left says
  034 runs the package script.
- **Resolved: I21.** Plan phase 3 now says "the release guard is phase 4's, T072" (plan.md:314).
- **Resolved: U16 for phases 5 and 7.** 879-884 and 1074-1078 say the phase stops for a `tasks.md` Legs edit, the
  operator's approval and a `legs.sh` re-run before the red commit. See I22 for leftover wording in phases 4 and 6.
- **Router for phase 3.** `route-implementer.mjs 3` without `--record` (nothing written) now lists 18 paths: the 17
  from before plus `crates/studio-stub/src/lib.rs` from T116's first line. It still gives `mixed` →
  `implementer-ivan`. Phases 4 to 7 are unchanged (4 `mixed`, 5 to 7 `unmatched`, all `implementer-ivan`). The router
  reads only first lines, so `crates/studio-stub/Cargo.toml` (T116) and the pre-base `Cargo.toml` edit are not in the
  list. `scope-check.sh` judges `base..HEAD` against role patterns, not against router paths
  (scope-check.sh:73-90), so this is harmless.
- **Scaffold, red and green order with T036, T037 and T042.** The pre-base commit comes before T031, and T031 ends
  with `base.sh 3`. Then come T032 (fixtures), T033, T035, T036 (scaffold, which now includes `pub mod wire` and the
  mapping stubs; no `test_pathspec` path), T034 (probe after the scaffold), T037 to T041 (red; every file matches
  `test_pathspec`) and the green stage. At the red commit, `read_pairs` returns `Err` and `stream_scope` returns
  `Ok(All)`, so T037's request cases fail on assertions or panics, not at compile time. T036's rule "a signature T042
  needs to change is changed in the scaffold … never in the red commit" (443-444) keeps the red commit test-only.
- **T116's place.** It sits under phase 3's "### Green" (620-635) with "Prerequisites: T041", committed after the red
  commit, and runs in parallel with T042 to T044 (1155-1156). Its evidence is in T050 (640). The checks behind it:
  - `start_pid_and_child` is already `async fn` (crates/studio-stub/src/lib.rs:959), and its only caller awaits it
    (main.rs:261). The returned type changing to `tokio::process::Child` needs no caller edit, because main.rs keeps
    it as an inferred `_pid_child`.
  - `tokio` already resolves with `signal-hook-registry`, `libc`, `mio` and `windows-sys` in `Cargo.lock`, so the
    stub-local `fs` and `process` features add no lock entry, and `--frozen` holds.
  - `studio-core` has `studio-stub` as a dev-dependency (crates/studio-core/Cargo.toml:35), so `cargo check -p
    studio-core --all-targets` builds the stub library for both cross targets. That makes T116's "warning-free for
    both cross-target checks" meaningful.
  - The task changes no behaviour and adds no test. Phase 3 has red commits, so `tdd-check` needs no exemption
    (constitution VIII applies to behaviour changes).
- **Pre-base step against the tooling.** The commit lies in phase 2's range, as the Notes state. Its follow-on (phase
  2 freshness, and a re-run of `tdd-check.sh 2` seeing an `e2e-faults` input with no phase-2 legs line) is the
  carried note above. It is recorded as an open operator question, not decided in the design.

No finding conflicts with a constitution MUST.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I22 | Inconsistency | MEDIUM | tasks.md:783-786 (T063: "With the `studio-desktop` and `e2e-faults` legs opted in as T031 recorded"), 1000-1002 (T092: "and opt the phase in to the `studio-desktop` and `e2e-faults` legs as T031 recorded"), 1009 (T097 red: "with both legs opted in (T092)"); compare 517-519 (T041, reworded) and 879-884, 1074-1078; 034 at df527f9e: contracts/legs-record.md "Writer" and "Scope" | Phase 3's T041 now says the legs are the phase's legs line, which the orchestrator's `legs.sh 3` records before the red commit. Phases 4 and 6 still use the older wording. T092 gives the implementer an action, "opt the phase in … as T031 recorded". Under 034 the implementer has nothing to do there: the opt-in is the `**Legs**:` line (already present) plus the orchestrator's `legs.sh N`, and scope-check denies `legs.json` to the implement role (`legs_record`). An implementer who takes T092 literally may write `legs.json` or set `STORY_TEST_LEGS` by hand. Either would make scope-check redo the step, or leave legs in force that no record carries. | Reword T092 so it does not ask the implementer to opt in. For example: "the phase's legs line names both (T095 changes `faults.rs`); the orchestrator's `legs.sh 6` records them before the red commit". Reword T063 and T097 to "with the legs recorded by `legs.sh N`", as in T041. |
| U17 | Underspecification | LOW | tasks.md:437-441 (T036: `ReadPairs` "with `pub fn as_request(&self) -> studio_core::ReadRequest<'_>` or an equivalent borrow the test can assert on"); crates/studio-core/src/routes.rs:134-139 (`ReadRequest<'a> { operation_id: &'a str, path: &'a [(&'a str, &'a str)], query: &'a [(&'a str, &'a str)] }`); contracts/ipc.md, contracts/rust-api.md (no `ReadPairs` or `WireError`) | `ReadRequest` borrows slices of `(&str, &str)` tuples. A `&self` method on a struct that owns `String` pairs cannot return them without a second, borrowed `Vec` stored elsewhere, so the named `as_request` signature cannot be implemented as written. The fallback "or an equivalent borrow" keeps the task workable, and the scaffold rule (443-444) makes the implementer settle the shape before the red commit. Still, the name T037 calls is open, and `ReadPairs` and `WireError` appear in no contract. | Name one feasible shape in T036, for example a closure form `pub fn with_request<T>(&self, f: impl FnOnce(studio_core::ReadRequest<'_>) -> T) -> T`. Or have T037 assert on `ReadPairs`'s owned public fields only and drop `as_request`. |
| U18 | Underspecification | LOW | tasks.md:400-405 (T033: lists the Tauri crates, `url`, `tauri` dev feature `test` and `studio-core` for `apps/desktop/src-tauri/Cargo.toml`), 432-437 (T036: `serde` derives in `src/wire.rs`; `read_pairs(op: ReadOp, params: serde_json::Value)`); Cargo.toml:26-27 (`serde`, `serde_json` workspace dependencies); plan.md:41-49 | T036's scaffold needs `serde` for the wire derives, and now `serde_json` for `read_pairs`'s public parameter. T033's dependency list for the desktop crate names neither. Both are existing workspace dependencies, so adding them changes no lock entry and needs no age record. An implementer will add them without being told, but the task text does not say so. | In T033, add `serde` and `serde_json` (`workspace = true`) to the desktop crate's dependencies. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 tauri-app-registers-elements-mounts-desktop | Yes | T033, T036, T064, T081, T089, T090 | running observation Deferred (F1) |
| FR-002 full-port-over-commands-and-channels | Yes | T036, T042, T043, T062, T066, T079, T085, T090 | scaffold mapping stubs (U15 resolved; U17) |
| FR-003 read-result-shapes | Yes | T055, T066, T079, T085 | |
| FR-004 channel-carries-raw-changes | Yes | T054, T065, T079 | |
| FR-005 connection-state-follows-hint | Yes | T055, T079, T085 | |
| FR-006 ipc-payloads-pinned-both-sides | Yes | T032, T037, T038, T039, T042, T043, T048 | legs per 034 grammar (I18 resolved) |
| FR-007 csp-and-exact-capabilities | Yes | T061, T062, T071, T074 | |
| FR-008 real-webview-e2e-on-linux-ci | Yes | T093 to T100, T111 | Deferred (F1); launcher test active (T111) |
| FR-009 one-client-and-core-per-project | Yes | T055, T064, T081, T087 | |
| FR-010 history-push-replace | Yes | T082, T087 | |
| FR-011 reason-specific-degraded-copy | Yes | T080, T081, T086 | |
| FR-012 retry-native-menu-only | Yes | T055, T058, T069 | |
| FR-013 desktop-shellhost-members | Yes | T055 to T058, T066 to T068, T082, T083, T088 | |
| FR-014 about-licence-zoom-menu | Yes | T056, T058, T068, T069, T073 | built-bundle part Deferred (F1) |
| FR-015 exit-paths-await-stop | Yes | T059, T060, T064, T070, T072, T074 | |
| FR-016 job-object-pathext-exit-hook-proof | Yes | T017 to T019, T023 to T026, T029, T030, T034, T047, T059 | phase 2 done |
| FR-017 studio-core-cross-target-warning-free | Yes | T002, T008, T113, T009, T010, T028, T030 | phases 1-2 done |
| FR-018 workspace-check-out-of-studio-core | Yes | T003, T004, T011, T012, T114 | phase 1 done |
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
| SC-006 rust-gate-budget-and-cross-target | Yes | T010, T012, T014, T109, T113, T115, T116 | T116 keeps `studio-stub` warning-free on both cross targets |
| SC-007 workspace-member-change-no-core-edit | Yes | T004, T005, T015 | |
| SC-008 ten-switches-one-process | Yes | T055, T098 | data part Deferred (F1) |
| SC-009 about-text-and-menu-tests | Yes | T056, T058 | |
| SC-010 stream-outcome-tests | Yes | T054, T055 | |
| SC-011 link-confirmation-seam | Yes | T056 | |

**Constrained-Field Coverage:**

data-model.md is unchanged since the eighth analysis (`git diff 33043a02 HEAD` does not list it), and so are the task
citations. T116 cites no data-model field.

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

**Constitution Alignment Issues:** none.

- Principle VIII: T116 is a refactor with no behaviour change inside a phase that has red commits. It keeps
  `crates/studio-stub/tests/scenarios.rs` unchanged as its check. The pre-base commit adds an empty feature, which is
  not behaviour.
- Principle IX: I19 b, Sonar a and OQ-1 a are recorded as operator decisions (plan.md:153-162; tasks Notes). How to
  refresh phase 2 before `base.sh 3` is left open for the operator (carried note).

**Unmapped Tasks:** none. T116 serves US7 and SC-006: the rust gate's cross-target build of `studio-stub` through
`studio-core`'s dev-dependency, and the SonarCloud findings on #127 decided by the operator.

**Metrics:**

- Total requirements: 35 (24 FR, 11 SC; every SC needs buildable work)
- Total tasks: 116 (T001 to T116), plus one unnumbered pre-base commit (decision I19 b)
- Coverage: 100% (35 of 35 requirements with at least one task; the deferred criteria are covered through the
  operator-approved F1/O1 record)
- Ambiguity count: 0
- Duplication count: 0
- Critical issues count: 0

**Checks run and not run:**

- Run:
  - `evidence.mjs digest tasks` and `check-prerequisites.sh`.
  - `route-implementer.mjs 3` to `7` without `--record` (nothing written).
  - `pkg-config --exists` and `--modversion webkit2gtk-4.1`, `command -v xvfb-run llvm-rc`, and `dpkg-query -W` for
    the five desktop packages.
  - `git show` of 034's contracts/legs-record.md and plan.md at df527f9e (no fetch: the remote-tracking ref was
    already df527f9e).
- Read: the `**Legs**` lines and the phase headings of tasks.md; `scope-check.sh` (path source); `tdd-check.sh`
  (exemption rules); `crates/studio-stub/src/lib.rs` and `main.rs` (`start_pid_and_child` and its caller);
  `crates/studio-stub/Cargo.toml` and `crates/studio-core/Cargo.toml`; the `tokio` entry of `Cargo.lock`;
  `studio_core::ReadRequest`, `StreamScope` and `StreamOpenError`; and the placeholder
  `apps/desktop/src-tauri/Cargo.toml`.
- Not run: `legs.sh` (not on 034's design branch), `red.sh`, `scaffold.sh`, `tdd-check.sh`, `units.sh` and any cargo
  or pnpm build. They write phase records outside this step's scope or need op 034 on this branch. The Legs grammar
  and the I19 b base-run outcome are inferred from 034's recorded contracts and the HEAD tree, not from a run.

### Next Actions

- No CRITICAL or HIGH finding. Phase 3 can proceed once op 034 (#225) is on `origin/main` and in this branch (T031),
  the pre-base commit is made, and the operator has settled how phase 2 is refreshed before `base.sh 3` (carried
  note).
- MEDIUM, before phase 4: reword T063, T092 and T097 so that the legs come from the legs line and the orchestrator's
  `legs.sh N`, not from an implementer opt-in (I22). This does not block phase 3.
- LOW, best before T036: give `ReadPairs` one feasible accessor shape, or have T037 assert on owned fields (U17). List
  `serde` and `serde_json` in T033 (U18).
- Suggested commands: edit tasks.md (T033, T036, T063, T092, T097), then re-run `/speckit-squad-analyze`. None of the
  three needs an operator decision.
