---
triage: 032
issues: [69, 194]
decision: mission
class: governance-security
areas: [security, ci-perf, docs-hygiene]
target: "mission-ui-story-suite"
in_scope: [69, 194]
out_of_scope: [151, 152, 160, 137, 123]
semver: none
spec_prompt: "Mission per triage 032 for #69 (widened by the operator's 031 fork F1 = a) and #194: give tooling/speckit/bin/story-test.sh, as tdd-check.sh uses it, a mission-ui story suite running mission-ui's vitest unit and perf projects and add mission-shell's browser unit project to the mission-shell suite, with a Chromium that starts offline in a fresh worktree from the shared browser cache, a browser-start failure as exit 2, a missing @spec-kitty/* package classified as exit 2 without those packages or a stand-in, and the cost per worktree recorded; amend spec 014's FR-002, FR-005 and FR-008 accordingly; as a separable last phase, count a missing workspace-package deep import on base as red when the target is absent on base and present at head (#194); leave the CI unit-tests gate, ci.yml and gates/dormant.json alone."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-30T19:37:54Z
---
# Triage 032: A mission-ui story suite and mission-shell's browser `unit` project for test-first evidence

## Issues read

- **#69** (open, no labels, no comments) "Story test suites: turn on mission-shell's browser-mode vitest `unit`
  project with #9-#14". It was filed from spec 014's appendix. The story `mission-shell` suite runs svelte-check and
  the vitest `logic` project. The browser `unit` project is dormant, as in CI and `gates/dormant.json`. Two things
  block it: Playwright's pinned headless Chromium build is missing from the shared browser cache and its download
  host is blocked, and 12 of 17 `unit` files fail on the stale `@spec-kitty/elements` import. The issue asks for one
  change after #9-#14 that does four things:
  1. re-activate the CI `unit-tests` gate;
  2. add `unit` to the story suite, with a browser that starts offline;
  3. map a browser-start error to exit 2;
  4. record the cost per worktree.
- **#194** (open, no labels, no comments) "tooling: tdd-check reads a missing workspace-package import on the base as
  missing-package, not red". When a test imports a workspace package by a deep path whose target file does not exist
  yet on the phase base (for example `@moes-media/mission-ui/src/contract/settings/index`), it is classified
  `missing-package` (exit 2). So `tdd-check.sh` fails even when the test-first evidence is sound. This was seen in
  mission 030, phase 3, R1-01, where the operator accepted the gap. The issue proposes to count it as
  module-not-found when three things hold: the package is a workspace member, the target is absent on base and
  present at head, and the test fails on the scaffold. `missing-package` stays for packages that are not installed.
  The issue calls itself "its own op".
- **Operator input (2026-12-30), the 031 plan gate.** Fork F1 = a (`specs/031-mission-ui-on-ocelle/plan.md`
  § Forks, on `origin/claude/031-ocelle-base`). A prerequisite governance change, #69 widened, lands on `main`
  before 031 phase 1. 031 itself changes no tooling. 031's research § R4 states the situation:
  - no suite runs mission-ui's vitest at all, so a mission-ui phase's tests would be selected and never run;
  - Playwright 1.62.1 expects Chromium build 1234, and the shared cache holds build 1243;
  - with the cached browser passed as `executablePath`, mission-ui's vitest starts and reaches the test file (probe
    of `test/sk-phase-bar.test.ts`);
  - every mission-ui test imports `src/index.ts`, so until the `@spec-kitty` imports are gone no test file loads
    (exit 2, a bare package).

  § R3 is context: 031 makes the `--sk-*` gap visible, and computed-value tests are listed and handed to #9. 031 Q4
  (operator) puts CI gate re-activation out of scope.
