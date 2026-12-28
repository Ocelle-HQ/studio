# Implementation Plan: Treat pnpmfile hooks as an age override

**Branch**: `claude/op-022-pnpmfile-age-override` | **Date**: 2026-12-27 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/022-pnpmfile-age-override/spec.md` (approved; spec gate row of
[approvals.md](approvals.md) at 2026-12-27T20:25:00Z, whose note records that D1 and D2 were decided by the operator).

## Summary

The hygiene rule `security-age-exception` refuses every route by which pnpm 11.18.0 loads a pnpmfile hook, as an
"age override", with no allowance (D1): any tracked path Node resolves for `.pnpmfile.cjs` / `.pnpmfile.mjs`, the
`pnpmfile`, `globalPnpmfile` and `configDependencies` keys of any tracked `pnpm-workspace.yaml`, and, in the places
the check already scans, any mention of the word `pnpmfile` other than the four ignore forms (one rule that covers
the `--pnpmfile` family of flags, the `npm_config_*` / `pnpm_config_*` pnpmfile variables, `pnpmfile=` text in any
spelling, quoting or `[]` form, `pnpm` / `npm` `config set` and `set` of a pnpmfile key, and R13's key names and
`.pnpmfile.` paths), R13's `configDependencies` and bare `--config` forms, and config-location settings (R14). The hygiene gate runs its detectors with `node` before any `pnpm` command, so a
refused hook never runs before it is reported (FR-013). Test-first, in `scripts/supply-chain/workspace.mjs` and its
wiring in `scripts/check-hygiene.mjs`; four hygiene plants; spec 003 (FR-017, US2 scenario 14, data-model,
cli.md) and `docs/ci.md` amended.

Amended after plan squad round 1 (`reviews/plan/round-1/refute.md`, `fixes-1.md`; operator fork decisions all (a)).

Amended 2026-12-27 at the phase 1 gate (operator option 2 "Drop the rm exemption", relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck, amending SPEC-2-02 (a)): R13 refuses every `.pnpmfile.` path in the scanned text,
`rm` included, because phase 1 review rounds 1–3 each found a bypass of the exemption; R12 also covers config options
between `config` and `set`, the `pnpm c` alias and quoted option values with spaces (ARCH-004, per operator R1-03
decision, applied by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck). Design 3 below follows; the matcher no longer
needs an `rm` command-segment test.

Amended 2026-12-27 after analysis C3 (`analysis-report.md` at 47e5d3e; operator answer (a) "refuse it", typed in the
orchestrator session and relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck): R11 matches `pnpmfile=` /
`global-pnpmfile=` text (any spelling) anywhere in a scanned line or script, not only as an `.npmrc` key at the start
of a line, and R12 also matches `npm config set` of those keys, so a CI step that writes the setting into a user
config is refused; D2 covers a contributor's own machine, not CI steps. Design 3 follows. The same pass folds the
analysis lows: contract R12 defines `[flags]` after `set` (I3), Risks cite #139 (U2), and Design 10 uses
`.pnpmfile.*` (I2).

Amended 2026-12-28 after analysis C4 and C5 (`analysis-report.md` at 0b1990d), per operator C4/C5 decision (b),
relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28 ("refuse any pnpmfile mention"): in the scanned
places any occurrence of the word `pnpmfile` (any case, any separator, `globalPnpmfile` and `.pnpmfile.` paths
included) is a finding naming the matched token; the only exceptions are `ignore-pnpmfile`, `ignorePnpmfile`,
`ignore_pnpmfile` and `--ignore-pnpmfile`. This single pnpmfile mention rule replaces the R6–R13 form lists for
scanned text, so the `pnpm set` / `npm set` alias (C4) and quoted or `[]` `.npmrc` keys (C5) are refused with any
later spelling. R13's `configDependencies` and bare `--config` forms, R14, the workspace-key check and the
tracked-file check are unchanged; the route table R1–R14 stays the record of what pnpm loads. Design 3 follows; the
same pass folds the analysis low I4 into Design 10.

Amended 2026-12-28 after analysis C6 and C7 (`analysis-report.md` at a95fd5e), per operator C6/C7 decision (a),
relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28: workflow and action files are matched on their
decoded YAML, parsed with the `yaml` package `scripts/check-hygiene.mjs` already uses, with line numbers from the node
ranges; a workflow or action file that is not valid YAML is a finding. A `#` inside a block or quoted scalar is now
content (C6), and YAML escapes and escaped line breaks are resolved before matching (C7). Design 3 follows; T019
(red then green) lands it before phase 2. The same decision records as operator-confirmed the mention rule's three
earlier choices (case-sensitive exact ignore forms; separators around the word, not inside it; the token is the
`[A-Za-z0-9._-]` run around the hit) and the implementer's extra cases (`npm config get pnpmfile`,
`pnpm c get pnpmfile`, `xnpm config set pnpmfile y`, `pnpm run c set pnpmfile y`, `… && echo set pnpmfile`: one
finding each).

