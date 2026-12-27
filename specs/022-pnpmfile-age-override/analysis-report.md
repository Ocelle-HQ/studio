---
analyzed_at: 2026-12-27T23:09:51Z
input_digest: sha256:ab85bc737df74c888d3d6dec55a5c644fecf5b794d6583ae8ba18de918aba7db
critical: 0
high: 1
medium: 0
low: 3
coverage: 100
---

## Specification Analysis Report

Feature: `specs/022-pnpmfile-age-override` (spec.md, plan.md, tasks.md, data-model.md, research.md,
contracts/hygiene-findings.md, quickstart.md), checked against `.specify/memory/constitution.md`. This run follows the
phase 1 gate amendment (commit 5051470: the R13 `rm` exemption is dropped and R12 is widened). It was run at HEAD 37ac743,
after the phase 1 review fix commits 4a1f761 and 944549a. `.specify/extensions.yml` registers no `before_analyze` or
`after_analyze` hook, so no hook ran.

The amendment is consistent across the artifacts. Spec R12/R13 rows, FR-003, US3 scenario 9, SC-001, Edge Cases, Out of
scope and Assumptions, contract R12/R13 and the Rules, research R-02, plan Summary/Constraints/Design 3, data-model
and quickstart step 1 all state the same rule: every literal `.pnpmfile.` path is a finding, `rm` included, and R12
matches options before `config`, options between `config` and `set`, `pnpm c`, and quoted option values. No artifact still
describes an `rm` exemption as current. A probe of `checkAgeOverrides` at 37ac743 agrees: `rm -f .pnpmfile.cjs` and
`echo hi>.pnpmfile.cjs` each give one finding, and `cp a x.pnpmfile.cjs` gives none (the segment does not start with
`.pnpmfile.`). `node scripts/check-hygiene.mjs` exits 0 on today's tree, so FR-011 and the Assumption at spec.md:L320-321 hold.

