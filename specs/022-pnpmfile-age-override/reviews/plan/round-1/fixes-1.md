# Squad round 1: fixes 1

Applied to spec.md, plan.md, research.md, data-model.md, contracts/hygiene-findings.md and quickstart.md. Fork
decisions as recorded in refute.md (operator, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-27:
all (a)). Operator instruction relayed with them: the route-table forks (PLAN-ARCHITECTURE-1-001 and
PLAN-SECURITY-1-002, both "R13" in refute.md, numbered R13 and R14 here) amend spec.md (route table, FR-003, SC-001
count, Assumptions), and the PLAN-SECURITY-1-001 fix runs the hygiene detectors through node before any pnpm call.
Duplicates in refute.md are covered by the rows they point to.

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-ARCHITECTURE-1-001 | decided: (a) | spec Amended line, route table R13, US3 scenarios 6 and 8, Edge Cases (other tools' `--config`), FR-003, SC-001 (14 of 14), Out of scope (textual limit), Assumptions; research R-01 (method, results row `pnpm add --config`), R-02 (bare `--config` scoped to the pnpm add/install segment; key names `configDependencies`, `globalPnpmfile`, `pnpmfile:`; overlap rule); contract token list R13; data-model groups; plan Summary, Design 3, Scale |
| PLAN-ARCHITECTURE-1-004 | fixed | plan Design 2 (non-plain-object value has no keys, never throws; FR-011); research R-03; data-model workspace-key group; contract Rules and Library row; plan § Source Code (missing / empty / list workspace fixture cases); quickstart step 1 |
| PLAN-ARCHITECTURE-1-005 | decided: (a) | research R-01 Decision (`packageManager` tripwire case in workspace.test.mjs); plan Design 9, phase 1, § Source Code, Risks; quickstart step 1 |
| PLAN-ARCHITECTURE-1-006 | fixed | plan Design 10 (`.pnpmfile.mjs` added to the security area; `scripts/supply-chain/**` and `scripts/check-hygiene.mjs` recorded as a follow-up issue for the landing pass), § Source Code (`tooling/speckit/governance/classes.json`), phase 4 |
| PLAN-ARCHITECTURE-1-007 | fixed | contract § Library (extends spec 003 cli.md § Library: `checkPnpmfiles`, `checkWorkspaceHookKeys`, Node built-ins only, hygiene rule only); research R-05; baseline half fixed under PLAN-CI-PERF-1-003 |
| PLAN-CI-PERF-1-001 | decided: (a) | contract Plant patterns (P4 is the message part alone, no line numbers); research R-04 "No ci.yml line numbers in plant patterns"; spec FR-009 (P4 exception to the `[security-age-exception]` prefix); data-model § Hygiene plant; plan Design 6 |
| PLAN-CI-PERF-1-002 | fixed | plan Design 6 (titles and passing-test output never quote a rule message; local `node scripts/gate-proof.mjs leg --gate hygiene`); research R-04 "Plant patterns stay out of the clean output"; quickstart steps 1 and 4 |
| PLAN-CI-PERF-1-003 | fixed | research R-04 Budget (30 s gate, 105 s for 23 plants, ≈125 s for 27; SC-004 checked as written); plan Technical Context, Settling row SPEC-1-04, Design 6 (`docs/ci.md` Performance budgets row corrected to measured time and 27 plants); quickstart step 4 |
| PLAN-CORRECTNESS-1-001 | fixed | research R-01 results rows (round 1 probe), R-02 separator-tolerant, case-insensitive environment matcher; spec route table R9 / R10; contract token list; workflow-env-block unit case (PLAN-SECURITY-1-003) in plan § Source Code via R-02 |
| PLAN-CORRECTNESS-1-003 | fixed | plan Design 6, phase 3, § Source Code (`scripts/hygiene/hygiene.test.mjs`: four patterns appended, assembled from parts, overlay assertions, same commit as plant.json); research R-04 "Plant descriptor test" |
| PLAN-CORRECTNESS-1-004 | fixed | research R-04 table names overlays only and defers patterns to the contract; plan Design 6 names the contract |
| PLAN-DOCS-HYGIENE-1-002 | decided: (a) | spec FR-010, US4 Independent Test and scenario 2; plan Design 7, § Source Code (spec 003 spec.md, data-model.md, contracts/cli.md); quickstart step 5 |
| PLAN-DOCS-HYGIENE-1-003 | fixed | quickstart step 4 (`node scripts/gate-proof.mjs`, `docs/ci.md` § Architecture and § Running the gates locally); contract first line (cli.md § `scripts/check-hygiene.mjs` (existing; new rule)) |
| PLAN-FRESH-1-001 | fixed | spec route table R2, US1 text and scenario 4, Edge Cases, FR-001; research R-01 (method: Node resolution; results row), R-05; plan Design 1; data-model tracked-pnpmfile group; contract FR-001 row; quickstart step 1 (red cases `.pnpmfile.cjs/index.js`, `.pnpmfile.cjs.js`, `.PNPMFILE.CJS`) |
| PLAN-SECURITY-1-001 | fixed | spec FR-013, US4 scenario 3, SC-002; research R-01 "Gate exposure", R-04 Safety (P1 is a self-deleting tamper plant), R-06 (node-first gate command, residual for other gate jobs); plan Summary, Constitution Check (VII, Quality gates), Design 8, phase 2, § Source Code (ci.yml, plant.json ciCommand, hygiene.test.mjs command-order assertion, docs/ci.md), Risks; data-model § Hygiene plant; quickstart steps 2 and 3 (real gate command) |
| PLAN-SECURITY-1-002 | decided: (a) | spec Amended line, route table R14, US3 text and scenario 7, FR-003, FR-006, SC-001, Assumptions; research R-01 (method, results rows), R-02 (R14 matchers); contract R14 rows and tokens; data-model groups; plan Summary, Design 3, 4 |