Amended 2026-12-28 at the spec re-approval (2fc4186), per operator Q1 (a) / Q2 (a), relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28: only `*.yml` and `*.yaml` workflow and action files are decoded as YAML
and can give the "is not YAML" finding; every other scanned file under `.github/actions/` keeps the raw-text scan
(the mention rule, R13, R14 and the age forms). Shell-quoting obfuscation
in static text (`--pnpm''file`, `$'\x70npmfile'`) is accepted residual risk, out of scope, follow-up #153. Design 3,
T019 and Risks follow.

Amended 2026-12-28, per operator Q3 (a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28: in
those other files under `.github/actions/` every line counts, with no `#` comment rule (replacing the Q1 reading that
kept spec 003 FR-017's `#` rule there), and `yamlCode` is removed entirely. Design 3, Design 7, T013, T019 and Risks
follow.

Amended 2026-12-28, analysis U1, U2 and I1 (`analysis-report.md` at 6cff874), per operator U1 (a), relayed by
orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28: GitHub expressions (`${{ … }}`, such as
`--pnpm${{ '' }}file` or `H${{ '' }}OME=`), which GitHub fills in before the shell runs, are text worked out at run
time and accepted residual risk, out of scope, follow-up #153; a shell line continuation inside a word (`--pnpm\`
then `file` on the next line) joins the shell-quoting examples (U2). I1: Design 3 records the `workflowFindings` skip
that the T019 green commit (23443ee) made, a documented deviation, not operator-accepted, for the phase review to
judge. Design 3, T019
and Risks follow.

Amended 2026-12-28 after the phase 2 architecture review (note ARCH-009, `reviews/phase-2/architecture-1.json`), per
operator answer (a), typed in orchestrator session session_01PdRUzLLMTUsYhrGHpfXHck and relayed, 2026-12-28: the
`Gate: hygiene` row of `README.md` and `docs/development-workflow.md` § Hygiene gate integration, which still say
the gate runs `pnpm hygiene` first and that its CI command is unchanged, join the phase 4 docs (task T014) and
describe the node-first gate command (FR-013). Design 7, phase 4 and Project Structure follow.

## Technical Context

**Language/Version**: Node.js 22 ESM scripts (`.mjs`), as the existing hygiene rule

**Primary Dependencies**: Node built-ins in `scripts/supply-chain/*`; `yaml` (already a dependency) loaded only by
`scripts/check-hygiene.mjs`, which passes it into `checkAgeOverrides(files, yaml)` for workflow and action files
(analysis C6/C7 amendment), and imported by `scripts/supply-chain/workspace.test.mjs` to pass it the same way; pnpm
11.18.0 as the system under study, not a runtime dependency

**Storage**: N/A

**Testing**: `node:test` — `scripts/supply-chain/workspace.test.mjs` (pure functions) and
`scripts/hygiene/security-age-exception.test.mjs` (fixture git repositories, the real script) and
`scripts/hygiene/hygiene.test.mjs` (plant descriptor, gate command); all run in `pnpm test:scripts`, inside the
hygiene gate's command

**Target Platform**: Linux CI (`ubuntu-latest`), contributors' machines

**Project Type**: repository tooling (hygiene gate)

**Performance Goals**: the hygiene gate stays ≈30 s; the hygiene proof leg grows by ≈20 s (4 planted runs × ≈5 s)
from 105 s for 23 plants (run 51049836905, `docs/ci.md`) to ≈125 s for 27, inside its 10-minute timeout (research
R-04)

**Constraints**: no allowance mechanism (D1); no false positive on today's tree, the four ignore forms or comments (any other
mention of `pnpmfile` in scanned text is a finding since the analysis C4/C5 amendment, a `.pnpmfile.` path after `rm`
included); findings never echo a setting's value; CI stays
lean (no new job or gate)