Carried over from the previous analysis: U2 and I2 (still open, unchanged). New in this run: C3 and I3.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C3 | Coverage | HIGH | spec.md:L79 (R11), L80 (R12), L81 (R13), L234-246 (FR-003), L298-301 (Out of scope, D2); research.md:L28-29, L55, L86; contracts/hygiene-findings.md:L24, L35-41 | No route covers a script or step that writes `pnpmfile=` / `global-pnpmfile=` into a user config file that pnpm reads (`$HOME/.npmrc`, `$HOME/.config/pnpm/rc`) at run time. Research R-01 shows pnpm loads a hook from both files (L29, L55). R11 matches the key only in a tracked `.npmrc`, though (L86). R12 matches only `pnpm config set`. R13 covers run-time writes of workspace keys and default pnpmfiles, but not rc keys. A probe of `checkAgeOverrides` at 37ac743 on workflow lines `run: echo "pnpmfile=tools/hook.cjs" >> ~/.npmrc && pnpm install` and `run: printf "global-pnpmfile=x\n" > "$HOME/.npmrc"` returned no finding. `npm config set pnpmfile tools/hook.cjs` also returned none; whether npm accepts that key was not probed. The spec is not consistent with itself here. R12 refuses `pnpm config set` because it "writes R11 or a user config" (L80), so a user config written by a CI step counts as in scope. D2 (L298-301) excludes a user's own config on "a contributor's machine", which does not obviously cover a tracked workflow step writing that config in CI. | Operator decision, then a spec amendment. Option 1: add the form to R13 (for example, a `pnpmfile` / `global-pnpmfile` key, in any spelling, followed by `=` anywhere in the scanned text, not only in `.npmrc`), then update FR-003, SC-001, the contract R13 tokens and research R-02, and add red cases in `workspace.test.mjs` first. Option 2: record it as accepted residual risk in Out of scope with the reason. |
| I3 | Inconsistency | LOW | contracts/hygiene-findings.md:L25-34; research.md:L78-85 | Contract R12 defines the value rule for global options and config options (one value word, unquoted or quoted). It leaves `[flags]` between `set` and the key undefined. The code at 37ac743 accepts a value there: `pnpm config set --location project pnpmfile x` gives a finding. So the contract is looser than the code it describes, and phase 4 docs take their wording from the contract. | State in contract R12 and research R-02 that the flags after `set` follow the same option and value rule as the config options, and add `pnpm config set --location project pnpmfile y` to the listed matches. |
| U2 | Underspecification | LOW | tasks.md:L107-108 (T008), L160 (T014), L180-181; plan.md:L191-193 (Risks) | Tasks cite issue #139 for the other jobs' `pnpm install` residual. Spec, plan, research and quickstart describe that residual without an issue number, so the docs and commit body point at an id that no design artifact records. | Record #139 in the "Hooks in other gate jobs" bullet of plan.md Risks, or drop the number from T008 and T014. |
| I2 | Inconsistency | LOW | spec.md:L227-230 (FR-001); plan.md:L130-134 (Design 10); tasks.md:L152-153 (T012); `tooling/speckit/governance/classes.json`:L118 | FR-001 defines a pnpmfile as any path segment starting `.pnpmfile.` (any case; `.pnpmfile.cjs.js`, `.pnpmfile.cjs/index.js`). The security review-routing patterns gain only `.pnpmfile.mjs`, next to the existing `.pnpmfile.cjs`. The Node-resolution forms fail hygiene anyway, so none of them can land, but the two definitions of "a pnpmfile" drift apart. | Either note in plan Design 10 that routing covers only the default names because the other forms fail hygiene, or add a glob such as `.pnpmfile.*` if the pattern syntax allows it. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 (tracked pnpmfile paths, R1/R2) | Yes | T001, T002, T004, T005 | Node-resolution forms and case in T001; fixture paths in T002 |
| FR-002 (workspace keys, any value, nested workspaces) | Yes | T001, T002, T004, T005 | Nested and not-YAML cases in T002 |
| FR-003 (scanned-text routes R6-R14) | Yes | T001, T004 | T001 amended: `rm -f .pnpmfile.cjs` is a finding and the widened R12 forms are findings. The rework went through the phase 1 review fix (tasks.md:L32-39; commits 4a1f761, 944549a). Gap in the route list: C3 |
| FR-004 (`--ignore-pnpmfile` no finding) | Yes | T001, T002 | |
| FR-005 (comments do not count) | Yes | T001 | |
| FR-006 (file, line, distinguishable message) | Yes | T001, T004 | Messages per contract; data-model constraints cited in T004 |
| FR-007 (no allowance) | Yes | T002, T004 | Exceptions-file entry and environment variable cases |
| FR-008 (test-first) | Yes | T003, T007, T009, T011 | A red commit, then `base.sh` / `red.sh`, per phase |
| FR-009 (one plant per route group) | Yes | T009, T010 | P1-P4; P3's `.pnpmfile-plant.cjs` still does not match the R13 path form |
| FR-010 (spec 003 and docs/ci.md amended) | Yes | T013, T014 | |
| FR-011 (today's tree passes, no finding changes) | Yes | T002, T006, T015 | `node scripts/check-hygiene.mjs` exit 0 at 37ac743 |
| FR-012 (research recorded against bundled pnpm) | Yes | T001 | research.md R-01; pin tripwire in T001 |
| FR-013 (gate checks before any pnpm command) | Yes | T007, T008, T010 | P1 self-deleting hook is the tamper proof |
| SC-001 (14 of 14 routes in tests) | Yes | T001, T002, T006 | Includes R13 by `cp`, a redirect and `rm -f .pnpmfile.cjs` |
| SC-002 (L1-01 reproduction fails with gate command) | Yes | T002, T010 | |
| SC-003 (zero findings today, ignore forms, comments) | Yes | T001, T006 | |
| SC-004 (plants fail with pattern; leg time bounded) | Yes | T010, T014 | 23 existing + 4 = 27 plants |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Age-override finding.line` (0 when unknown) | data-model.md:L24-26 | T004 | Cited in T004 (tasks.md:L76) with "0 when unknown". Consistent. |
| `Age-override finding.message` (no setting value) | data-model.md:L24-26 | T004 | Cited in T004 (tasks.md:L76-77): matched token only, never a value. Consistent. |
| `Hygiene plant.ciCommand` (node-first command, every plant) | data-model.md:L30-34 | T008, T010 | Cited in T008 (tasks.md:L106) and T010 (L131); T008's command is the same as data-model.md:L34. Consistent. |
| `Hygiene plant.expectFailPattern` (no line number) | data-model.md:L35 | T010 | Cited in T010 (tasks.md:L130) with "no line numbers". Consistent. |
| Hook route (groups) | data-model.md:L5-19 | T001, T004, T005 | A grouping table with no field constraints, so this check does not apply. The R13 default-pnpmfile note (L16-18) matches the amendment. |

**Constitution Alignment Issues:** none. VII: no absolute paths, fixtures in temp dirs made at run time, and findings
never echo values. VIII: each phase has a red commit alone, `base.sh` then `red.sh`, and the phase 1 rework went
test-first (4a1f761 before 944549a). IX: operator decisions are cited through the gate rows and the orchestrator relay,
and agents never merge. X: every commit task uses `git commit -s` and a conventional subject. C3 does not lower a
standard without approval. It is a gap in the route list, and the spec itself says such a gap is closed by a spec
amendment (spec.md:L315-319).

**Unmapped Tasks:** none. T003, T006 and T015 are the commit-and-verify steps for their phases' mapped tasks.

**Metrics:**

- Total Requirements: 17 (FR-001 to FR-013, SC-001 to SC-004)
- Total Tasks: 15
- Coverage %: 100 (17 of 17 requirements with at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL issue. One HIGH (C3) needs an operator decision before phase 2 builds on the route list. Either amend
  the spec (R13, FR-003, SC-001, the contract R13 tokens, research R-02) and add red cases in
  `scripts/supply-chain/workspace.test.mjs`, then fix `scripts/supply-chain/workspace.mjs`, or record the form as
  accepted residual risk in spec Out of scope. Either way, re-run `/speckit-squad-analyze` afterwards.
- Optional LOW improvements: define `set [flags]` in contract R12 (I3); record #139 in plan.md Risks (U2); explain in
  plan Design 10 why routing covers only the default names, or widen the pattern (I2).
