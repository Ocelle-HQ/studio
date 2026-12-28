---
analyzed_at: 2026-12-28T00:28:18Z
input_digest: sha256:7aedc39923fd3fc396a55359a448d1f6940c35754c63734c35e1b49571df2731
critical: 0
high: 2
medium: 0
low: 0
coverage: 100
---

## Specification Analysis Report

Feature: `specs/022-pnpmfile-age-override` (spec.md, plan.md, tasks.md, data-model.md, research.md,
contracts/hygiene-findings.md, quickstart.md), checked against `.specify/memory/constitution.md`. This run follows
the analysis C4/C5 amendment (fd11ffa: the pnpmfile mention rule, per operator C4/C5 decision (b)) and T018 (red
03641bd, green 0caaa1b, red evidence a95fd5e). It was run at HEAD a95fd5e. `.specify/extensions.yml` registers no
`before_analyze` or `after_analyze` hook, so no hook ran.

The amendment is consistent across the artifacts. The spec amendment note, the note under the route table, US3
scenarios 3, 4, 5, 9, 10 and 11, Edge Cases, FR-003, FR-004, SC-001, Out of scope and Assumptions, plan Summary,
Technical Context, Design 3 and Risks, research R-01 and R-02, contract "Pnpmfile mention" and its 2026-12-28 note,
data-model, quickstart step 1 and tasks T018 all state the same rule: in the scanned places, any occurrence of
`pnpmfile` in any case is a finding naming its token, except `ignore-pnpmfile`, `ignorePnpmfile`, `ignore_pnpmfile`
and `--ignore-pnpmfile` as written. R13's `configDependencies` and bare `--config` forms, R14, FR-001 and FR-002 stay
unchanged. At a95fd5e, `node --test scripts/supply-chain/workspace.test.mjs` passes (45 of 45),
`scripts/hygiene/security-age-exception.test.mjs` and `scripts/hygiene/hygiene.test.mjs` pass (104 of 104), and
`node scripts/check-hygiene.mjs` reports 0 findings, so FR-011 holds. `git grep -i pnpmfile` over `.github/workflows`,
`.github/actions` and `.npmrc` files finds nothing, as the Assumptions say.

Earlier findings now resolved:

- C4: `checkAgeOverrides` returns a finding for `pnpm set --location project pnpmfile y` and `npm set pnpmfile y` (T018
  cases).
- C5: the quoted and `[]` `.npmrc` keys and their workflow `echo` forms are findings (T018 cases).
- I4: plan Design 10 (plan.md:L154-160) and T012 (tasks.md:L220-224) now say upper- and mixed-case names are not
  routed.

