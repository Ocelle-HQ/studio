---
check: 2
verdict: clean
input_digest: sha256:b2ed96d767f327028a6fac95e786b9e8900c1369e63d013f33d61d08ddcec5f4
---

# Spec check 2

Inputs read: `spec.md`, `checklists/requirements.md`, `.specify/memory/constitution.md`, `reviews/spec/check-1.md`,
`reviews/spec/check-1-fixes.md`. Facts checked against the tree: `parseArgs` and `main` in `scripts/check-hygiene.mjs`
(CLI modes, unknown argument thrown and turned into exit 2, stderr written only on fail closed, `userInfo()`,
`HYGIENE_FORBIDDEN_NAMES`, `HYGIENE_PRIVATE_REPOS`, `git ls-files -co --exclude-standard`); the 29 entries in
`gates/plants/hygiene/plant.json`; the `test:scripts` and `test:story-flow` scripts in `package.json`; the `index.js`
entry points in `scripts/hygiene`, `scripts/gate-proof`, `scripts/supply-chain` and `scripts/vendor`.

Earlier checks: check 1's blocking findings are fixed as the fix note says. SPEC-1-01: FR-001 (l.188-192) now
protects tests that exist at the baseline revision and allows new tests, and SC-006 (l.286-290) lists the protected
items. SPEC-1-02: FR-013 (l.236-241) requires exactly one run per new test file, through the `package.json` list
under `tooling/speckit/test/` and through the directory's `index.js` elsewhere, and US2 AS-6 checks it. The operator
answers are in the spec: SPEC-1-03 in SC-001 and SC-003 (l.274-281) and the Assumptions (l.300-303), SPEC-1-04 in
SC-007 (l.291-293), FR-015 and US2 AS-5. The notes SPEC-1-05 and SPEC-1-07 are resolved in FR-004, FR-012, US2 AS-2
and SC-005. SPEC-1-06 is left to the plan, as asked.

No ambiguity, testability, story, coverage, constitution or scope problem blocks planning. Four notes for the plan:

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-2-01 | note | spec.md SC-007 (l.291-293), FR-015 (l.246-249), US2 AS-5 (l.124-126) | SC-007 allows a 5 % tolerance but does not say how many runs make up each figure. SC-001 and FR-009 ask for the median of at least 5 runs. A single run of the local pooled leg (about 30 runs over 4 workers) can easily vary by more than 5 %. The comparison could then fail or pass on noise. | The plan fixes the number of runs per figure (for example the median of at least 3, phase 1 and phase 2 heads measured back to back) and records every run. |
| SPEC-2-02 | note | spec.md FR-003 (l.196-197), FR-005 (l.209-210) | Phase 1 must keep the output identical, so the fixture equivalence tests (FR-004, FR-008) already pass against the baseline scanner. It is unclear what failing test comes before the performance change. Possible answers are a CPU budget test, tests for the new equivalence tooling itself, or a recorded exemption. | The plan names the red test for each phase 1 change, or records the exemption with its reason, so the TDD check can judge it. |
| SPEC-2-03 | note | spec.md FR-008 (l.217-219), SC-007 (l.291-293), Background (l.37-42) | The fixture-level equivalence tests run in `test:scripts`. Under FR-013 they are in or next to `scripts/hygiene`, so they run inside the hygiene `ciCommand`, twice per leg (clean run and `plant-hygiene-node-test`), and lengthen the run that sets the critical path. SC-007 bounds phase 2 against phase 1, but nothing bounds phase 1's addition to `test:scripts` against the baseline. SC-003 only catches it at the end. | The plan keeps the fixture tests cheap and records `test:scripts` wall time at the baseline and at the phase 1 head, so the operator can see the cost before phase 2. |
| SPEC-2-04 | note | spec.md Terms "Scan environment" (l.59-60), FR-005 (l.209-210) | The default scan lists files with `git ls-files -co --exclude-standard`. Which untracked files it scans therefore also depends on git's exclude configuration (`.git/info/exclude`, `core.excludesFile`). That input is not part of the defined scan environment. If the new scanner lists files another way, its output could differ from the baseline's on such a machine while the equivalence check passes. | The plan keeps file listing through git, or adds git's exclude configuration to the scan environment and the fixtures. |