**Scale/Scope**: 14 hook routes, 3 code functions, 4 plants, 1 gate command (ci.yml and every hygiene plant), 1
governance pattern, 5 docs

## Settling spec check 1

| Note | Settled in |
|---|---|
| SPEC-1-01 spellings vs workspace keys | research R-03: workspace keys are exact camelCase (`pnpmfile`, `globalPnpmfile`, `configDependencies`); pnpm 11 does not read other spellings there. The spellings edge case applies to scanned text (R-02). |
| SPEC-1-02 bare mention of `pnpmfile` | research R-02: only a hook-route *setting* is a finding. Since spec check 2 (SPEC-2-02 (a)) a mention of a `.pnpmfile.` path other than after `rm` is an R13 setting, and since the phase 1 gate (2026-12-27, operator option 2 "Drop the rm exemption") every mention is, `rm -f .pnpmfile.cjs` included. Superseded on 2026-12-28 by the analysis C4/C5 amendment (operator decision (b)): any mention of the word `pnpmfile` other than the four ignore forms is a finding. |
| SPEC-1-03 nested workspace not YAML | research R-03: a finding (`<path> is not YAML, so its hook keys cannot be read`), fail closed. |
| SPEC-1-04 SC-004 and the budget | research R-04: each planted run stops at the detector, at most four more planted runs; expected ≈125 s for 27 plants (corrected in squad round 1 from a stale 84 s baseline). |
| SPEC-1-05 operator id | the spec gate row in `approvals.md` carries the operator id and the D1/D2 note; cited above, not copied. |
| SPEC-1-06 branch | the branch is `claude/op-022-pnpmfile-age-override`, as the spec says; nothing to change. |

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I–VI (screens, hosts, contracts, a11y, design system, naming) | not touched: repository tooling only | pass (n/a) |
| VII Public-repository hygiene | the change strengthens the hygiene gate and stops a refused hook from running in it with the gate's secrets (FR-013); fixtures use temp dirs created at run time and relative paths; findings never echo values; no absolute paths in records | pass |
| VIII Test-first, evidence-based | each behaviour gets a failing test committed alone (red) before the rule changes (green); operator decisions cite the gate row with the operator's id | pass |
| IX Independent review; operator decides | squad, Andy and Renata review; D1/D2 are the operator's; the operator merges (supply-chain rule change) | pass |
| X Signed-off conventional commits | `git commit -s`, conventional types | pass |
| Quality gates | hygiene gate and its proof leg must pass; new plants prove the new behaviour, P1 also proves the gate checks before pnpm runs; the gate command changes in ci.yml and every hygiene plant together, so `gate-proof.mjs coverage` stays green; CI stays lean (no new job or gate) | pass |

Post-design re-check (after squad round 1): pass; no violation, so no Complexity Tracking.

## Design