New in this run: C6 and C7. Both come from one design point, older than this amendment. The rule scans the raw lines
of a workflow or action file, but GitHub runs the decoded YAML value. Where the two differ, a route that the shell
runs is not seen. The probes ran `checkAgeOverrides` at a95fd5e on a workflow in a scratch directory. The
repository's `yaml` package decoded the same file, and `bash -c` ran the decoded commands.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C6 | Coverage | HIGH | spec.md:L280-294 (FR-003), L298 (FR-005); contracts/hygiene-findings.md:L22-29; research.md:L77-79; plan.md:L118-127 (Design 3); code `yamlCode` in scripts/supply-chain/workspace.mjs:L67-78 | FR-005 exempts YAML `#` comments. The rule drops everything after a `#` that follows whitespace outside a quote it tracks on that one line, and the code applies that to every workflow and action line. But in a block scalar (`run: \|`) and in a quoted scalar, `#` is content, not a YAML comment. The quote tracking also ignores escapes. In the probe, three steps loaded a hook, and `checkAgeOverrides` returned `[]` for the file: (1) `- run: "echo \" #\"; pnpm install --pnpmfile tools/hook.cjs"` (YAML decodes `\"`, the code ends the quote there); (2) in a `run: \|` block, `echo x\ # ; echo "pnpmfile=tools/hook.cjs" >> ~/.npmrc` (bash prints `x #` and runs the write, because `\ ` keeps `#` inside a word); (3) in the same block, `echo "a\" #" && pnpm config set pnpmfile tools/hook.cjs`. The same blind spot hides age settings (spec 003 FR-017) and R14 `HOME=` in such lines. So a CI step can load a hook or lower the floor, and the rule reports nothing. The mention rule's closed set of exceptions (the four ignore forms) is defeated by an exception the spec never meant to include. | Operator decision, then a spec amendment, as for C4/C5. Option 1 (closes C6 and C7 together): scan workflows and actions as YAML. Parse each file with the `yaml` package that `check-hygiene.mjs` already uses, then run the matchers on every decoded key and scalar value, which holds no YAML comments. Take line numbers from the node ranges. A file that is not YAML is a finding (fail closed, as R-03 does for nested workspaces). This changes FR-005 for workflows and actions to "YAML comments as the YAML parser defines them". A `#` inside a block scalar then counts, including a shell comment such as `echo ok # pnpmfile`: one more harmless mention, in line with decision (b). Update FR-003, FR-005, Edge Cases, contract "Matched tokens" and Rules, research R-02, plan Design 3 and quickstart step 1. Add red cases (the three probe lines, plus a YAML comment that still gives no finding) in `workspace.test.mjs` before the code (a new T019 in the style of T018). Option 2: record the forms as accepted residual risk in Out of scope. |
| C7 | Coverage | HIGH | spec.md:L280-294 (FR-003), L362-364 (Out of scope); contracts/hygiene-findings.md:L22-29; research.md:L81-89 | YAML double-quoted scalars decode escapes before GitHub runs them, and the rule matches raw text. In the probe, `- run: "pnpm install --pnpm\x66ile tools/hook.cjs"`, `- run: "echo \u0070npmfile=tools/hook.cjs >> ~/.npmrc"`, a double-quoted `run` split by an escaped line break (`"pnpm install --pnpm\` then `file tools/hook.cjs"` on the next line), and the env key `"npm_config_pnpm\x66ile": tools/hook.cjs` all decode to `--pnpmfile`, `pnpmfile=` or `npm_config_pnpmfile` (R6, R11, R9). `checkAgeOverrides` returned `[]`. Out of scope excludes only "a route name assembled by computed code at run time". These forms are static text that the workflow's YAML loader decodes, not run-time code. So they fall inside FR-003, and the mention rule ("any later spelling is refused") does not hold for them. `package.json` scripts are not affected, because `JSON.parse` already decodes `\u` escapes. An `.npmrc` key `"\u0070npmfile"=hook.cjs` was probed against pnpm 11.18.0 and not loaded. | Same operator decision as C6. Option 1 of C6 (match on decoded YAML) closes it. Option 2: add YAML escapes and escaped line breaks to Out of scope next to the computed-code limit, with the reason. Red cases for option 1: the four probe forms. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 (tracked pnpmfile paths, R1/R2) | Yes | T001, T002, T004, T005 | Node-resolution forms and case in T001; fixture paths in T002 |
| FR-002 (workspace keys, any value, nested workspaces) | Yes | T001, T002, T004, T005 | Nested and not-YAML cases in T002 |
| FR-003 (pnpmfile mention, R13 `configDependencies` / bare `--config`, R14) | Yes | T001, T004, T016, T017, T018 | Mention rule in T018 (03641bd, 0caaa1b). Gaps in raw-line scanning of YAML: C6 (comment stripping), C7 (YAML escapes) |
| FR-004 (four ignore forms, no finding) | Yes | T001, T002, T016, T018 | All four forms and `npm_config_ignore_pnpmfile` in T018 |
| FR-005 (comments do not count) | Yes | T001, T016, T018 | YAML and `.npmrc` comment cases in T018. The YAML comment definition is C6 |
| FR-006 (file, line, distinguishable message, matched token) | Yes | T001, T004, T016, T018 | data-model constraints cited in T004, T016 and T018 |
| FR-007 (no allowance) | Yes | T002, T004 | Exceptions-file entry and environment variable cases |
| FR-008 (test-first) | Yes | T003, T007, T009, T011, T016, T018 | T018 red commit 03641bd alone, `red.sh 1 fix-5` recorded in a95fd5e |
| FR-009 (one plant per route group) | Yes | T009, T010 | P1-P4. Contract notes P3 now gives two findings, and its pattern still matches the first |
| FR-010 (spec 003 and docs/ci.md amended) | Yes | T013, T014 | |
| FR-011 (today's tree passes, no finding changes) | Yes | T002, T006, T015, T017, T018 | `node scripts/check-hygiene.mjs` reports 0 at a95fd5e |
| FR-012 (research recorded against bundled pnpm) | Yes | T001 | research.md R-01; pin tripwire in T001 |
| FR-013 (gate checks before any pnpm command) | Yes | T007, T008, T010 | P1 self-deleting hook is the tamper proof |
| SC-001 (14 of 14 routes, C4/C5 forms, bare mention, ignore forms) | Yes | T001, T002, T006, T016, T018 | |
| SC-002 (L1-01 reproduction fails with gate command) | Yes | T002, T010 | |
| SC-003 (zero findings today, ignore forms, comments) | Yes | T001, T006, T016, T018 | |
| SC-004 (plants fail with pattern; leg time bounded) | Yes | T010, T014 | 23 existing + 4 = 27 plants |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Age-override finding.line` (0 when unknown) | data-model.md:L34-37 | T004, T016, T018 | Cited in T004 (tasks.md:L76), T016 (L94-95) and T018 (L129, "`line` where known"). Consistent. |
| `Age-override finding.message` (matched token only; a mention token is the run of letters, digits, `-`, `_`, `.`) | data-model.md:L34-37 | T004, T016, T018 | Cited in T004 (tasks.md:L76-77), T016 (L95) and T018 (L129, L146-147). The T018 token rule matches the data-model text and the code's `TOKEN_CHAR`. Consistent. |
| `Hygiene plant.ciCommand` (node-first command, every plant) | data-model.md:L41-46 | T008, T010 | Cited in T008 (tasks.md:L174) and T010 (L199). T008's command is the same as data-model.md:L45. Consistent. |
| `Hygiene plant.expectFailPattern` (no line number) | data-model.md:L46 | T010 | Cited in T010 (tasks.md:L198-199) with "no line numbers". Consistent. |
| Hook route (groups) | data-model.md:L5-28 | T001, T004, T005, T018 | A grouping table with no field constraints, so this check does not apply. The C4/C5 note (L23-28) matches the amendment. |

**Constitution Alignment Issues:** none.

- VII: no absolute paths. Fixtures sit in temp dirs made at run time, and findings echo only the matched token. The
  probes above ran in a scratch directory outside the repository.
- VIII: T018 went test-first. Red commit 03641bd came alone, before green 0caaa1b, and a95fd5e records the red
  evidence (`fix-5`).
- IX: decision (b) is the operator's, relayed by the orchestrator. Agents never merge.
- X: every commit task uses `git commit -s` and a conventional subject.

C6 and C7 do not lower a standard without approval. They are gaps in what the rule sees, and the spec says such a gap
is closed by a spec amendment (spec.md:L374-382).

**Unmapped Tasks:** none. T003, T006 and T015 are the commit-and-verify steps for their phases' mapped tasks. T016,
T017 and T018 map to FR-003, FR-004 and SC-001.

**Metrics:**

- Total Requirements: 17 (FR-001 to FR-013, SC-001 to SC-004)
- Total Tasks: 18 (T001 to T018)
- Coverage %: 100 (17 of 17 requirements with at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL issue. Two HIGH findings need an operator decision before phase 2 builds on the rule:
  - C6: a `#` that is content in YAML (block scalar, quoted scalar, escaped quote or space) is dropped as a comment,
    so a route after it is not seen.
  - C7: YAML double-quoted escapes (`\x66`, `\u0070`, an escaped line break) spell a route that the raw-text rule
    does not see.
- One decision covers both. Either match on the decoded YAML of workflows and actions (amend FR-003, FR-005, Edge
  Cases, contract, research R-02, plan Design 3 and quickstart; add red cases in
  `scripts/supply-chain/workspace.test.mjs` before changing `scripts/supply-chain/workspace.mjs` and
  `scripts/check-hygiene.mjs`, as a new T019 in the style of T018), or record both as accepted residual risk in spec
  Out of scope. Re-run `/speckit-squad-analyze` afterwards.