- Also read:
  - spec 014 (`specs/014-story-test-ts-suites/spec.md`). FR-002 keeps `unit` dormant. FR-005 keeps mission-ui and
    storybook out. FR-008 makes a changed test file that no suite runs exit 2. Open question 1 deferred mission-ui to
    a follow-up "with the browser cache fixed". The cost table in the spec gives 1.7 s and 2.6 s to start the
    unusable browser runs. The 60 s budget also comes from spec 014.
  - triage 014;
  - `tooling/speckit/bin/story-test.sh`. Its known suites are `node contract cargo mission-shell`. MS_MAP runs
    `--project logic` only and logs "covered by svelte-check only" for `unit` files;
  - `tooling/speckit/bin/story-suites.mjs`. `SUITES` lists the same four. `MISSION_SHELL_DIRS` gives the
    mission-shell suite ownership of `packages/mission-ui` and `vendor/ocelle`. `moduleRed`/`countBase` hold
    FR-018's base rule for relative modules;
  - `packages/mission-ui/vitest.config.ts`: browser mode, `playwright()`, Chromium, projects `unit` and `perf`.
    `perf` runs serially and has wall-clock ceilings;
  - `gates/dormant.json` (`unit-tests`);
  - `tooling/speckit/governance/classes.json`;
  - constitution VIII (a check that did not run is reported as not run) and the quality-gate section (dormant gates
    are not required while dormant).

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #69 | issue | in scope, partly | Bullets 2, 3 and 4 are in scope, widened to mission-ui. Bullet 1 (the CI gate) stays open, see Scope. |
| #194 | issue | in scope, recommended, operator's call | The same classifier (`story-test.sh` module classification, `story-suites.mjs` `moduleRed`/`countBase`). Reasons under Decision. |
| 031 `mission-ui-on-ocelle` (branch `claude/031-ocelle-base`), plan F1 a, research R3/R4 | mission | waits on this | Its red/green evidence per phase needs this suite. Its phase 1 is a `runner-setup` exemption that relies on this suite reporting exit 2 (bare package) before phase 1. |
| spec 014 FR-002, FR-005, FR-008, open question 1, appendix | spec | amended by this | This work reverses FR-002 and FR-005 and changes what FR-008 selects. The new spec must say so and update 014's `contracts/exit-mapping.md`, `contracts/story-suites.md` and data model, or supersede them. |
| `gates/dormant.json` `unit-tests`, `.github/workflows/ci.yml` | CI gate | out of scope (operator, 031 Q4) | Re-activation is a separate change after 031 lands. |
| #9-#14 | issues | precondition that F1 a waives for the story suite | #69 waited for them. The operator now has the suite land first, so it must classify the unloadable files correctly. |
| mission 030 (`claude/030-tool-vocabulary`), mission 029 | missions | affected, origin of #194 | Their phases touch `packages/mission-ui`. They also import new workspace-package paths. See Risks R1. |
| #151 | issue | adjacent, not folded | MS_MAP and CARGO_MAP end with `process.exit()`, so the log tail can be lost. This work rewrites MS_MAP, so the spec may fold #151 if the operator asks. Not by default. |
| #152 | issue | adjacent, not folded | `problems[]` for vitest `logic` when no tests ran. The new projects need the same "zero tests is exit 2" rule. The diagnostics shape stays with #152. |
| #160 | issue | adjacent, not folded | pnpm deps-verify reinstalls mid-run in base lanes. That matters more as browser runs get longer. Its own fix. |
| #137 | issue | adjacent, not folded | Guard-rails test does not cover `story-test.sh`. Unchanged by this work. |
| #123 | issue | unrelated here | Cargo target dir for worktrees. |
| triage 014, triage 027 | triage | precedent | Both put flow-tooling changes in `governance-security` as missions. |

## Decision and class

**Decision: `mission`, class `governance-security`, areas `[security, ci-perf, docs-hygiene]`, semver `none`.**
This confirms the orchestrator's expectation.

