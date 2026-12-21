# Squad round 1: fixes 2

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-CORRECTNESS-1-007 | fixed | spec.md § "Open questions carried from triage" item 2 now says a diagnostic under mission-shell `test/**` (test files and their helpers) is exit 1 unless it is in the unresolved set, as amended FR-004 says |

Operator answers 2026-12-21 (relayed by the orchestrator):

- O1 confirmed as planned (temporary directory when on the main checkout's filesystem, otherwise a hidden sibling
  directory; any location with a `node_modules` ancestor refused): plan.md D2, Operator questions (decided);
  research.md R-02.
- O2 confirmed (a crate the phase adds to a `Cargo.toml` counts under FR-016 when the scaffold check gives an
  assertion red): plan.md D12 (note, fixture), Operator questions (decided), Phasing phase 4; spec.md Edge Cases;
  research.md R-09; quickstart.md step 6.

Operator scope amendment 2 (2026-12-21, relayed by the orchestrator, from mission 005):

- (i) `gates/plants/**` owned by the Node suite, no longer uncovered; `gates/**/*.selftest.ts` stays uncovered:
  spec.md FR-008, US3-12, Edge Cases, SC-005; plan.md D4, Phasing phase 3, open question O4 (`contract`'s
  `drift.test.mjs` also reads `gates/plants/contract/plant.json`); contracts/story-suites.md; quickstart.md step 8.
- (ii) Node compile-red on base for a relative import missing at base and present at HEAD: spec.md FR-018 (new),
  US6 (new), US1-7, Edge Cases, FR-014, Key Entities, SC-005 (accepted case and the five refused cases), SC-006,
  open question 2; plan.md D14 (new), D1, D6 (`STORY_MODULE_LOG`), D10, D13, Constitution Check (VIII, IX), Phasing
  phase 5, open questions O3 and O5; contracts/exit-mapping.md (FR-018 rows), story-suites.md (`moduleRed`);
  data-model.md; research.md R-12; quickstart.md step 7.

Operator scope amendment 3 (2026-12-21, relayed by the orchestrator): FR-018 applies to vitest `logic` import errors
under the same conditions, with refused-case fixtures (bare package, error from source, module also missing at
HEAD, no scaffold): spec.md FR-018, US6-7, SC-005; plan.md D14; contracts/exit-mapping.md; research.md R-12. Open
question O3 asks whether svelte-check's TS2307 for the same import counts too; without it the mission-shell suite
stays 2.

Verifier residual risk (verify 1): the phase-1 `packageManager` fixture also covers `devEngines.packageManager`:
plan.md D2 (check and fixture), Phasing phase 1; spec.md FR-006, US2-8, SC-005; contracts/exit-mapping.md Setup;
research.md R-02.
