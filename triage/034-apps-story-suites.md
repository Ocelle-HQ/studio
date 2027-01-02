---
triage: 034
issues: [225]
decision: mission
class: governance-security
areas: [security, ci-perf, docs-hygiene]
target: "apps-story-suites"
in_scope: [225, 152]
out_of_scope: [69, 220]
semver: none
spec_prompt: "Mission per triage 034 for #225 (with #152): give tooling/speckit/bin/story-test.sh, story-suites.mjs and tdd-check.sh, under spec 014's 0/1/2 exit contract and path selection, an apps/desktop vitest suite and an apps/dashboard/web vitest suite (each with its package typecheck), test_pathspec entries for their test helpers, the dashboard integration leg and the dormant e2e spec handling that 017's T001 lists, FR-018-style counting for modules and packages a phase's scaffold adds (the package absent on base included), and a cargo suite scoped to default-members with an opt-in studio-desktop leg (build:minimal first, webkit2gtk present) and an opt-in e2e-faults leg (xvfb-run), each opt-in documented in story-test.sh's header and docs/development-workflow.md; record a problems[] entry for every vitest tool that runs no tests or fails at tool level (#152), mission-shell logic included; amend spec 014 accordingly; no new required CI job; must be on main before 016 phase 3 (T031) and 017 phase 1 (T001)."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-31T16:12:25Z
---
# Triage 034: story test suites for apps/* (desktop, dashboard web) and the desktop cargo legs

## Issues read

- **#225** "Story test suites: add apps/* (dashboard web, desktop) to the test-first suite mapping". Open, no labels,
  no comments, no parent, sub-issues or linked pull requests. It asks for:
  - suites for `apps/dashboard/web` (vitest) and `apps/desktop` (TypeScript vitest plus a cargo leg for the Tauri
    crate), wired into `story-suites.mjs`, `story-test.sh` and `tdd-check`;
  - the existing suites' behaviour: selection by changed paths, red/green evidence, no tests run for paths outside
    a phase;
  - no new required CI job unless the operator approves one.
  It blocks 016 phase 3 (T031) and 017 phase 1 (T001). It records that on 2026-12-22 this was planned as a
  governance-security **op** of the 014 lane, to follow mission 014 (#150), and was never started.
- **#69** "turn on mission-shell's browser-mode vitest `unit` project". Open. PR #208 (mission 032, draft, approved
  triage 032) says it closes #69.
