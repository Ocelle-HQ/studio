# Implementation Plan: Treat pnpmfile hooks as an age override

**Branch**: `claude/op-022-pnpmfile-age-override` | **Date**: 2026-12-27 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/022-pnpmfile-age-override/spec.md` (approved; spec gate row of
[approvals.md](approvals.md) at 2026-12-27T20:25:00Z, whose note records that D1 and D2 were decided by the operator).

## Summary

The hygiene rule `security-age-exception` refuses every route by which pnpm 11.18.0 loads a pnpmfile hook, as an
"age override", with no allowance (D1): any tracked path Node resolves for `.pnpmfile.cjs` / `.pnpmfile.mjs`, the
`pnpmfile`, `globalPnpmfile` and `configDependencies` keys of any tracked `pnpm-workspace.yaml`, and, in the places
the check already scans, the `--pnpmfile` family of flags, `npm_config_*` / `pnpm_config_*` pnpmfile variables in
any spelling, `pnpmfile=` / `global-pnpmfile=` text anywhere in a scanned line (an `.npmrc` key or a step that writes
a user config), `pnpm config set` / `npm config set` of a pnpmfile key, run-time writes of the workspace hook keys
(R13) and config-location settings (R14). The hygiene gate runs its detectors with `node` before any `pnpm` command, so a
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

## Technical Context

**Language/Version**: Node.js 22 ESM scripts (`.mjs`), as the existing hygiene rule

**Primary Dependencies**: Node built-ins in `scripts/supply-chain/*`; `yaml` only in `scripts/check-hygiene.mjs` (already
a dependency); pnpm 11.18.0 as the system under study, not a runtime dependency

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

**Constraints**: no allowance mechanism (D1); no false positive on today's tree, `--ignore-pnpmfile` or comments (a
`.pnpmfile.` path after `rm` is a finding since the phase 1 gate); findings never echo a setting's value; CI stays
lean (no new job or gate)

**Scale/Scope**: 14 hook routes, 3 code functions, 4 plants, 1 gate command (ci.yml and every hygiene plant), 1
governance pattern, 5 docs

## Settling spec check 1

| Note | Settled in |
|---|---|
| SPEC-1-01 spellings vs workspace keys | research R-03: workspace keys are exact camelCase (`pnpmfile`, `globalPnpmfile`, `configDependencies`); pnpm 11 does not read other spellings there. The spellings edge case applies to scanned text (R-02). |
| SPEC-1-02 bare mention of `pnpmfile` | research R-02: only a hook-route *setting* is a finding. Since spec check 2 (SPEC-2-02 (a)) a mention of a `.pnpmfile.` path other than after `rm` is an R13 setting, and since the phase 1 gate (2026-12-27, operator option 2 "Drop the rm exemption") every mention is, `rm -f .pnpmfile.cjs` included. |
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
3. **Scanned text (FR-003–FR-005, R-02)**: `checkAgeOverrides` keeps its places and comment rules and adds the R-02
   matchers: flags, separator-tolerant environment variables, `pnpm config set` and `npm config set` (every R12 form
   of the contract, `[flags]` after `set` as the contract defines them), the R11 key matcher (`pnpmfile=` /
   `global-pnpmfile=` in any spelling, anywhere in the line or script, in every scanned place, not only `.npmrc`;
   analysis C3 amendment), R13
   (bare `--config` inside a `pnpm add` / `install` / `i` segment; the workspace key names; any `.pnpmfile.` path
   segment, `rm` arguments included) and R14 (config-location flags, variables, and `XDG_CONFIG_HOME` or
   `HOME` being set). Each match gives its own finding with the matched token; overlapping
   matches on one span give one (contract). `ignore` forms and other tools' `--config <file>` never match.
4. **Messages (FR-006)**: `contracts/hygiene-findings.md` (pnpmfile hook route; config-location route for R14).
5. **No allowance (FR-007)**: no code path reads an exception, variable or flag for these findings; a test asserts
   that an exceptions-file entry or environment variable does not silence a pnpmfile finding.
6. **Plants (FR-009)**: P1–P4 as research R-04 (overlays) and `contracts/hygiene-findings.md` (patterns; P4 is the
   message part alone, no line numbers) appended to `gates/plants/hygiene/plant.json`. In the same commit,
   `scripts/hygiene/hygiene.test.mjs` appends the four patterns (assembled from parts) to its deep-equal list and
   asserts P1's generator writes exactly `.pnpmfile.cjs` and holds the self-delete, and P2–P4 have one edit each.
   Test titles and passing-test output never quote a rule message or plant pattern, since the proof leg fails when a
   pattern appears in the clean run (`scripts/gate-proof/lib.mjs`); check locally with `node scripts/gate-proof.mjs
   leg --gate hygiene`. After the proof leg runs, `docs/ci.md` § Performance budgets: the stale `hygiene` row (84 s,
   17 plants) is corrected to the measured leg time and 27 plants.
7. **Docs (FR-010)**: the same dated amendment note, pointing to this spec and its route table, under spec 003
   FR-017, on its US2 scenario 14 and on the `age override` row of its `data-model.md`; a one-line pointer from the
   `checkAgeOverrides` row of its `contracts/cli.md` to `contracts/hygiene-findings.md`; `docs/ci.md` "age override"
   paragraph lists the routes and says no allowance exists.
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
    becomes `.pnpmfile.*`, so routing uses the same definition of a pnpmfile as FR-001. `review-plan.mjs`
    `suggestAreas` matches each pattern against the whole path and its basename, `*` standing for any run of
    characters other than `/`, so `.pnpmfile.*` matches `.pnpmfile.cjs`, `.pnpmfile.mjs` and `.pnpmfile.cjs.js` at any
    depth. A file under a `.pnpmfile.cjs/` directory (`.pnpmfile.cjs/index.js`) is not matched by basename; it fails
    hygiene (FR-001), so it cannot land (analysis I2). Whether `scripts/supply-chain/**` and `scripts/check-hygiene.mjs` join the security area is left to a
    follow-up issue, raised at the landing pass: it changes review routing for every supply-chain change, beyond this
    mission's routes.

Phases, in implementation order (red tests committed alone before the code that turns them green):

1. **Rule** (Design 1–5, 9): red cases in `workspace.test.mjs` and `security-age-exception.test.mjs`, then the code
   in `workspace.mjs` and `check-hygiene.mjs`.
2. **Gate command** (Design 8): the `hygiene.test.mjs` command-order assertion (red), then ci.yml, every
   `ciCommand` in `plant.json` and `docs/ci.md`'s command line together.
3. **Plants** (Design 6): `plant.json` P1–P4 with the `hygiene.test.mjs` list and overlay assertions, one commit;
   then the proof leg run.
4. **Docs and routing** (Design 6 timing row, 7, 10): `docs/ci.md`, spec 003 files, `classes.json`.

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
├── check-hygiene.mjs                       # wiring: pnpmfile paths, every pnpm-workspace.yaml
├── supply-chain/
│   ├── workspace.mjs                       # checkPnpmfiles, checkWorkspaceHookKeys, R-02 matchers in checkAgeOverrides
│   └── workspace.test.mjs                  # unit cases, R1–R14, ignore forms, comments, other-tool --config, pnpm pin
└── hygiene/
    ├── security-age-exception.test.mjs     # fixture repos: tracked pnpmfile paths, nested / missing / empty / list workspaces, no allowance
    └── hygiene.test.mjs                    # plant patterns P1–P4 and overlays; gate command order
.github/workflows/ci.yml                    # hygiene step: node detectors first; header comment
gates/plants/hygiene/plant.json             # P1–P4; every ciCommand node-first
tooling/speckit/governance/classes.json     # security area: .pnpmfile.cjs becomes .pnpmfile.*
docs/ci.md                                  # age-override paragraph, hygiene command, budgets row (time, 27 plants)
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
- **Textual limit**: a route assembled by computed code is not seen (spec Out of scope).
- **tdd-check worktrees lack `node_modules`** (#63): the fixture test needs `yaml`, so `tdd-check.sh` may fail in its
  worktree for that reason alone; report it as the known gap, not as a red/green failure.
