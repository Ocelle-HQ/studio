# Fixes for the story-runner amendment 1

Input: the orchestrator's relay of 2026-12-31. `tooling/speckit/bin/story-suites.mjs` `runnerOf()` gives
`packages/mission-ui/test/*.test.ts` no runner. A changed file there in a phase range therefore makes `story-test.sh`
exit 2 for `red.sh` and `tdd-check.sh`, which affects T048, T049 and T046. The operator chose option (b). `spec.md` is
not changed (orchestrator instruction).

| ID | Resolution | Where |
|----|------------|-------|
| SR-1 (T048, T049) | decided: (b) | T048 and T049 are removed, and their IDs are not reused. The frame tests of T009 and T021 go to #14 as text: `handoff-14.md` §§ A to C list the tests with their assertions, and § "Re-run list" lists the not-run items, so the orchestrator can paste the file as one section. Other places: plan.md Complexity Tracking (scope, rationale with the `runnerOf()` cause, approval by option c amended to b, sunset #14 running `handoff-14.md`), Constitution Check IV and VIII, D13, phase 1 and 2 rows, Risks; research.md R9 "Frame tests handed to #14", Alternatives; quickstart.md "not run" paragraph; tasks.md header, tasks-gate paragraph, phase 1 and 2 Test-first and Touches, T008, T009, T014, T019, T021, T025, T047, Dependencies, Parallel examples |
| SR-2 (T046) | decided: (b) | The five `studio-external-tools-screen` test files move to `packages/mission-shell/test/shell/`. There they are svelte-check-only for the story tooling, type-checked in CI and run focused in mission-shell's `unit` project. Changed: tasks.md T046 (paths, imports, no `lit`, no stylesheet import), T041, T047, phase 4 Test-first and Touches; plan.md Technical Context, Project Structure, phase 4 row, D6 (tokens setup); research.md R1 (import form), R6 "Ocelle tokens", R9 (supplementary evidence, new "Placement" item); quickstart.md (phase 4 command, `typecheck` note) |
| SR-3 (placement check) | fixed | Checked against the repository on 2026-12-31 (research R9 "Placement"). Imports: mission-ui has no `exports` map, so a file path resolves, but relative specifiers are used (see SR-4). Dependencies: the element's own `lit` and `@ocelle/*` imports resolve from mission-ui's location. mission-shell needs no `lit` dependency, so the tests must not import `lit`. `@ocelle/tokens` comes from mission-shell's `test/setup/browser.ts`. Vitest: the `unit` include already covers `test/shell/`. svelte-check: `tsconfig.json` includes `test/**/*.ts`, under the same base options. Lint: the layering and boundary blocks cover only `packages/mission-shell/src/**`, and `no-io`, `data-driven` and `styles` scan only `packages/*/src`. No config or lint change is needed |
| SR-4 (found during the check) | fixed | `red.sh` records only exit 1, and a red test that imports a missing module gives 2. The tasks had no scaffold commit, so every phase needs one: new T050 to T053, recorded by `scaffold.sh`. Phase 2's scaffold also carries the `@ocelle/*` dependency of `packages/mission-shell/package.json` and `pnpm-lock.yaml`, because a new package must land before the red commit. The tokens line in `test/setup/browser.ts` moves into T023's red commit. `tdd-check`'s FR-018 counts only relative specifiers, so tests import new mission-ui modules as `../../../mission-ui/src/...` (T037, T038, T046, T052). A `test/shell/` file is red on the scaffold only through a test-located svelte-check diagnostic, so the scaffold omits the props and members those files use (T051, T053). Where: tasks.md header "Story tooling rules", T050 to T053, T002 to T007, T016 to T018, T023, T027 to T030, T037 to T040, T046 (prerequisites), T010, T012, T020, T022, T032, T033, T042, T043 (Adds changed to Modifies); plan.md Phases preamble, Constitution Check VIII, Risks; research.md R9 "Scaffolds and import specifiers"; quickstart.md |

## Notes

- **The orchestrator has two actions.** (1) Record the operator's option (b) as a new tasks-gate row with
  `record-gate.sh`, with a note that names option b, scope T009 and T021, and sunset #14. T008 waits for it.
  (2) Post `handoff-14.md` on #14. The planner can do neither.
- **The scaffold rule for `test/shell/` files is the planner's reading of `story-suites.mjs` `moduleRed`.** A
  svelte-check TS2307 on base counts only if the file is red on the scaffold, and a file that does not run can be red
  there only by a test-located diagnostic. If a phase 2 or phase 4 `tdd-check` is still unusable for this reason, it
  is an operator question at the phase gate: accept the phase, or change the tooling. It is not a reason to move the
  tests back.
- **Phase 1's base record already exists.** T050 runs after it, which is the order `scaffold.sh` requires.
- **R1 is narrowed.** Tests reach mission-ui modules that this mission adds by a relative file path, no longer by the
  `@moes-media/mission-ui/src/...` form. 030's vocabulary, present at every base, keeps its deep path. Source modules
  are unchanged: the shell still imports `external-tools-types.ts` type-only by its deep path.
- After this edit, the input digest of `analysis-report.md` is stale.