- **#152** "story-test: record the cause when vitest logic runs no tests". Open. Asks for a `problems[]` entry, in
  svelte-check's shape, when vitest `logic` runs zero tests or fails at tool level; diagnostics only, a 2 stays a 2;
  test-first in `tooling/speckit/test/story-test-exit.test.mjs`. Triage 032 left it out ("the diagnostics shape stays
  with #152").
- **#220** "tdd-check: final-test selection includes test files a merge of origin/main introduced". Open. Found in
  mission 006 phase 4 after a landing merge of main.
- Also read: `.specify/memory/constitution.md`; `tooling/speckit/governance/classes.json`; `triage/033-*.md` and the
  triage records that mention #69 or #152 (030, 033, and 032 on `claude/032-mission-ui-story-suite`);
  `tooling/speckit/bin/story-suites.mjs`; the cargo section and header of `tooling/speckit/bin/story-test.sh`;
  `.specify/extensions/story/story-config.yml` (`test_pathspec`); `specs/014-story-test-ts-suites/spec.md`
  (appendix); the tree under `apps/` and the root `Cargo.toml` members; issues #20, #21, #150; draft PRs #127 and
  #128 and their branches' `specs/016-desktop-host/{plan,research,tasks,analysis-report}.md` and
  `specs/017-dashboard-host/{plan,tasks,analysis-report}.md`; PR #208's file list and branch
  `claude/032-mission-ui-story-suite` (`story-suites.mjs` `SUITES`); the open issue list filtered for story, suite,
  tdd, apps, desktop and dashboard.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| Mission 014 (`specs/014-story-test-ts-suites`, #150, closed) | landed mission | base | Defines the suites `node`, `contract`, `cargo`, `mission-shell`, path selection, `uncovered` as exit 2, FR-016 (Rust compile-red) and FR-018 (missing relative module). This mission extends that contract; spec 014 is amended, not replaced. |
| `tooling/speckit/bin/story-suites.mjs` on main | code | change site | `SUITES` has no apps suite. `runnerOf` returns null for `apps/desktop/test/**` and `apps/dashboard/web/test/**`, so a changed test there is `uncovered`. `CARGO_DIRS` already gives `apps/*/src-tauri/` and `apps/dashboard/server/` to `cargo`. |
| `story-test.sh` cargo suite | code | change site | Runs `cargo test --workspace`. Once 016 phase 1 sets `default-members` and adds Tauri (`generate_context!` needs `frontendDist`; Linux needs webkit2gtk), `--workspace` builds `studio-desktop` in every phase that selects cargo. This sandbox has no `webkit2gtk-4.1` (`pkg-config` finds none); `xvfb-run` is present. So the "desktop cargo leg" is a change to the existing cargo suite's scope, not only an addition. |
| 016 (`specs/016-desktop-host`, PR #127 draft, #20) | mission in design | dependent, blocked | research R1 and tasks T031 require, before phase 3: an `apps/desktop` vitest suite that runs every `apps/desktop/test/**/*.test.ts`, cargo at `default-members` scope, an opt-in `studio-desktop` leg (builds `build:minimal` first, webkit2gtk present) and an opt-in `e2e-faults` leg (`xvfb-run`), with the opt-in documented in `story-test.sh`'s header and `docs/development-workflow.md`. T031 stops the run if the op offers the legs differently. |
| 017 (`specs/017-dashboard-host`, PR #128 draft, #21) | mission in design | dependent, blocked | plan § Dependencies and T001 require, before phase 1: a dashboard web suite for `apps/dashboard/web/**` running `test/unit/**/*.test.ts` (Node) and the package typecheck, and documented rules for (a) scaffold-added modules on base, including phase 1 where the package is absent on base, (b) non-test helpers under `test/**` as test files, (c1) an integration leg that builds `studio-dashboard` and `studio-stub` in every worktree, (c2) no exit 2 when `test/integration/` has no test (analysis U1: with or without `vitest.integration.config.ts`), (c3) a dormant `test/e2e/**/*.spec.ts` covered by the typecheck only. |
| Mission 032 (`claude/032-mission-ui-story-suite`, PR #208, triage 032) | mission in progress | overlap, sequencing | Edits the same files (`story-suites.mjs` `SUITES` gains `mission-ui` and `BROWSER_SUITES`, `story-test.sh`, `common.sh`, `story-config.yml`, `story-test-exit.test.mjs`, `story-suites.test.mjs`). Same class and areas as this record. Not folded: it is in phase 1 with an approved, bounded scope; adding apps suites would widen it past its triage. |
| #69 | open issue | out of scope | Closed by mission 032 (PR #208). |
| #152 | open issue | in scope | The new apps vitest suites need the same "zero tests collected is exit 2" rule, and 017's T001 (c2) turns on exactly that case. Defining the `problems[]` diagnostic once for every vitest tool (mission-shell `logic` and the apps suites) avoids a second schema change to the result file. Separable phase. |
| #220 | open issue | out of scope | A `tdd-check.sh` final-test selection defect after a merge of origin/main. Independent of the apps suites; 016 and 017 never merge main during a run. It needs its own triage. |
| #151, #160, #161, #194, #216 | open issues | not folded | Other story-test defects or improvements; none is needed by 016 or 017's prerequisites (#194 is in 032). |
| Classes `area_paths` (016 research R21, #125) | gap | noted | `apps/desktop/src/client/**` and `apps/desktop/ipc-fixtures/**` map to no review area. Not this mission's change. |

## Decision and class

**Decision: `mission`, class `governance-security`, areas `[security, ci-perf, docs-hygiene]`, semver `none`.**

- **Heavier than the planned op, and why.** The 2026-12-22 plan named an op. What 016 and 017 now require of it is
  not "one bounded change with no open design question":
  - two new suites with different legs (desktop: one vitest Node project plus typecheck; dashboard: unit, an
    integration leg that builds two Rust binaries, and a dormant e2e spec covered by typecheck only);
  - a scope change to the existing cargo suite (`--workspace` to `default-members`) plus two opt-in legs. How a phase
    opts in is a new surface of the flow that two missions' tasks read and check (016 T031 stops on any difference);
  - counting rules for the final-tests-on-base run that 014 FR-018 does not yet cover: a whole package absent on
    base (017 phase 1, and 016 phase 3 for `apps/desktop`), and module imports from the apps' tests;
  - zero-test and missing-config behaviour for the integration leg (017 analysis U1 shows it open);
  - more than one runtime (vitest and cargo) and two user stories (desktop, dashboard).
  These are design questions a spec and plan must settle, with the squad and analyze steps. Mission 032, the
  same-shaped extension for mission-ui, was triaged a mission for the same reasons.
- **Class.** Every change is in the flow (`tooling/speckit/`, `.specify/extensions/story/`, the flow docs), which
  decides what may merge: `governance-security`. `security` is required by the class; `ci-perf` covers per-worktree
  cost (two pnpm packages, two extra Rust binaries for the integration leg, the opt-in legs' build time) and the
  "no new required CI job" rule; `docs-hygiene` covers the documented opt-in rules and the amended spec 014.
- **Architectural impact (FR-018 of the flow): none.** No responsibility moves across the screen, shell, host or
  core boundary, no dependency direction between Studio's units changes, and no `contracts/` file changes. The flow
  tooling reads the apps' layout; it does not change it. Architect Andy reviews anyway under this class.
- **Not `cross-runtime-contract`:** the mission runs Rust and TypeScript tests; it does not touch an interface
  between them.

Routing (`review-plan.mjs plan governance-security --areas security,ci-perf,docs-hygiene`): spec, squad round 1
(correctness, security, fresh, ci-perf, docs-hygiene, architecture), plan with architecture review, analyze, test-first
phases with phase reviews (security, ci-perf and docs-hygiene lenses), landing review with architecture review,
operator gates.

## Scope

In scope:

- **#225, apps/desktop suite.** Owns `apps/desktop/**` except `src-tauri/` (which stays `cargo`). Runs the package's
  vitest Node project over `apps/desktop/test/**/*.test.ts` and its typecheck; `uncovered` rules unchanged.
- **#225, apps/dashboard/web suite.** Owns `apps/dashboard/web/**`. Runs vitest `test/unit/**/*.test.ts` (Node) and
  the typecheck; an integration leg for `test/integration/**/*.test.ts` that builds `studio-dashboard` and
  `studio-stub` first in every worktree it runs in, and is not exit 2 when no integration test exists (config present
  or absent); `test/e2e/**/*.spec.ts` covered by the typecheck only, with a log line that its runtime assertions did
  not run (as 014 FR-002 did for mission-shell's dormant `unit`). Which of `apps/dashboard/fixtures/` the suite owns
  is a spec question.
- **#225, test_pathspec.** Entries so non-`*.test.ts` helpers under `apps/desktop/test/**` and
  `apps/dashboard/web/test/**` count as test files, as `packages/mission-shell/test/**` does.
- **#225, counting on base.** FR-018-style rules for the apps vitest suites: a missing relative module the scaffold
  adds, and a package that does not exist on base at all, count as red only when the scaffold run gives an assertion
  red; a 2 for any other reason stays a 2.
- **#225, cargo.** The cargo suite runs at `default-members` scope (the workspace when no `default-members` is set,
  so main keeps today's behaviour). Opt-in `studio-desktop` leg: runs `build:minimal` then cargo for
  `studio-desktop`, exit 2 with its cause when webkit2gtk or the bundle is missing. Opt-in `e2e-faults` leg under
  `xvfb-run`. FR-016 (Rust compile-red) applies to each leg. The opt-in mechanism is decided in the spec and
  documented in `story-test.sh`'s header and `docs/development-workflow.md`, as 016 T031 reads it.
- **#152.** A `problems[]` entry, svelte-check's shape, for every vitest tool (mission-shell `logic` and the new
  suites) that runs no tests or fails at tool level; acceptance unchanged; the result-file schema documented where
  014 keeps it (`data-model.md`). Test-first in `story-test-exit.test.mjs`.
- Spec 014 amended for the new suites, selection and rules; fixtures under `tooling/speckit/test/` stand in for the
  apps packages, which do not exist on main.

Out of scope:

- #69 (mission 032) and #220 (separate triage).
- Any change under `apps/`, `crates/`, `packages/`, `.github/workflows/` or `gates/`; no new required CI job (#225).
  Installing webkit2gtk in a sandbox or CI image.
- The review-area mapping gap for `apps/desktop/src/client/**` (#125).
- Turning the dormant dashboard e2e spec or desktop e2e gates on.

## Risks and open questions

- **Moving targets.** 016 and 017 are draft designs on unmerged branches (PRs #127, #128). This mission builds
  against their planned layout and their T001/T031 wording. If their plans change, the spec must follow; the spec
  should cite the exact plan commits it was built against.
- **Overlap with mission 032.** Both change `SUITES`, `story-test.sh`, `story-config.yml` and the same test files.
  Recommend this mission branches after 032 lands, or the operator sets the merge order; the later one resolves the
  conflict and re-runs both test sets. 032 also adds browser-start machinery; this mission should reuse its
  patterns, not duplicate them.
- **Cargo scope change on main.** Narrowing `--workspace` to `default-members` changes which tests the cargo suite
  runs for every later mission. On main today there is no `default-members`, so behaviour must stay identical; a test
  must hold that.
- **Opt-in legs cannot be exercised here.** The sandbox has no webkit2gtk, so the `studio-desktop` leg's success path
  can only be shown with stubs; its real run is evidence 016 phase 3 records. The spec must say what is recorded as
  not run.
- **Worktree cost.** Two more pnpm packages, `studio-dashboard` and `studio-stub` builds in each integration-leg
  worktree (red commit, base, scaffold, HEAD). `ci-perf` should require the cost per worktree to be measured and
  recorded.
- **Operator question (not blocking this record):** the 2026-12-22 plan called this an op. This record proposes a
  mission for the reasons above. If the operator prefers an op, it would have to drop the design questions (opt-in
  mechanism, absent-package counting, integration leg), which 016 T031 and 017 T001 need settled.
- **Not verified:** the 2026-12-22 planning decision itself (relayed in #225 and 016 research R1).
