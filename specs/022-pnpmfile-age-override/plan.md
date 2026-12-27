# Implementation Plan: Treat pnpmfile hooks as an age override

**Branch**: `claude/op-022-pnpmfile-age-override` | **Date**: 2026-12-27 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/022-pnpmfile-age-override/spec.md` (approved; spec gate row of
[approvals.md](approvals.md) at 2026-12-27T20:25:00Z, whose note records that D1 and D2 were decided by the operator).

## Summary

The hygiene rule `security-age-exception` refuses every route by which pnpm 11.18.0 loads a pnpmfile hook, as an
"age override", with no allowance (D1): tracked `.pnpmfile.cjs` / `.pnpmfile.mjs` files, the `pnpmfile`,
`globalPnpmfile` and `configDependencies` keys of any tracked `pnpm-workspace.yaml`, and, in the places the check
already scans, the `--pnpmfile` family of flags, `npm_config_*` / `pnpm_config_*` pnpmfile variables, `.npmrc`
pnpmfile keys and `pnpm config set pnpmfile`. Test-first, in `scripts/supply-chain/workspace.mjs` and its wiring in
`scripts/check-hygiene.mjs`; four hygiene plants; spec 003 FR-017 and `docs/ci.md` amended.

## Technical Context

**Language/Version**: Node.js 22 ESM scripts (`.mjs`), as the existing hygiene rule

**Primary Dependencies**: Node built-ins in `scripts/supply-chain/*`; `yaml` only in `scripts/check-hygiene.mjs` (already
a dependency); pnpm 11.18.0 as the system under study, not a runtime dependency

**Storage**: N/A

**Testing**: `node:test` — `scripts/supply-chain/workspace.test.mjs` (pure functions) and
`scripts/hygiene/security-age-exception.test.mjs` (fixture git repositories, the real script); both run in
`pnpm test:scripts`, inside the hygiene gate's command

**Target Platform**: Linux CI (`ubuntu-latest`), contributors' machines

**Project Type**: repository tooling (hygiene gate)

**Performance Goals**: the hygiene gate stays ≈25 s; the hygiene proof leg grows by ≈20 s (4 plants × ≈5 s) from 84 s,
inside its 10-minute timeout (research R-04)

**Constraints**: no allowance mechanism (D1); no false positive on today's tree, `--ignore-pnpmfile`, comments or
file-name mentions; findings never echo a setting's value; CI stays lean (no new job or gate)

**Scale/Scope**: 12 hook routes, 3 code functions, 4 plants, 2 docs

## Settling spec check 1

| Note | Settled in |
|---|---|
| SPEC-1-01 spellings vs workspace keys | research R-03: workspace keys are exact camelCase (`pnpmfile`, `globalPnpmfile`, `configDependencies`); pnpm 11 does not read other spellings there. The spellings edge case applies to scanned text (R-02). |
| SPEC-1-02 bare mention of `pnpmfile` | research R-02: only a hook-route *setting* is a finding; `rm -f .pnpmfile.cjs` is not. |
| SPEC-1-03 nested workspace not YAML | research R-03: a finding (`<path> is not YAML, so its hook keys cannot be read`), fail closed. |
| SPEC-1-04 SC-004 and the budget | research R-04: read against the hygiene proof leg's 10-minute timeout; expected ≈104 s. |
| SPEC-1-05 operator id | the spec gate row in `approvals.md` carries the operator id and the D1/D2 note; cited above, not copied. |
| SPEC-1-06 branch | the branch is `claude/op-022-pnpmfile-age-override`, as the spec says; nothing to change. |

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I–VI (screens, hosts, contracts, a11y, design system, naming) | not touched: repository tooling only | pass (n/a) |
| VII Public-repository hygiene | the change strengthens the hygiene gate; fixtures use temp dirs created at run time and relative paths; findings never echo values; no absolute paths in records | pass |
| VIII Test-first, evidence-based | each behaviour gets a failing test committed alone (red) before the rule changes (green); operator decisions cite the gate row with the operator's id | pass |
| IX Independent review; operator decides | squad, Andy and Renata review; D1/D2 are the operator's; the operator merges (supply-chain rule change) | pass |
| X Signed-off conventional commits | `git commit -s`, conventional types | pass |
| Quality gates | hygiene gate and its proof leg must pass; new plants prove the new behaviour | pass |

Post-design re-check: pass; no violation, so no Complexity Tracking.

## Design

1. **Tracked pnpmfiles (FR-001)**: `checkPnpmfiles(paths)` in `workspace.mjs` returns one finding per path whose
   basename is `.pnpmfile.cjs` or `.pnpmfile.mjs`, outside `node_modules/`. `check-hygiene.mjs` passes its file list;
   content is not read.
2. **Workspace keys (FR-002, R-03)**: `checkWorkspaceHookKeys(parsed, file)` returns one finding per present top-level
   key of `pnpmfile`, `globalPnpmfile`, `configDependencies` (`Object.hasOwn`, any value). `check-hygiene.mjs` calls
   it for the root workspace (already parsed; skipped when that parse failed, which already reports) and for each
   other listed `pnpm-workspace.yaml`, parsed the same way, reporting "is not YAML" on failure.
3. **Scanned text (FR-003–FR-005, R-02)**: `checkAgeOverrides` keeps its places and comment rules and adds a second
   matcher, `HOOK_ROUTE`, for flags, environment variables and `pnpm config set`, plus an `.npmrc`-only key matcher.
   Each match gives its own finding with the matched token (contract). `ignore` forms never match.
4. **Messages (FR-006)**: `contracts/hygiene-findings.md`.
5. **No allowance (FR-007)**: no code path reads an exception, variable or flag for these findings; a test asserts
   that an exceptions-file entry or environment variable does not silence a pnpmfile finding.
6. **Plants (FR-009)**: P1–P4 of research R-04 appended to `gates/plants/hygiene/plant.json`; `docs/ci.md`'s plant
   count and proof-leg timing row updated after the proof leg runs.
7. **Docs (FR-010)**: a dated amendment note under spec 003 FR-017 pointing to this spec and its route table;
   `docs/ci.md` "age override" paragraph lists the routes and says no allowance exists.

One phase: the change is one rule in two files plus plants and docs; tests for FR-001–FR-007 come first (red), then
the code (green), then plants and docs.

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
│   ├── workspace.mjs                       # checkPnpmfiles, checkWorkspaceHookKeys, HOOK_ROUTE in checkAgeOverrides
│   └── workspace.test.mjs                  # unit cases, R1–R12, ignore forms, comments
└── hygiene/
    └── security-age-exception.test.mjs     # fixture repos: tracked pnpmfile, nested workspace, no allowance
gates/plants/hygiene/plant.json             # P1–P4
docs/ci.md                                  # age-override paragraph, plant count
specs/003-security-age-exceptions/spec.md   # FR-017 amendment note
```

**Structure Decision**: extend the existing rule in place; no new module or gate.

## Risks

- **A plant breaks the pnpm run** (R-04): P1 is inert, P2 is `configDependencies: {}`; both were probed under
  `pnpm run`. A plant that fails for the wrong reason shows as a pattern mismatch in the proof leg, not a false pass.
- **pnpm upgrade adds a route**: R-01's method is recorded for re-checking (FR-012).
- **tdd-check worktrees lack `node_modules`** (#63): the fixture test needs `yaml`, so `tdd-check.sh` may fail in its
  worktree for that reason alone; report it as the known gap, not as a red/green failure.
