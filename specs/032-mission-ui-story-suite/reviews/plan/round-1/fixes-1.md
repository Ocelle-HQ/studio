# Squad round 1: fixes 1

Applied by the planner to `spec.md`, `plan.md`, `data-model.md`, `contracts/story-suites.md`,
`contracts/exit-mapping.md` and `quickstart.md`, with the operator's fork decisions of `refute.md` (both (a)) and the
operator decisions D-1, D-2, the #203 decision and the Interface pin (2026-12-30, decided by human:MOES-Media, relayed
by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck).

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-ARCHITECTURE-1-001 | fixed | plan § Phasing intro and phase 1 (shared-input exclusion and its story-suites case moved into phase 1; each 032 phase's own tdd-check selects no browser project); D3 rule 4 |
| PLAN-ARCHITECTURE-1-002 | fixed | plan D1 "Cache location", D10 (`storyEnv` extras, outer-runner red test), D9 docs line; quickstart step 4 |
| PLAN-ARCHITECTURE-1-003 | fixed | plan D1 "Pinned builds" and "Launch check" (provider chain, `browsers.json` by path, same playwright-core, `NODE_PATH` unset), § Measured row, R-06, phase 1 red (decoy Playwright, provider revision); contracts/exit-mapping.md row |
| PLAN-ARCHITECTURE-1-004 | fixed | plan R-05, § Interface for 031 (#203 cited, obligation removed from 031), § Effect on other lanes, D9 known-limitation bullet; spec Context facts and Assumptions |
| PLAN-ARCHITECTURE-1-005 | fixed | plan § Source Code (common.sh, story-config.yml, tdd-check.sh and red.sh under `extensions/story/scripts/`, synced copies), D3 "Plumbing", D5, § Phasing paths |
| PLAN-ARCHITECTURE-1-006 | decided: (a) | plan D2, D3 "Owned sets" and rule 1 (`owners()` and the drift test unchanged; a mission-ui test path also selects mission-shell svelte-check and `logic`), Complexity Tracking; contracts/story-suites.md; spec Context amendment, FR-008, US5 scenarios 1 and 9 |
| PLAN-ARCHITECTURE-1-007 | fixed | plan D1 "Shared-cache write (accepted)", R-07, § Measured row, Constitution Check Security row, phase 1 red (read-only cache) |
| PLAN-CI-PERF-1-001 | fixed | plan § Measured (main-checkout, vite-warm label), R-04, D6, D9 "Measurements" (cold/warm fresh worktrees with empty `.vite`, pre-bundle line, SC-004 judged on warm fresh-worktree figures); spec US6 scenario 1, FR-013 |
| PLAN-CI-PERF-1-002 | fixed | plan § Measured (lower bounds, loaded-file counts per project), R-04 ("within SC-004's 120 s" dropped), D9 "Measurements"; spec FR-013 (figures name their tree, lower bounds) |
| PLAN-CI-PERF-1-003 | fixed | plan Technical Context "Testing", D10 (`moduleRed`/`countBase` on recorded results in `test:scripts`, `test:scripts` wall time per phase), § Phasing red lists |
| PLAN-CI-PERF-1-004 | fixed | plan D10 (real-browser `tdd-check` runs limited to SC-001's three cases plus one FR-018 accepted case per browser tool; list wall time per phase); spec SC-003 and SC-006 (refused cases may be recorded results) |
| PLAN-CI-PERF-1-005 | fixed | plan D9 "Measurements" (worktree count, time per worktree, N + 3); spec US6 "Why this priority" and scenario 3, FR-013 |
| PLAN-CORRECTNESS-1-002 | fixed | data-model.md (`"unhandled": []`, readers refuse non-array), plan D4, D7 "Fail closed"; contracts/exit-mapping.md |
| PLAN-CORRECTNESS-1-004 | fixed | plan D3 rule 1; contracts/story-suites.md rule 1 (a path in the mission-shell `unit` set puts `mission-shell` in `suites` with svelte-check, `logic`, `unit`) |
| PLAN-CORRECTNESS-1-005 | fixed | plan D3 rules 3 and 5 (entry only for a changed non-test path of the package; `vendor/ocelle` defined as a path of mission-ui and of mission-shell; no `source-only` with the flag on); contracts/story-suites.md rules 3 and 5; spec US5 scenario 5 |
| PLAN-CORRECTNESS-1-006 | fixed | plan D1 (home fallback dropped; neither variable set gives 2, `no-browser`, both named; phase 1 test); data-model.md; contracts/exit-mapping.md; spec FR-004; quickstart step 1 |
| PLAN-CORRECTNESS-1-007 | fixed | plan D1 "Disconnect mid-run", D4 (signal `disconnected`); contracts/exit-mapping.md disconnect row; data-model.md cause values |
| PLAN-CORRECTNESS-1-008 | fixed | plan § Interface for 031 and § Phasing end (031 needs phases 1-3, only phase 4 separable), D9 (story-test.sh header changes in the phase whose behaviour it describes); Interface carries the operator's pin items |
| PLAN-CORRECTNESS-1-011 | fixed | spec Context facts (192 files: 183 `unit`, 9 `perf`); plan Scale/Scope |
| PLAN-CORRECTNESS-1-012 | fixed | plan D4 tool list, D7 and D8 (`mission-ui.unit`, `mission-ui.perf`, `mission-shell.unit`); contracts/exit-mapping.md; data-model.md verdict keys |
| PLAN-DOCS-HYGIENE-1-001 | fixed | contracts/story-suites.md (operator ids removed; the rules point to spec FR-008 and FR-012); plan D9 (no operator id in any `contracts/` file); `node scripts/check-hygiene.mjs` reports 0 findings |
| PLAN-DOCS-HYGIENE-1-002 | decided: (a) | spec Context facts, US4 description, Independent Test and scenario 1, FR-006, SC-002; quickstart step 2 |
| PLAN-DOCS-HYGIENE-1-003 | fixed | plan D9 (`docs/development-workflow.md` § "The red/green check: suites, selection and dependencies": five suites, mission-shell `unit`, `gates` tool, shared-input rule, the transition flag); spec FR-014 |
| PLAN-DOCS-HYGIENE-1-005 | fixed | spec FR-014 rewrapped (`contracts/exit-mapping.md` on one line) |
| PLAN-FRESH-1-004 | fixed | plan § Effect on other lanes until #203 and 031 land, D9 known-limitation bullet (FR-008 mapping kept, citing #203) |
| PLAN-FRESH-1-006 | fixed | plan D1 "Disconnect mid-run" (phase-1 probe of vitest's JSON, files as file-level errors, suite 2), § Measured "Not yet probed", phase 1 red |
| PLAN-FRESH-1-007 | fixed | plan D9 "Measurements" and phase 3 (throwaway phase range against the real `packages/mission-ui`; per-worktree time and loaded-file count; lower bounds; minimal fixture for correctness only); spec US6 scenario 3, FR-013 |
| PLAN-FRESH-1-008 | fixed | plan D7 "Importer" (vite `from` path joined to the package directory, made worktree-relative), D8; contracts/exit-mapping.md |
| PLAN-SECURITY-1-001 | fixed | plan D5 and data-model.md (one exact prefix list: `PLAYWRIGHT_`, `PW_`, `PWTEST_`, `VITEST_`, `VITE_`, plus `PWDEBUG`, `BROWSER`, `DEBUG`, `DEBUG_FILE`; "`CI`-style" entry dropped; one-of-each-kind test; `LD_*` kept out as refuted). `PWDEBUG` is listed by name, as no listed prefix matches it |
| PLAN-SECURITY-1-002 | fixed | plan D1 "Redaction" (`$STORY_BROWSER_CACHE`, `<browser-dir>`, test with a cache outside the temp root and home, FR-006/FR-013 evidence through it), Constitution Check VII row; contracts/exit-mapping.md; data-model.md |
| PLAN-SECURITY-1-003 | fixed | plan D5 "Runner checks"; contracts/story-suites.md and data-model.md (checks, `STORY_TEST_NODE_FILES` refusal list); spec SC-003 (a test per check) |

Duplicates (no separate fix): PLAN-CORRECTNESS-1-001, -003, -009, -010, PLAN-DOCS-HYGIENE-1-004, PLAN-FRESH-1-001,
-002, -003, -005 are carried by the rows `refute.md` names. PLAN-FRESH-1-003's sub-point is stated in plan D5
(clearing in the runner meets FR-010, as setup installs with `--offline --ignore-scripts`).

## Operator decisions applied (not lens findings)

| Decision | Where |
|----------|-------|
| D-1 transition flag | plan Summary, D3 ("Transition flag", rules 2-5), § Interface for 031, D9 docs, Complexity Tracking; contracts/story-suites.md; spec Context amendment, FR-012, US5 scenarios 5 and 9-11, SC-003; quickstart step 3 |
| Fork (a) with the flag on: a mission-ui change also runs mission-shell's browser `unit` project | plan D3 rule 3 and the summary paragraph after the rules, § Interface for 031; contracts/story-suites.md rule 3; spec FR-012, US5 scenario 9 |
| D-2 gate self-tests | plan D2, D3 (`gates` key), D11, D4, D5, Phasing 2, Complexity Tracking; contracts/story-suites.md (rules 6-7, `STORY_TEST_GATES`), contracts/exit-mapping.md; data-model.md; spec FR-008, FR-014, US5 scenario 12, SC-003 |
| #203 | plan R-05, § Interface for 031, § Effect on other lanes, D9; spec Context and Assumptions; quickstart step 2 |
| Interface pin for 031 | plan § Interface for 031 (commands, transition on `main`, flag and who flips it, #203 as a precondition and not a 031 task, agreed exit-2 outcomes and the cache default) |

Planner choices inside those decisions, for the operator to see at the re-gate:

- The flag is the constant `BROWSER_SELECTS_SOURCE` in `tooling/speckit/bin/story-suites.mjs` (no synced copy, so one
  tracked line). Flipping it changes a shared input, so 031's flipping phase also selects every non-browser suite, and
  the flip cannot sit in a red commit; the pin says so.
- With the flag on, a `vendor/ocelle/**` change also selects mission-shell `unit`, as for any path mission-shell owns
  (fork (a)); D-1 named only `packages/mission-shell/**` for that project and the relay extended it to mission-ui.
- D-2's suite is the `node` suite, as a `gates` tool that runs everything `gates/vitest.config.ts` includes (a
  superset of `pnpm test:no-io`, adding `data-driven`); a nested `gates/**/*.selftest.ts` outside that include stays
  uncovered. A phase with no `gates/**` change logs that the gate self-tests were not selected.
- `refute.md` records #203 as landing before 031 phase 3; the later relay says before 031's phase 1 (031 O-2 = a).
  The artifacts follow the relay.

## Spec requirements changed (for the spec re-gate)

- Context: measured facts (62/183 `unit` and 3/9 `perf` load and pass; mission-shell `unit` does not start, #203;
  192 files), and an amendment paragraph recording D-1, both forks, D-2 and #203.
- FR-004: `PLAYWRIGHT_BROWSERS_PATH` is the only default; neither set is 2; no absolute path in logs or results.
- FR-006: the real-tree evidence is suite 2 with every unloadable file 2 naming `@spec-kitty/…`; loaded files may pass.
- FR-008: mission-shell keeps owning mission-ui and `vendor/ocelle` (fork (a)); the node suite runs the gate self-tests
  on a `gates/**` change (D-2); spec 014 FR-008's "Not covered" list drops the included gate self-tests.
- FR-012: the transition flag and the flag-on rules (D-1, fork (a)); shared input only never selects a browser project.
- FR-013: cold and warm defined on fresh worktrees with an empty vite cache; pre-bundle time; the `tdd-check` subject is
  a throwaway range against the real mission-ui, with worktree count, per-worktree time and loaded-file counts; lower
  bounds.
- FR-014: spec 014 FR-008's "Not covered" list, and the development-workflow suites section, join the amended
  artefacts; the docs describe the flag.
- US4 (description, Independent Test, scenario 1), US5 (Independent Test, scenarios 1 and 5, new 9-12), US6 ("Why",
  scenarios 1-3).
- SC-002 (fork (a) wording), SC-003 (flag cases, gate self-test case, runner-check tests, refused cases as recorded
  results), SC-006 (refused cases as recorded results).
- Assumptions: mission-shell `unit` cannot start until #203.
- FR-014's line wrap (formatting only).