- **Class.** `classes.json` defines `governance-security` as "Changes ... the flow (tooling/speckit, .specify,
  .claude) ... or anything that decides what may merge". This work changes `tooling/speckit/bin/story-test.sh` and
  `story-suites.mjs`, plus their synced copies under `.specify/`. That runner produces `tdd-check.json`, which
  decides whether a phase may land. No lighter class fits:
  - `bounded-op` requires "no open design question";
  - `bug-fix` does not apply, because this is new capability, not a defect.

  The change is not `architectural` in the FR-018 sense: no responsibility crosses the screen, shell, host or core
  boundary, no dependency direction between units changes, and no `contracts/` file is touched.
- **Mission, not op, on the merits.** The class is a mission class. Apart from that, several design questions are
  open, and the spec must settle each of them:
  1. How the browser starts offline. Options: pass the shared cache's Chromium as `executablePath`, a
     runner-owned vitest config overlay, an environment variable, or a change to the packages' `vitest.config.ts`.
     The last option touches `lit`/`svelte` paths and the configs' meaning, which spec 014 kept out of scope.
  2. A version mismatch between Playwright and the cached build: 1234 is pinned, 1243 is cached.
  3. Whether `mission-ui` becomes its own suite id, or the mission-shell suite gains the projects. The ownership in
     `MISSION_SHELL_DIRS` and the selection both depend on this answer.
  4. How `perf`'s wall-clock ceilings behave in worktrees, where tdd-check may run several at once.
  5. The base rule (FR-018-like) for the new browser suites.
  6. The budget against spec 014's 60 s.

  The work also reverses two operator-decided requirements of spec 014 (FR-002, FR-005), and that needs a spec.
- **Areas:**
  - `security`: flow tooling that decides what may merge, and a browser binary taken from a shared cache;
  - `ci-perf`: the cost per worktree and per check, and the rule that a skipped or unstarted suite never passes;
  - `docs-hygiene`: the story-test header, spec 014 amendments, and `docs/development-workflow.md`. Shared-cache
    paths must not be written as absolute paths.

  `lit`/`svelte` are left out, because the suite should not need package changes. If the spec changes a package
  `vitest.config.ts`, add them. Either way, the stack lenses apply to any phase whose paths match.
- **Semver `none`:** development tooling only.
- **#194: in scope, recommended. Including it is the operator's call at the gate.**
  - Reasons to include it:
    - it changes the same base-classification code (`countBase`/`moduleRed`) and the same exit-mapping contract;
    - the new browser suites need a base rule designed anyway, and designing relative and workspace-deep imports
      together keeps one consistent contract and one security review;
    - by the class rules #194 is itself `governance-security`, so as "its own op" it would really be a second full
      mission flow over the same files, which is about 15 more agent calls and certain merge conflicts;
    - 030 and 029 are hitting the gap now.
  - Reasons against:
    - 031 does not need it, because 031's tests use relative and package-root imports;
    - it widens a change that blocks 031;
    - it relaxes what counts as red evidence, so the security lens must check the "absent on base, present at head,
      fails on scaffold" conditions and a plant for each case.
  - Recommended shape: the last phase, separable, so the suite phases that block 031 do not wait for it. If the
    operator moves #194 out at the gate, it becomes a later governance-security mission on its own record.

## Scope

In scope:

