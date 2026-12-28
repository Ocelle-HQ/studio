---
analyzed_at: 2026-12-28T01:01:30Z
input_digest: sha256:e266371d0011a476f8cbabb580d805e82541e3042265d5c132127deb1c62f502
critical: 0
high: 0
medium: 1
low: 4
coverage: 100
---

## Specification Analysis Report

Feature: `specs/022-pnpmfile-age-override` (spec.md, plan.md, tasks.md, data-model.md, research.md,
contracts/hygiene-findings.md, quickstart.md), checked against `.specify/memory/constitution.md`. This run comes after
the analysis C6/C7 amendment (2fc4186), the spec re-approval (fbae1b2), the operator Q1/Q2 fold-in (b61e24e), the Q3
fold-in (4669604) and T019 (red c9a9842, green 23443ee, red evidence 6cff874). It was run at HEAD 6cff874.
`.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hook, so no hook ran.

The amendments agree across the artifacts. The spec amendment notes, US3 scenarios 5, 12 and 13, Edge Cases, FR-003,
FR-005, FR-006, SC-001, SC-003, Out of scope and Assumptions, plan Summary, Technical Context, Design 3, 6 and 7 and
Risks, research R-02, the contract's "Decoded YAML" section and its C6/C7, Q1/Q2 and Q3 notes, data-model,
quickstart step 1, and tasks T013 and T019 all state the same rules:

- Only `*.yml` / `*.yaml` workflow and action files are decoded as YAML. Only those files can give the "is not YAML"
  finding.
- Every other file under `.github/actions/` is scanned on its raw lines, and every line counts.
- Shell quoting is accepted residual risk (#153).

The code at 23443ee does what the contract says: `decodedYamlLines`, the `WORKFLOW_FILE` / `ACTION_YAML_FILE` /
`ACTION_FILE` branches, `yamlCode` removed, and findings with the same file, line and message kept once. At 6cff874:

- `node --test scripts/supply-chain/workspace.test.mjs scripts/hygiene/security-age-exception.test.mjs
  scripts/hygiene/hygiene.test.mjs` passes (158 of 158).
- `node scripts/check-hygiene.mjs` reports 0 findings, so FR-011 holds.
- `git ls-files` shows that the only tracked workflow and action files are three `*.yml` files.

Earlier findings now resolved:

- C6: a `#` inside a quoted or block scalar is content. The three C6 probe forms and `echo ok # pnpmfile` in a
  `run: |` block are T019 cases.
- C7: `\x66`, `\u0070`, escaped line breaks and an escaped env key are decoded before matching (T019 cases).

The probes ran `checkAgeOverrides` at 23443ee in a scratch directory outside the repository. They confirmed:

- An anchored literal block reports its finding on the right line, and so does a literal block with a header comment
  and a blank first line.
- A YAML stream with several documents gives the "is not YAML" finding.
- A flow-mapping key with escapes is decoded.
- `!!str`, unknown-tag and `!!int` double-quoted scalars are decoded.

