# Feature Specification: Treat pnpmfile hooks as an age override

**Feature Branch**: `claude/op-022-pnpmfile-age-override`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "Per triage 022 and #131 (landing note L1-01 of mission 003), extend the hygiene rule's
'age override' check, test-first, to refuse pnpmfile hooks and every route that loads one, with a hygiene proof-leg
plant for each, and the spec 003 FR-017 enumeration and docs/ci.md brought in line. Operator decision: never allow."

## Background

Mission 003 (#92, `specs/003-security-age-exceptions/`) holds every npm version to a 14-day release-age floor
(`minimumReleaseAge: 20160` in `pnpm-workspace.yaml`). Its hygiene rule, `security-age-exception`, fails with the code
"age override" on any other age setting (spec 003 FR-017, research R-13): an environment variable, a `--config` flag,
an `.npmrc` key or `pnpm config set` in the scanned places, and a `minimumReleaseAge` other than 20160.

Landing note L1-01 of mission 003 (security) found a way around it. pnpm runs a **pnpmfile**: a JavaScript file whose
hooks run inside pnpm. Its `updateConfig` hook can set `minimumReleaseAge` to 0, and it can do anything else code can
do, so a hook with no age setting in sight can lower the floor too. The reviewer reproduced it: with such a hook in
place, the floor drops and the hygiene check reports nothing. No pnpmfile is tracked today, so nothing is exposed
now. Issue #131 tracks the follow-up; triage 022 (`triage/022-pnpmfile-age-override.md`, approved) makes it a
mission of class governance-security.

Terms used below:

- **pnpmfile**: a file pnpm loads and runs as hooks (`hooks.updateConfig`, `readPackage`, `afterAllResolved`, …).
- **Hook route**: any setting, flag, environment variable, file or dependency that makes pnpm load a pnpmfile.
- **Bundled pnpm**: the pnpm the repository pins in `package.json` `packageManager` (11.18.0 today).

### Operator decision (recorded 2026-12-27, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck)

| Id | Question | Decision |
|---|---|---|
| D1 | How may the operator allow a pnpmfile? (a) never; (b) a tracked allowance bound to the hook's content hash and an operator reference; (c) refuse only hooks that mention the age setting | **(a) never.** There is no allowance mechanism. Every hook route below is an age override, whatever the hook does. |
| D2 | Global and user-level pnpmfiles | **Outside the gate.** They live outside the repository; see Out of scope. |

### Hook routes in pnpm 11.18.0

Established on 2026-12-27 by reading the bundled pnpm 11.18.0 (`requireHooks`, the config reader and
`calcPnpmfilePathsOfPluginDeps`) and by a probe in an empty project pinned to `pnpm@11.18.0`: a hook that writes a
marker file when loaded, run under `pnpm install --lockfile-only --offline` and `pnpm config get`. "Loaded" means the
marker was written. The plan's research re-confirms this table against the bundled pnpm and records the probe.

| # | Route | How it loads a hook | Observed |
|---|---|---|---|
| R1 | A `.pnpmfile.mjs` at the lockfile / project root | loaded by default unless a pnpmfile is configured or `--ignore-pnpmfile` | loaded (pnpm 11 tries `.mjs` first) |
| R2 | A `.pnpmfile.cjs` at the lockfile / project root | loaded by default, as R1 | loaded; `config get minimumReleaseAge` printed 0 |
| R3 | `pnpmfile` key in `pnpm-workspace.yaml` (a path or a list of paths) | loads each named file | loaded; printed 0 |
| R4 | `globalPnpmfile` key in `pnpm-workspace.yaml` | loads the named file | loaded; printed 0 |
| R5 | `configDependencies` key in `pnpm-workspace.yaml` | a config dependency whose name is `pnpm-plugin-*`, `@pnpm/plugin-*` or `@*/pnpm-plugin-*` has its `pnpmfile.mjs` or `pnpmfile.cjs` loaded automatically; any config dependency's files can also be named by R3 | from the source (not probed: it needs the registry) |
| R6 | `--pnpmfile <path>` / `--pnpmfile=<path>` on the command line | loads the named file | loaded under `install` |
| R7 | `--global-pnpmfile <path>` on the command line | loads the named file | loaded under `install` |
| R8 | `--config.pnpmfile=<path>` / `--config.global-pnpmfile=<path>` | loads the named file | loaded under `install` |
| R9 | `npm_config_pnpmfile` / `npm_config_global_pnpmfile` environment variables, any case | loads the named file | loaded |
| R10 | `pnpm_config_pnpmfile` / `pnpm_config_global_pnpmfile` environment variables, any case | loads the named file | loaded; printed 0 |
| R11 | `pnpmfile=` / `global-pnpmfile=` in an `.npmrc` | loads the named file | loaded |
| R12 | `pnpm config set pnpmfile …` / `pnpm config set global-pnpmfile …` | writes R11 or a user config | follows R11 |

Not a route: `pnpmfile` under the `pnpm` field of `package.json` (probed: not loaded by pnpm 11.18.0), and
`--ignore-pnpmfile` / `ignore-pnpmfile`, which turns hooks off.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A tracked pnpmfile fails hygiene (Priority: P1)

A contributor (human or agent) commits a `.pnpmfile.cjs` or `.pnpmfile.mjs` anywhere in the repository. The hygiene
rule fails with "age override" on that file, whatever the file contains, so the 14-day floor cannot be lowered by a
default-loaded hook.

**Why this priority**: R1 and R2 need no other setting: the file alone is enough. It is the route L1-01 reproduced.

**Independent Test**: track a `.pnpmfile.cjs` holding an `updateConfig` hook that sets `minimumReleaseAge` to 0 (and,
separately, an empty one); `node scripts/check-hygiene.mjs` fails with an "age override" finding naming the file.

**Acceptance Scenarios**:

1. **Given** a tracked `.pnpmfile.cjs` at the root whose `updateConfig` sets `minimumReleaseAge` to 0, **When** the
   hygiene rule runs, **Then** it fails with `[security-age-exception] .pnpmfile.cjs: age override` and names the
   file as a pnpmfile.
2. **Given** a tracked `.pnpmfile.mjs` in a package directory that never mentions an age setting, **When** the
   hygiene rule runs, **Then** it fails with an "age override" finding on that path.
3. **Given** no tracked pnpmfile (today's tree), **When** the hygiene rule runs, **Then** it reports no new finding.

---

### User Story 2 - Workspace keys that load a hook fail hygiene (Priority: P1)

A contributor adds a `pnpmfile`, `globalPnpmfile` or `configDependencies` key to a tracked `pnpm-workspace.yaml`.
The hygiene rule fails with "age override" on that key, whatever its value.

**Why this priority**: R3 to R5 load a hook from any file name, so refusing only the default names (US1) is not
enough. The issue names these keys.

**Independent Test**: add each key in turn to `pnpm-workspace.yaml`; the hygiene rule fails once per key.

**Acceptance Scenarios**:

1. **Given** `pnpmfile: tools/hook.cjs` in `pnpm-workspace.yaml`, **When** the hygiene rule runs, **Then** it fails
   with `[security-age-exception] pnpm-workspace.yaml: age override` naming the `pnpmfile` key.
2. **Given** `pnpmfile` written as a list, or as an empty value, **When** the hygiene rule runs, **Then** it fails the
   same way.
3. **Given** a `configDependencies` key with any entry (a plugin name or not), **When** the hygiene rule runs,
   **Then** it fails with "age override" naming `configDependencies`.
4. **Given** a `globalPnpmfile` key, **When** the hygiene rule runs, **Then** it fails with "age override".

---

### User Story 3 - Flags, environment variables and .npmrc keys that load a hook fail hygiene (Priority: P2)

A contributor passes `--pnpmfile`, `--global-pnpmfile` or `--config.pnpmfile=` to pnpm, or sets
`npm_config_pnpmfile` / `pnpm_config_pnpmfile` (or a `global_pnpmfile` form), or writes `pnpmfile=` in an `.npmrc`,
in any place the age-override check already scans. The hygiene rule fails with "age override".

**Why this priority**: these routes need a hook file too, which US1 or a tracked path would usually expose, but a hook
can live at any path, so the route itself must be refused.

**Independent Test**: put each form in a workflow step, a `package.json` script and an `.npmrc`; the hygiene rule fails
on each.

**Acceptance Scenarios**:

1. **Given** a `package.json` script `pnpm install --pnpmfile tools/hook.cjs`, **When** the hygiene rule runs,
   **Then** it fails with `[security-age-exception] package.json: age override` naming the script.
2. **Given** a workflow step with `env: npm_config_pnpmfile: tools/hook.cjs` (or `PNPM_CONFIG_PNPMFILE`, or a
   `global_pnpmfile` form), **When** the hygiene rule runs, **Then** it fails with "age override" on that line.
3. **Given** an `.npmrc` line `pnpmfile=tools/hook.cjs` or `global-pnpmfile=…`, **When** the hygiene rule runs,
   **Then** it fails with "age override" on that line.
4. **Given** `--ignore-pnpmfile` in a script or workflow, **When** the hygiene rule runs, **Then** it reports no
   finding for it (turning hooks off is not an override).
5. **Given** the word `pnpmfile` only in a YAML or `.npmrc` comment, **When** the hygiene rule runs, **Then** it
   reports no finding (comments do not count, as in spec 003 FR-017).

---

### User Story 4 - The proof leg proves each refusal, and the docs say so (Priority: P2)

The operator relies on the hygiene gate's proof leg: each plant must make the gate fail with its expected text. The
new refusals get plants, and the spec 003 FR-017 enumeration and `docs/ci.md` list the hook routes, so a reader of
either knows a pnpmfile is never allowed.

**Why this priority**: an unproved gate rule can silently stop firing; constitution and CI rules require a plant for
a gate behaviour. The docs keep the policy findable.

**Independent Test**: run the hygiene proof leg; each new plant fails with its expected pattern, and the clean tree
passes. Read FR-017 and `docs/ci.md`: both name the hook routes and point to this spec.

**Acceptance Scenarios**:

1. **Given** the hygiene plants, **When** the proof leg runs, **Then** there is at least one new plant per route group
   (tracked pnpmfile; workspace keys; command-line flag; environment variable), and each fails with an
   `age override` pattern.
2. **Given** spec 003's FR-017 and `docs/ci.md`, **When** a reader looks up what counts as an age override, **Then**
   both list the hook routes of this spec (or refer to its table) and say no allowance exists.

### Edge Cases

- A pnpmfile under `node_modules/` or another ignored path is not tracked and is not scanned, as today.
- A file named `pnpmfile.cjs` without the leading dot is only a hook when R3 or R5 names it; those routes are refused,
  so the plain file is not itself a finding.
- A nested, tracked `pnpm-workspace.yaml` (a sub-workspace) with any of the R3–R5 keys fails the same way as the root
  one, because pnpm uses the nearest workspace file for commands run below it.
- `pnpm-workspace.yaml` that is not YAML already fails today ("is not YAML"); the new key check needs no separate
  finding for it.
- Upper case, `-` / `_` / `.` separators and `--key value` vs `--key=value` forms all count, as for the age setting.
- An age setting and a hook route on the same line give one finding per kind, not a crash; the message says which.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The hygiene rule `security-age-exception` MUST fail with code "age override" on every tracked file
  whose name is `.pnpmfile.cjs` or `.pnpmfile.mjs`, in any directory outside `node_modules/`, whatever its content
  (R1, R2; D1).
- **FR-002**: The rule MUST fail with "age override" on a `pnpmfile`, `globalPnpmfile` or `configDependencies` key at
  the top level of any tracked `pnpm-workspace.yaml`, whatever the key's value, including null, empty and list
  values (R3–R5; D1).
- **FR-003**: In every place the age-override check already scans (`.github/workflows/*`, `.github/actions/**`, the
  `scripts` of any `package.json`, any `.npmrc`), the rule MUST fail with "age override" on a hook-route setting:
  the `pnpmfile` / `global-pnpmfile` config keys in any spelling (`pnpmfile`, `global-pnpmfile`, `globalPnpmfile`,
  `global_pnpmfile`), as a flag (`--pnpmfile`, `--global-pnpmfile`, `--config.pnpmfile`,
  `--config.global-pnpmfile`, with a space or `=`), a `pnpm config set` argument, an `npm_config_*` or
  `pnpm_config_*` environment variable (any case), or an `.npmrc` key (R6–R12).
- **FR-004**: `--ignore-pnpmfile` and the `ignore-pnpmfile` setting MUST NOT produce a finding.
- **FR-005**: Comments MUST NOT count, with the same comment rules as spec 003 FR-017 (YAML `#`, `.npmrc` `#` / `;`).
- **FR-006**: Each finding MUST name the file, the line where one is known (0 otherwise), and in its message that the
  cause is a pnpmfile hook route, so it can be told apart from an age-setting finding.
- **FR-007**: There MUST be no allowance mechanism: no exceptions-file kind, environment variable, marker or flag
  that turns these findings off (D1). Removing the route is the only fix.
- **FR-008**: Each new behaviour MUST be written test-first: the hygiene tests gain failing cases for FR-001 to FR-006
  before the rule changes (constitution, TDD required by class governance-security).
- **FR-009**: The hygiene proof leg MUST gain at least one plant per route group: a tracked pnpmfile (FR-001), a
  workspace key (FR-002), a command-line flag and an environment variable (FR-003). Each plant's expected pattern
  starts with `[security-age-exception]` and contains `age override`.
- **FR-010**: Spec 003 FR-017 MUST be amended (a dated note pointing to this spec) to include the hook routes, and
  `docs/ci.md`'s description of "age override" MUST list them and state that no allowance exists.
- **FR-011**: Today's tree MUST still pass the hygiene rule, and no existing finding MAY change.
- **FR-012**: The research behind the hook-route table MUST be recorded in the plan's research against the bundled
  pnpm version, so a later pnpm upgrade can be re-checked against the same list.

### Key Entities

- **Hook route**: a way pnpm loads a pnpmfile (table above: R1–R12).
- **Age-override finding**: `{rule: security-age-exception, file, line, message}` with code "age override"; this
  feature adds a hook-route variant of the message.
- **Hygiene plant**: an entry in `gates/plants/hygiene/plant.json` that mutates the tree and names the text the
  hygiene gate must print.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Each of the 12 hook routes in the table, put in a tracked place the rule scans, yields at least one
  "age override" finding (12 of 12), shown by the hygiene tests.
- **SC-002**: The L1-01 reproduction (a tracked `.pnpmfile.cjs` lowering `minimumReleaseAge` to 0) now fails hygiene.
- **SC-003**: The hygiene rule reports zero findings on today's tree, and zero for `--ignore-pnpmfile` and for
  comments.
- **SC-004**: Every new plant fails the hygiene gate with its expected pattern in the proof leg, and the proof leg's
  wall time grows by no more than one hygiene run per new plant (CI stays lean).

## Out of scope

- **Global and user-level pnpmfiles** (D2): a `global-pnpmfile` or `pnpmfile` set in a user's own pnpm config
  (`~/.config/pnpm/rc`, a user `.npmrc`), or a `.pnpmfile.*` outside the repository, live outside the repository and
  the hygiene gate cannot see them. The gate covers tracked files and the places it scans; a contributor's machine
  is their own.
- Any allowance or exception for a pnpmfile (D1).
- Other follow-ups from the mission 003 landing review (#132), the nearby hygiene change #94, and #90.
- Changing which places the age-override check scans beyond adding tracked `.pnpmfile.*` files and nested
  `pnpm-workspace.yaml` files.

## Assumptions

- The bundled pnpm stays 11.18.0 for this mission; a pnpm upgrade re-checks the hook-route table (FR-012).
- pnpm reads a pnpmfile only through the routes in the table; the plan's research confirms there are no others in
  11.18.0 (for example a `pnpm` field of `package.json`, probed as not loaded).
- The hygiene rule keeps working on tracked files plus the root `pnpm-workspace.yaml` it already parses; reading a
  nested `pnpm-workspace.yaml` uses the same YAML parser.
- Plants follow the existing hygiene plant format and the proof leg's one-run-per-plant model.
