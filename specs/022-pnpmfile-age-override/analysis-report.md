---
analyzed_at: 2026-12-27T23:45:44Z
input_digest: sha256:e1c6c9ce9edd5b0e431038ffbbdd4a4632e29ea1bbb18aa09383de6908e528da
critical: 0
high: 2
medium: 0
low: 1
coverage: 100
---

## Specification Analysis Report

Feature: `specs/022-pnpmfile-age-override` (spec.md, plan.md, tasks.md, data-model.md, research.md,
contracts/hygiene-findings.md, quickstart.md), checked against `.specify/memory/constitution.md`. This run follows
the analysis C3 amendment (commit 3d57136: R11 is matched anywhere in the scanned text, R12 takes `npm config set`,
and the lows I3, U2 and I2 are folded in) and the T016/T017 rework (red b3eeb3f, green b08b32b). It was run at HEAD
cf260aa. `.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hook, so no hook ran.

The amendment is consistent across the artifacts. The spec R11/R12 rows, the amendment note, D2, US3 scenario 10,
FR-003, SC-001, Out of scope and Assumptions, contract R11/R12 and its amendment note, research R-02, plan Summary
and Design 3, data-model, quickstart step 1 and tasks T016/T017 all state the same rule. `pnpmfile=` /
`global-pnpmfile=` in any spelling, anywhere in a scanned line or script, is R11. `npm config set` in every R12 form
is R12. `ignore-pnpmfile=` gives no finding. At cf260aa, `node --test scripts/supply-chain/workspace.test.mjs` passes
(41 of 41) and `node scripts/check-hygiene.mjs` exits 0, so FR-011 holds.

Earlier findings now resolved:

- C3: R11 and R12 widened, and the code agrees. A probe of `checkAgeOverrides` returns one finding each for
  `run: npm config set pnpmfile x` and `run: npm c set pnpmfile x`.
- I3: contract R12 now defines `[flags]` after `set` (contracts/hygiene-findings.md:L36-40), and so does research
  R-02 (L81-83).
- U2: plan Risks now cite #139 (plan.md:L206-208).
- I2: plan Design 10 and T012 now use `.pnpmfile.*` (plan.md:L142-147, tasks.md:L179-181). A small case residue is
  left over (I4).

New in this run: C4, C5 and I4. The probes ran against the bundled pnpm 11.18.0 in a scratch project with
`HOME` pointed at an empty scratch directory and `XDG_CONFIG_HOME` empty. The hook writes a marker file when it is
loaded, as in research R-01. They cover the code at cf260aa, and npm 10.9.9 for the `npm` forms.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C4 | Coverage | HIGH | spec.md:L89 (R12), L247-261 (FR-003); contracts/hygiene-findings.md:L32-48; research.md:L78-88; tasks.md:L93-110 (T016, T017) | pnpm 11.18.0 has a top-level alias `pnpm set` for `pnpm config set`: `pnpm help set` prints the `pnpm config set` usage. R12 needs the word `config` or `c` before `set`, so the alias is not matched. In the probe, `pnpm set --location project pnpmfile hook.cjs` wrote `pnpmfile: hook.cjs` into `pnpm-workspace.yaml`, and the next `pnpm run x` loaded the hook. `pnpm config set --location project pnpmfile hook.cjs` gives the same write and load, and it is refused. `checkAgeOverrides` at cf260aa returns 0 findings for `run: pnpm set --location project pnpmfile hook.cjs` and for `run: pnpm set --location project global-pnpmfile x`. It returns 1 for `run: pnpm config set --location project pnpmfile y`. So a CI step can write R3 at run time, and no route catches it. (The `pnpmfile=hook.cjs` form is caught by R11.) `npm set` is npm's alias for `npm config set` and is not matched either. npm 10.9.9 refuses both `npm config set pnpmfile …` and `npm set pnpmfile …` with "`pnpmfile` is not a valid npm option", so the npm forms do not load a hook today. That answers the open "not probed" point at research.md:L85. | Operator decision, then a spec amendment, the same way as C3. Option 1: R12 also accepts `set` directly after the program and its global options (`pnpm\|npm [global options] set [flags] <key>`). Update the spec R12 row, FR-003, SC-001 if it is to be shown, contract R12 with its match list, research R-02 and quickstart step 1. Add red cases (`pnpm set --location project pnpmfile y`, `npm set pnpmfile y`, and the negative case `pnpm set registry y`) in `scripts/supply-chain/workspace.test.mjs`, then change `r12Matches` in `scripts/supply-chain/workspace.mjs`. Option 2: record the alias as accepted residual risk in Out of scope, with the reason. |
| C5 | Coverage | HIGH | spec.md:L88 (R11 "any spelling"), L164-165 (US3 scenario 3), L247-254 (FR-003); contracts/hygiene-findings.md:L24-31; research.md:L89-94 | The R11 matcher needs the bare key followed by optional spaces and `=`. pnpm's ini reader also takes a quoted key and an array key. In the probe, a project `.npmrc` holding `"pnpmfile"=hook.cjs`, `'pnpmfile' = hook.cjs` or `pnpmfile[]=hook.cjs` loaded the hook under `pnpm run x`. `checkAgeOverrides` at cf260aa returns no finding for any of the three in an `.npmrc`, or for `run: echo '"pnpmfile"=x' >> ~/.npmrc` and `run: echo "pnpmfile[]=x" >> ~/.npmrc` in a workflow. A tracked `.npmrc` can therefore load a hook and lower the floor, and the rule reports nothing. That is the L1-01 outcome, and FR-003 / SC-001 claim to close it for R11. The gap is older than the C3 amendment: the start-of-line `.npmrc` matcher also missed it. Probed as not loaded (refused anyway, harmless): `PNPMFILE=`, `globalPnpmfile=`, `global.pnpmfile=`. | Operator decision, then a spec amendment. Option 1: R11 also matches the key inside single or double quotes, and the key followed by `[]`, before optional spaces and `=`. Update the spec R11 row, FR-003, contract R11 with its match list, research R-02 and quickstart step 1. Add red cases (the three `.npmrc` forms and the two workflow `echo` forms) in `workspace.test.mjs`, then change `R11_KEY` in `workspace.mjs`. Option 2: record the forms as accepted residual risk in Out of scope. Since a tracked `.npmrc` is involved, Option 1 is the natural reading of FR-003. |
| I4 | Inconsistency | LOW | plan.md:L142-147 (Design 10); tasks.md:L173-181 (T011, T012); spec.md:L240-243 (FR-001) | Design 10 says `.pnpmfile.*` makes routing use "the same definition of a pnpmfile as FR-001". FR-001 is any case. `suggestAreas` in `tooling/speckit/bin/review-plan.mjs` builds a case-sensitive RegExp, so `.PNPMFILE.CJS` is not routed to security. Design 10 already names the other exception (files under `.pnpmfile.cjs/`), and that path fails hygiene too, so nothing can land. Only the wording is off. | In Design 10, add the upper-case forms to the exception sentence next to `.pnpmfile.cjs/index.js`, or drop "the same definition". |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 (tracked pnpmfile paths, R1/R2) | Yes | T001, T002, T004, T005 | Node-resolution forms and case in T001; fixture paths in T002 |
| FR-002 (workspace keys, any value, nested workspaces) | Yes | T001, T002, T004, T005 | Nested and not-YAML cases in T002 |
| FR-003 (scanned-text routes R6-R14) | Yes | T001, T004, T016, T017 | C3 amendment cases are in T016 and the code change in T017 (b3eeb3f, b08b32b). Gaps in the route forms: C4 (`pnpm set`), C5 (quoted / array R11 keys) |
| FR-004 (`--ignore-pnpmfile` no finding) | Yes | T001, T002, T016 | `ignore-pnpmfile=true` in a workflow and a script (T016) |
| FR-005 (comments do not count) | Yes | T001, T016 | `# pnpmfile=x` YAML comment (T016) |
| FR-006 (file, line, distinguishable message) | Yes | T001, T004, T016 | data-model constraints cited in T004 and T016 |
| FR-007 (no allowance) | Yes | T002, T004 | Exceptions-file entry and environment variable cases |
| FR-008 (test-first) | Yes | T003, T007, T009, T011, T016 | T016 is a red commit alone, run with `red.sh 1 fix-4` (cf260aa records the evidence) |
| FR-009 (one plant per route group) | Yes | T009, T010 | P1-P4 |
| FR-010 (spec 003 and docs/ci.md amended) | Yes | T013, T014 | |
| FR-011 (today's tree passes, no finding changes) | Yes | T002, T006, T015, T017 | `node scripts/check-hygiene.mjs` exits 0 at cf260aa |
| FR-012 (research recorded against bundled pnpm) | Yes | T001 | research.md R-01; pin tripwire in T001 |
| FR-013 (gate checks before any pnpm command) | Yes | T007, T008, T010 | P1 self-deleting hook is the tamper proof |
| SC-001 (14 of 14 routes in tests) | Yes | T001, T002, T006, T016 | R11 by `.npmrc` key and workflow write, R12 by `pnpm config set` and `npm config set` (T016) |
| SC-002 (L1-01 reproduction fails with gate command) | Yes | T002, T010 | |
| SC-003 (zero findings today, ignore forms, comments) | Yes | T001, T006, T016 | |
| SC-004 (plants fail with pattern; leg time bounded) | Yes | T010, T014 | 23 existing + 4 = 27 plants |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Age-override finding.line` (0 when unknown) | data-model.md:L28-29 | T004, T016 | Cited in T004 (tasks.md:L76) and T016 (L94-95, "`line` where known"). Consistent. |
| `Age-override finding.message` (no setting value) | data-model.md:L28-29 | T004, T016 | Cited in T004 (tasks.md:L76-77) and T016 (L95, "matched token only, never the value"). Consistent. |
| `Hygiene plant.ciCommand` (node-first command, every plant) | data-model.md:L33-37 | T008, T010 | Cited in T008 (tasks.md:L133) and T010 (L158). T008's command is the same as data-model.md:L37. Consistent. |
| `Hygiene plant.expectFailPattern` (no line number) | data-model.md:L38 | T010 | Cited in T010 (tasks.md:L157-158) with "no line numbers". Consistent. |
| Hook route (groups) | data-model.md:L5-22 | T001, T004, T005 | A grouping table with no field constraints, so this check does not apply. The C3 note (L20-22) matches the amendment. |

**Constitution Alignment Issues:** none.

- VII: no absolute paths. Fixtures sit in temp dirs made at run time, and findings never echo values. The probes
  above ran in a scratch directory outside the repository.
- VIII: the C3 rework went test-first. Red commit b3eeb3f came alone, before green b08b32b, and cf260aa records the
  red evidence.
- IX: the C3 decision is the operator's answer (a), relayed by the orchestrator. Agents never merge.
- X: every commit task uses `git commit -s` and a conventional subject.

C4 and C5 do not lower a standard without approval. They are gaps in the route forms, and the spec says such a gap
is closed by a spec amendment (spec.md:L333-337).

**Unmapped Tasks:** none. T003, T006 and T015 are the commit-and-verify steps for their phases' mapped tasks. T016
and T017 map to FR-003 and SC-001.

**Metrics:**

- Total Requirements: 17 (FR-001 to FR-013, SC-001 to SC-004)
- Total Tasks: 17 (T001 to T017)
- Coverage %: 100 (17 of 17 requirements with at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL issue. Two HIGH findings need an operator decision before phase 2 builds on the route list:
  - C4: the `pnpm set` alias writes a workspace `pnpmfile` key at run time, and the rule misses it.
  - C5: a quoted or `[]` `pnpmfile` key in an `.npmrc` loads a hook, and the rule misses it.
- For each finding, either amend the spec, contract, research and quickstart and add red cases in
  `scripts/supply-chain/workspace.test.mjs` before changing `scripts/supply-chain/workspace.mjs` (new T018/T019 in
  the style of T016/T017), or record the form as accepted residual risk in spec Out of scope. Re-run
  `/speckit-squad-analyze` afterwards.
- Optional LOW: fix the Design 10 wording on case (I4).
