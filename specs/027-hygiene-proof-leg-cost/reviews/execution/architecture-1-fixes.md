# Fixes for architecture execution review 1

Receipt: `reviews/execution/architecture-1.json` (head f2686b5). Analysis findings from `analysis-report.md` at
f2686b5 resolved in the same edit are listed after the receipt's findings.

| ID | Resolution | Where |
|----|------------|-------|
| ARCH-001 | fixed | tasks.md T004 (new bullet: migrate `fragmentFor`/`writeFragments` to fragments with `jobs: 1` and one clean run plus one run per plant of `loadPlants(ROOT, g)`), T006 (expected red now includes the existing assemble-acceptance tests, failing by assertion on the schema's `additionalProperties: false`; T010 turns them green), T010 (red tests note) |
| ARCH-002 | fixed | tasks.md landing: L1 settles the final head (merge main first if #150 is on it, otherwise file SPEC-2-01's follow-up), L2 takes the two SC-001 runs at that head; Dependencies, T020 placeholders; plan.md D11 (ordered landing list) and Phases item 2; quickstart.md steps 8-9 |
| ARCH-003 | fixed | tasks.md T013 (4 stays unless another N gives a lower leg wall time; a different N updates plan D6, Summary, contracts/leg-cli.md § CI and quickstart step 3 in the same commit; Paths conditional); plan.md Summary and D6; contracts/leg-cli.md § CI; quickstart.md step 3 |
| ARCH-004 | fixed | Order rule kept and built: tasks.md T008 and T018 sort `runs` before writing; T001 (serial) and T014 (pooled) assert the order; data-model.md `Proof fragment.runs` (the leg sorts; the order is not a validation rule) |
| ARCH-005 | fixed | tasks.md T019 (`jobs` and `deadline_ms` as the two lines after `install`), T016 (the supply-chain layout test stays unchanged); plan.md D6; contracts/leg-cli.md § CI |
| ARCH-006 | fixed | tasks.md T020 (`docs/ci.md` states `local --ref` needs the checkout's `plant.json`); data-model.md validation paragraph |
| I1 | fixed | Same change as ARCH-002 |
| I2 | fixed | Same change as ARCH-003 |
| U1 | fixed | Same change as ARCH-004 |
| U2 | fixed | contracts/leg-cli.md "Exit status": exact run-check texts (clean count, missing, duplicated, `unknown run <id>`, wrong `expectFailPattern`, planted exit 0, not matched; prefixed `<gate>: ` in `assemble`); data-model.md validation refers to them; tasks.md T004 (exact texts, exit-0 and not-matched cases added), T008, T010 |