They also turned up the forms in U1 and U2 below.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U1 | Underspecification | MEDIUM | spec.md:L457-469 (Out of scope: computed code, shell quoting), L340-341 (Edge Cases); research.md R-02 "File types and shell quoting"; plan.md:L271-273 (Risks, textual limit) | GitHub decodes one more layer in a workflow file before the shell runs it: expressions (`${{ … }}`) in `run` and `env` values. No artifact names this layer. In the probe, `- run: pnpm install --pnpm${{ '' }}file tools/hook.cjs` and `- run: H${{ '' }}OME=tools/cfg pnpm i` each returned `[]`. GitHub would substitute the empty string, so the step runs `--pnpmfile` and `HOME=`. Out of scope excludes "a route name assembled by computed code at run time" and shell quoting (operator Q2 (a), #153). GitHub's expression evaluation probably falls under "computed code at run time", but the text does not say so. It is static workflow text, the same kind of text the C7 reasoning brought inside FR-003 for YAML escapes. | Operator classification, recorded in the spec. Option 1: name GitHub expressions in Out of scope next to computed code and shell quoting, as accepted residual risk, and add the form to #153. Option 2: refuse it. For example, treat any `${{` in a decoded line that also holds a fragment of a route word as a finding. This needs a spec amendment and red cases, as with T019. |
| U2 | Underspecification | LOW | spec.md:L340-341 (Edge Cases), L465-469 (Out of scope: shell quoting) | Two forms give no finding: a shell line continuation inside a word in a `run: \|` block (`pnpm install --pnpm\` then `file tools/hook.cjs` on the next line), and the same in a `package.json` script (`"pnpm install --pnpm\\\nfile x"`). In the probe, `checkAgeOverrides` returned `[]` for both, and `bash` turned the first into `--pnpmfile`. POSIX counts backslash-newline as quoting, so this falls under the operator's Q2 (a) residual. The spec's examples (`''`, `""`, `$'…'`) do not show it. The YAML escaped line break is covered (C7), so a reader may think every escaped line break is covered. | Add backslash-newline line continuation to the Edge Cases and Out of scope examples of shell quoting, and to #153. No code change. |
| I1 | Inconsistency | LOW | plan.md:L153-161 (Design 3); tasks.md:L223-233 (T019 green); code `workflowFindings` in scripts/check-hygiene.mjs:L140-158 | The T019 green commit also changed `workflowFindings`. A workflow or composite action that `yaml` rejects (`YAMLParseError`) is now skipped by the workflow-trigger, gate-structure and composite-action rules, which used to throw and fail closed. The skip is needed so that the "is not YAML" finding prints, and the run still exits 1 on that finding. Plan Design 3 and T019 step 2 describe only "pass the loaded `yaml` module". The change is recorded only in the 23443ee commit body. The skipped set is a subset of the decoded set (`.github/workflows/[^/]+\.ya?ml`, `.github/actions/[^/]+/action\.ya?ml`), so no file escapes both rules. | Add one sentence to plan Design 3 (and optionally the contract's Parse bullet): the other workflow rules skip a file the YAML parser rejects, and the "is not YAML" finding fails the run in their place. |
| I2 | Inconsistency | LOW | contracts/hygiene-findings.md:L54 (Pnpmfile mention: "for a workflow or action, a decoded line"); data-model.md:L48 ("In a workflow or action file `line` comes from the YAML node range") | Terminology drift since Q1 (a): two sentences still say "workflow or action" without the `*.yml` / `*.yaml` qualifier. Since Q1 (a), a non-YAML file under `.github/actions/` is scanned on its raw lines. The data-model fixes this in its next sentence. The contract's "Decoded YAML" section and Rules give the qualifier. | Add "`*.yml` / `*.yaml`" to both sentences, as FR-005 and FR-006 do. |
| I3 | Inconsistency | LOW | spec.md:L354-355 (FR-003 lists `.github/workflows/*`); contracts/hygiene-findings.md:L24-26; code `WORKFLOW_FILE` in scripts/supply-chain/workspace.mjs:L181 | FR-003 lists `.github/workflows/*` as a scanned place. The contract and the code scan only `.github/workflows/*.yml` / `*.yaml`, as the rule has since spec 003. A non-YAML file there is not scanned at all: in the probe, `.github/workflows/x.sh` holding `pnpm install --pnpmfile x` returned `[]`. A non-YAML file under `.github/actions/` is scanned on its raw lines (Q1 (a)). This is older than this mission, and the same is true of any helper script outside the scanned places (Out of scope: "Changing which places the age-override check scans"). The wording still disagrees, and a reader may expect such a file under workflows to get the raw-text scan, like its counterpart under actions. | Write `.github/workflows/*.yml` / `*.yaml` in FR-003, or say there that other files under `.github/workflows/` are not scanned (GitHub does not run them). |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 (tracked pnpmfile paths, R1/R2) | Yes | T001, T002, T004, T005 | |
| FR-002 (workspace keys, any value, nested workspaces) | Yes | T001, T002, T004, T005 | |
| FR-003 (pnpmfile mention, R13 `configDependencies` / bare `--config`, R14; decoded YAML; raw-text non-YAML action files) | Yes | T001, T004, T016, T017, T018, T019 | Decoded YAML and the Q1 (a) raw-text cases are in T019. GitHub expressions: U1. `.github/workflows/*` wording: I3 |
| FR-004 (four ignore forms, no finding) | Yes | T001, T002, T016, T018 | |
| FR-005 (comments: YAML comments as the parser defines them; `.npmrc` comment lines; none in other action files) | Yes | T001, T016, T018, T019 | The YAML comment and Q3 (a) no-comment-rule cases are in T019 |
| FR-006 (file, line, distinguishable message, matched token) | Yes | T001, T004, T016, T018, T019 | Node-range lines and literal block lines are in T019 |
| FR-007 (no allowance) | Yes | T002, T004 | |
| FR-008 (test-first) | Yes | T003, T007, T009, T011, T016, T018, T019 | T019 red commit c9a9842 stands alone. `red.sh 1 fix-6` and a local run with dependencies (8 failing, by assertion) are recorded in 6cff874 |
| FR-009 (one plant per route group) | Yes | T009, T010 | Design 6: P4's edit must keep ci.yml valid YAML |
| FR-010 (spec 003 and docs/ci.md amended) | Yes | T013, T014 | T013's note covers the FR-017 comment-rule change and the new signature |
| FR-011 (today's tree passes, no finding changes) | Yes | T002, T006, T015, T017, T018, T019 | `node scripts/check-hygiene.mjs` reports 0 findings at 6cff874 |
| FR-012 (research recorded against bundled pnpm) | Yes | T001 | |
| FR-013 (gate checks before any pnpm command) | Yes | T007, T008, T010 | |
| SC-001 (14 of 14 routes, C4/C5 forms, bare mention, ignore forms, C6/C7 forms, Q1/Q3 cases) | Yes | T001, T002, T006, T016, T018, T019 | |
| SC-002 (L1-01 reproduction fails with gate command) | Yes | T002, T010 | |
| SC-003 (zero findings today, ignore forms, comments) | Yes | T001, T006, T016, T018, T019 | |
| SC-004 (plants fail with pattern; leg time bounded) | Yes | T010, T014 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Age-override finding.line` (0 when unknown; from the YAML node range in `*.yml` / `*.yaml`; raw line in other action files) | data-model.md:L43-52 | T004, T016, T018, T019 | T019 (tasks.md:L187) cites data-model.md "Age-override finding" with "`line` from the node range". It also states the literal-block line and "is not YAML" line 0 rules, which match data-model.md:L48-51. Consistent. |
| `Age-override finding.message` (matched token only; mention token is the run of letters, digits, `-`, `_`, `.`) | data-model.md:L43-52 | T004, T016, T018, T019 | T019 (tasks.md:L187-188) cites it: "`message` holds the matched token only". Consistent. |
| `Hygiene plant.ciCommand` (node-first command, every plant) | data-model.md:L56-61 | T008, T010 | Consistent, unchanged since the last run. |
| `Hygiene plant.expectFailPattern` (no line number) | data-model.md:L61 | T010 | Consistent, unchanged. |
| Hook route (groups) | data-model.md:L5-39 | T001, T004, T005, T018, T019 | A grouping table with no field constraints, so this check does not apply. The C6/C7, Q1 and Q3 notes (L29-39) match the spec. |

**Constitution Alignment Issues:** none.

- VII: there are no absolute paths in the artifacts or in this report. The probes ran in a scratch directory outside
  the repository. Findings echo only the matched token.
- VIII: T019 went test-first. Red commit c9a9842 came alone, before green 23443ee. 6cff874 records `red.sh 1 fix-6`,
  plus a local run with dependencies for the #63 gap, as T019 step 1 asks.
- IX: decisions C6/C7 (a), Q1 (a), Q2 (a) and Q3 (a) are the operator's, relayed by the orchestrator and cited with
  the approvals row. Agents never merge.
- X: every commit task uses `git commit -s` and a conventional subject.

U1 does not lower a standard without approval. It is an unnamed form at the edge of an accepted residual, and it
needs the operator's classification. The spec says a newly found route form is closed by a spec amendment
(spec.md:L478-485).

**Unmapped Tasks:** none. T003, T006 and T015 are the commit-and-verify steps for their phases' mapped tasks. T016 to
T019 map to FR-003, FR-005, FR-006 and SC-001.

**Metrics:**

- Total Requirements: 17 (FR-001 to FR-013, SC-001 to SC-004)
- Total Tasks: 19 (T001 to T019)
- Coverage %: 100 (17 of 17 requirements with at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL or HIGH issue. Phase 2 (T007, T008) may proceed.
- U1 (MEDIUM): ask the operator whether GitHub expressions (`--pnpm${{ '' }}file`) are accepted residual risk. If so,
  name them in spec Out of scope and #153. Otherwise amend FR-003 and add red cases in
  `scripts/supply-chain/workspace.test.mjs` before changing `scripts/supply-chain/workspace.mjs`.
- LOW, optional, folded into the next spec or plan edit:
  - U2: name backslash-newline line continuation among the shell-quoting examples.
  - I1: record the `workflowFindings` skip in plan Design 3.
  - I2: add the `*.yml` / `*.yaml` qualifier to contract L54 and data-model L48.
  - I3: align FR-003's `.github/workflows/*` with the `*.yml` / `*.yaml` scope.
- Re-run `/speckit-squad-analyze` after any spec, plan or task edit.