1. **mission-ui story suite** (#69 widened, F1 a). mission-ui's vitest `unit` and `perf` projects run in headless
   Chromium under the 0 / 1 / other exit contract. The rules:
   - the suite takes part in selection (FR-008), so a phase that changes mission-ui tests is run, not left
     uncovered;
   - zero tests run is exit 2;
   - `perf` stays serial and runs separately from `unit`.
2. **mission-shell `unit` project** joins the `mission-shell` suite. The "covered by svelte-check only" log goes
   away. #69 bullet 2.
3. **Offline browser in a fresh worktree** from the shared browser cache, for both packages:
   - no download, and no dependency on the build that Playwright pins;
   - the cache location comes from the environment and is never written into the repository;
   - a browser that cannot start (missing, wrong version, launch error) is exit 2 with a log line that names the
     cause. #69 bullet 3.
4. **Classification before 031.** A test file that fails to load on a missing `@spec-kitty/*` (or other
   non-installed) package is exit 2 (`missing-package`). It is never red (1) and never a pass. This must work without
   those packages installed and without any stand-in, stub or alias. It must be proven against the real `main`
   state and by a fixture.
5. **Cost.** The time per worktree and per tdd-check run is measured and recorded, cold and warm, against spec 014's
   60 s budget. #69 bullet 4.
6. **Spec 014 amendment.** FR-002, FR-005, FR-008 and open question 1 are superseded or updated, along with 014's
   contracts and data model, the `story-test.sh` header, and the flow docs.
7. **#194** (recommended, separable last phase). A workspace-package deep import whose target is absent on base and
   present at head, in a test that fails on the scaffold, counts as module-not-found red on base. `missing-package`
   stays for packages that are not installed. One plant per case.
8. Tests first in `tooling/speckit/test`. The synced copies (`.specify/`, `.claude/skills`) are kept in line, and
   `sync-check.mjs` passes.

Out of scope:

- **Re-activating the CI `unit-tests` gate, editing `.github/workflows/ci.yml` or `gates/dormant.json`.** Operator
  decision, 031 Q4. That is a separate change after 031 lands. **#69 stays open for its bullet 1** ("re-activate the
  `unit-tests` gate per `gates/dormant.json`"). The record does not close #69. Bullets 2-4 are done by this mission
  (widened to mission-ui).
- Removing any `@spec-kitty` import, or any change to mission-ui or mission-shell source or tests. That is 031.
- Storybook and visual tests (`apps/storybook`), the `typecheck`, `storybook-build` and `visual` dormant gates.
- Changing `pnpm test` or the meaning of the packages' vitest configs.
- #151, #152, #160, #137, #123 (see the table).

## Risks and open questions

- **R1 (operator, spec): breakage between landing and 031.** Landing this on `main` before 031 has two effects.
  First, any phase that touches `packages/mission-ui`, `packages/mission-shell` or `vendor/ocelle` selects suites
  whose files cannot load. This is all of mission-ui, and 12 of mission-shell's `unit` files. tdd-check needs the
  whole selected suite green at HEAD, so such phases fail tdd-check until 031's phases 1-3 land. Second, the selection
  changes: today a mission-ui source change selects only svelte-check and `logic`, which can pass. Missions 030 and
  029 touch mission-ui. The spec must choose an honest answer, and a silent pass or skip is not one (VIII). Options:
  (a) sequence 030/029's mission-ui phases before this lands; (b) select the browser projects only for phases that
  change their test files, with the rest still CI's job; (c) list the expected failures with operator acceptance per
  phase until 031 phase 3. The operator decides.
- **R2: browser version.** Running Chromium 1243 under Playwright 1.62.1 (pinned for 1234) worked in 031's probe, but
  it is unsupported. The spec must decide whether a version check or a launch smoke test guards it, and a mismatch
  that breaks the launch must be exit 2, never a pass.
- **R3: perf ceilings in worktrees.** `*.perf.test.ts` measures wall-clock budgets. Under tdd-check (base, red,
  scaffold and HEAD worktrees, possibly alongside other lanes) these can flake, which would fake red or fail HEAD.
  The spec must state how this is avoided without relaxing a ceiling (IX).
- **R4: cost.** 193 mission-ui files in the browser, plus mission-shell `unit`, in each of 3-4 worktrees. Spec 014's
  60 s budget is likely broken, so the spec must give a budget per run and per check and record measurements.
- **R5: #194 weakens evidence if done loosely.** Every condition must hold: workspace member, absent on base, present
  at head, and failing on the scaffold. The security lens must check each one with a plant.
- **R6: spec 014 reversal.** FR-002 and FR-005 were operator decisions (SPEC-1-02 A, open question 1). F1 a supersedes
  them. The new spec must cite F1 a, so no reader takes the old requirements as still binding.
- Not verified: 031's branch was read as committed on `origin/claude/031-ocelle-base`. The browser probe figures come
  from 031's research and were not rerun here.