1. **Tracked pnpmfiles (FR-001, R-05)**: `checkPnpmfiles(paths)` in `workspace.mjs` returns one finding per listed
   path, outside `node_modules/`, with a segment matching `/^\.pnpmfile\./i`: the default files, `.pnpmfile.cjs.js`,
   files under a `.pnpmfile.cjs/` directory, any case (Node's resolution of the default request, research R-01).
   `.pnpmfile-plant.cjs` and `specs/022-pnpmfile-age-override/` do not match. `check-hygiene.mjs` passes its file
   list; content is not read.
2. **Workspace keys (FR-002, R-03)**: `checkWorkspaceHookKeys(parsed, file)` returns one finding per present top-level
   key of `pnpmfile`, `globalPnpmfile`, `configDependencies` (any value) when `parsed` is a plain object; any other
   value (null for a missing, empty or comments-only file, a scalar, a list) has no keys and gives no finding, never
   a throw, so the existing root findings (`check-hygiene.mjs` keeps checking a null root workspace) are unchanged
   (FR-011). `check-hygiene.mjs` calls it for the root workspace (already parsed; skipped when that parse failed,
   which already reports) and for each other listed `pnpm-workspace.yaml`, parsed the same way, reporting "is not
   YAML" on failure.
3. **Scanned text (FR-003–FR-005, R-02)**: `checkAgeOverrides` keeps its places and adds the R-02
   matchers: the pnpmfile mention matcher (every case-insensitive occurrence of `pnpmfile` in a line or script,
   whatever surrounds it, except an occurrence directly preceded by `ignore-`, `ignore_`, or `ignore` before
   `Pnpmfile`, as the four ignore forms are written; the token is the run of letters, digits, `-`, `_` and `.`
   holding it; analysis C4/C5 amendment), which replaces the earlier per-route flag, variable, R11 key, R12
   `config set` and R13 key-name and `.pnpmfile.` path matchers; R13 without the word (bare `--config` inside a
   `pnpm add` / `install` / `i` segment; the word `configDependencies`); and R14 (config-location flags, variables,
   and `XDG_CONFIG_HOME` or `HOME` being set). Each match gives its own finding with the matched token; overlapping
   matches on one span give one, and the same token twice on a line gives one (contract). The ignore forms and other
   tools' `--config <file>` never match.
   Decoded YAML (analysis C6/C7 amendment, per operator decision (a); contract "Decoded YAML", research R-02):
   `checkAgeOverrides(files, yaml)` takes the `yaml` module from its caller (`check-hygiene.mjs` passes the one it
   already loads; `workspace.mjs` still imports no package). For a workflow or action file it calls
   `yaml.parseDocument(text)`; any parse error gives the one "is not YAML" finding (line 0) for that file. Otherwise it
   visits every scalar node (`yaml.visit`, aliases not followed): a key's decoded text plus `:`, a string value's
   decoded value, another scalar's source text; it splits that text at newlines and runs the same per-line matchers
   (age setting, mention, R13, R14) on each decoded line. The line is the node's start line from its range (offset
   to line); for a literal block scalar (`|`) the header line + 1 + the decoded line's index. Findings with the same
   file, line and message are kept once. YAML comments never reach a decoded scalar.
   File types (operator Q1 (a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28): only a
   workflow or action file whose name ends `.yml` or `.yaml` is decoded and can give the "is not YAML" finding. Any
   other file under `.github/actions/` is scanned as raw lines with no comment rule: every line counts, a `#` line
   and text after a `#` included, and its findings carry raw line numbers (per operator Q3 (a), relayed by
   orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28). The raw-line YAML comment stripper (`yamlCode`) is
   removed entirely; no file type uses it.
   Shell quoting (`--pnpm''file`, `$'\x70npmfile'`, a line continuation inside a word: `--pnpm\` then `file` on the
   next line) is not decoded: no shell parsing (operator Q2 (a), Out of scope, #153). GitHub expressions
   (`--pnpm${{ '' }}file`, `H${{ '' }}OME=`) are not evaluated: GitHub fills them in before the shell runs, so they
   are text worked out at run time (per operator U1 (a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck,
   2026-12-28; Out of scope, #153). `.npmrc` lines and `package.json` scripts keep their handling.
   Other workflow rules (analysis I1; a documented deviation, not operator-accepted, for the phase review to judge): in
   `scripts/check-hygiene.mjs`, `workflowFindings` (workflow triggers, gate structure, composite actions) skips a
   workflow or composite action file only when the YAML parser throws a `YAMLParseError`, so the "is not YAML"
   finding prints. A non-YAML workflow therefore makes the run exit 1 with that finding instead of failing closed
   with exit 2; any other error still fails closed. The skipped files (`.github/workflows/*.yml` / `*.yaml`,
   `.github/actions/*/action.yml` / `action.yaml`) are all decoded files, so none escapes both rules.
4. **Messages (FR-006)**: `contracts/hygiene-findings.md` (pnpmfile hook route; config-location route for R14; "is not
   YAML" for a workflow or action file, analysis C6/C7).
5. **No allowance (FR-007)**: no code path reads an exception, variable or flag for these findings; a test asserts
   that an exceptions-file entry or environment variable does not silence a pnpmfile finding.
6. **Plants (FR-009)**: P1–P4 as research R-04 (overlays) and `contracts/hygiene-findings.md` (patterns; P4 is the
   message part alone, no line numbers) appended to `gates/plants/hygiene/plant.json`. In the same commit,
   `scripts/hygiene/hygiene.test.mjs` appends the four patterns (assembled from parts) to its deep-equal list and
   asserts P1's generator writes exactly `.pnpmfile.cjs` and holds the self-delete, and P2–P4 have one edit each.
   Test titles and passing-test output never quote a rule message or plant pattern, since the proof leg fails when a
   pattern appears in the clean run (`scripts/gate-proof/lib.mjs`); check locally with `node scripts/gate-proof.mjs
   leg --gate hygiene`. P4's edit of `ci.yml` must leave valid YAML (decoded-YAML matching, analysis C6/C7), or its
   finding becomes the "is not YAML" one. After the proof leg runs, `docs/ci.md` § Performance budgets: the stale `hygiene` row (84 s,
   17 plants) is corrected to the measured leg time and 27 plants.
7. **Docs (FR-010)**: the same dated amendment note, pointing to this spec and its route table, under spec 003
   FR-017, on its US2 scenario 14 and on the `age override` row of its `data-model.md` (the note also says that
   `*.yml` / `*.yaml` workflow and action files are matched on their decoded YAML and other files under
   `.github/actions/` on every raw line, so FR-017's YAML `#` comment rule no longer applies to any workflow or action
   file, for age settings too; analysis C6/C7, operator Q3 (a)); a one-line pointer from the `checkAgeOverrides` row of its
   `contracts/cli.md` to `contracts/hygiene-findings.md` (which gives the new `checkAgeOverrides(files, yaml)`
   signature); `docs/ci.md` "age override"
   paragraph lists the routes and says no allowance exists. The `Gate: hygiene` row of `README.md`'s gate table and
   `docs/development-workflow.md` § Hygiene gate integration describe the node-first gate command of Design 8
   instead of `pnpm hygiene` first / "The gate's CI command is unchanged" (FR-013; ARCH-009, operator answer (a)).
8. **Gate checks before pnpm (FR-013, R-06)**: the hygiene step of `.github/workflows/ci.yml` and the `ciCommand` of
   every hygiene plant become `node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs && pnpm
   test:scripts && pnpm test:terminology`; the ci.yml header comment and `docs/ci.md` § Running the gates locally
   show the same command. `scripts/hygiene/hygiene.test.mjs` (next to its single-`ciCommand` assertion) asserts the
   command starts with the two `node` detector commands before any `pnpm`. `gate-proof.mjs coverage` binds ci.yml to
   the plants, so all of it lands in one commit.
9. **pnpm pin tripwire (FR-012, R-01)**: a `workspace.test.mjs` case reads `package.json` `packageManager`
   (today `pnpm@11.18.0+sha512.<hash>`), takes the part before the first `+` and asserts it equals `pnpm@11.18.0`,
   failing with a pointer to research R-01 until the route table is re-checked. The `+sha512.<hash>` suffix is not
   compared: a hash change with the same version is the same release, and a version change always changes the part
   before `+`. A value with no `+` is compared whole.
10. **Review routing**: the security area pattern `.pnpmfile.cjs` in `tooling/speckit/governance/classes.json`
    becomes `.pnpmfile.*`, so routing covers the lower-case FR-001 names. `review-plan.mjs` `suggestAreas` matches
    each pattern against the whole path and its basename, case-sensitively, `*` standing for any run of characters
    other than `/`, so `.pnpmfile.*` matches `.pnpmfile.cjs`, `.pnpmfile.mjs` and `.pnpmfile.cjs.js` at any depth.
    Two kinds of FR-001 path are not routed: a file under a `.pnpmfile.cjs/` directory (`.pnpmfile.cjs/index.js`,
    not matched by basename) and an upper- or mixed-case name (`.PNPMFILE.CJS`, which FR-001 refuses in any case).
    Both fail hygiene (FR-001), so neither can land (analysis I2, I4). Whether `scripts/supply-chain/**` and `scripts/check-hygiene.mjs` join the security area is left to a
    follow-up issue, raised at the landing pass: it changes review routing for every supply-chain change, beyond this
    mission's routes.

Phases, in implementation order (red tests committed alone before the code that turns them green):

1. **Rule** (Design 1–5, 9): red cases in `workspace.test.mjs` and `security-age-exception.test.mjs`, then the code
   in `workspace.mjs` and `check-hygiene.mjs`; amendments T016–T017 (C3), T018 (C4/C5) and T019 (C6/C7, decoded
   YAML), each red then green.
2. **Gate command** (Design 8): the `hygiene.test.mjs` command-order assertion (red), then ci.yml, every
   `ciCommand` in `plant.json` and `docs/ci.md`'s command line together.
3. **Plants** (Design 6): `plant.json` P1–P4 with the `hygiene.test.mjs` list and overlay assertions, one commit;
   then the proof leg run.
4. **Docs and routing** (Design 6 timing row, 7, 10): `docs/ci.md`, `README.md`, `docs/development-workflow.md`,
   spec 003 files, `classes.json`.

## Project Structure

### Documentation (this feature)

```text
specs/022-pnpmfile-age-override/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/hygiene-findings.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
scripts/
├── check-hygiene.mjs                       # wiring: pnpmfile paths, every pnpm-workspace.yaml, yaml into checkAgeOverrides
├── supply-chain/
│   ├── workspace.mjs                       # checkPnpmfiles, checkWorkspaceHookKeys, R-02 matchers in checkAgeOverrides
│   └── workspace.test.mjs                  # unit cases, R1–R14, pnpmfile mention, ignore forms, comments, decoded YAML, other-tool --config, pnpm pin
└── hygiene/
    ├── security-age-exception.test.mjs     # fixture repos: tracked pnpmfile paths, nested / missing / empty / list workspaces, no allowance
    └── hygiene.test.mjs                    # plant patterns P1–P4 and overlays; gate command order
.github/workflows/ci.yml                    # hygiene step: node detectors first; header comment
gates/plants/hygiene/plant.json             # P1–P4; every ciCommand node-first
tooling/speckit/governance/classes.json     # security area: .pnpmfile.cjs becomes .pnpmfile.*
docs/ci.md                                  # age-override paragraph, hygiene command, budgets row (time, 27 plants)
README.md                                   # Gate: hygiene row, node-first gate command
docs/development-workflow.md                # hygiene gate integration, node-first gate command
specs/003-security-age-exceptions/spec.md            # FR-017 and US2 scenario 14 amendment notes
specs/003-security-age-exceptions/data-model.md      # age override row amendment note
specs/003-security-age-exceptions/contracts/cli.md   # checkAgeOverrides pointer to this feature's contract
```

**Structure Decision**: extend the existing rule in place; no new module or gate.

## Risks

- **A plant breaks the pnpm run** (R-04): no pnpm command runs before the detector fails (R-06); P2 stays
  `configDependencies: {}` in case one does. A plant that fails for the wrong reason shows as a pattern mismatch in
  the proof leg, not a false pass.
- **pnpm upgrade adds a route**: R-01's method is recorded for re-checking, and the `packageManager` tripwire test
  fails until it is re-run (FR-012).
- **Hooks in other gate jobs** (R-06 residual): the jobs that run `pnpm install --frozen-lockfile` load a hook added
  by the same pull request; they hold no registry credential, and the hygiene gate fails that pull request. Tracked
  as issue #139 (plan gate note: follow-up issue); not changed here.
- **Textual limit**: a route assembled by computed code is not seen (spec Out of scope), nor one that only shell
  quoting spells in static text (`--pnpm''file`, `$'\x70npmfile'`, a line continuation inside a word: `--pnpm\` then
  `file` on the next line; accepted residual risk per operator Q2 (a), follow-up issue #153), nor one that only a
  GitHub expression spells once GitHub fills it in (`--pnpm${{ '' }}file`, `H${{ '' }}OME=`; accepted residual risk
  per operator U1 (a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28, follow-up issue #153).
- **Harmless mentions now fail** (analysis C4/C5 amendment): a later workflow, action, script or `.npmrc` line that
  names `pnpmfile` for a harmless reason (an `echo`, a path such as `.pnpmfile-plant.cjs`) fails hygiene; the fix is
  to drop or reword it, or to use an ignore form. Phases 2–4 add no such line outside comments (the ci.yml header
  comment does not count, FR-005). Since the analysis C6/C7 amendment a shell comment inside a `run` block counts
  too (it is YAML content), and since operator Q3 (a) so does any line of a non-YAML file under `.github/actions/`,
  comment lines included, so a phase 2–4 edit of a `run` block holds no such mention, age setting or `HOME=` even
  after a `#`.
- **tdd-check worktrees lack `node_modules`** (#63, standing accept: approvals.md row 2026-12-27T21:53:42Z,
  `tdd-gap-phases-1-4`): the fixture test needs `yaml`, so `tdd-check.sh` may fail in its worktree for that reason
  alone; report it as the known gap, not as a red/green failure. Since T019 (analysis C6/C7) `workspace.test.mjs`
  imports `yaml` too, so in a tdd-check or `red.sh` worktree the whole file fails to load: `red.sh 1 fix-6` is red
  for that reason as well, and the implementer confirms the new cases' assertion failures in a checkout with
  dependencies and records that in the red commit body, as `reviews/phase-1/round-3-fixes.md` did.
