# Feature Specification: Treat pnpmfile hooks as an age override

**Feature Branch**: `claude/op-022-pnpmfile-age-override`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "Per triage 022 and #131 (landing note L1-01 of mission 003), extend the hygiene rule's
'age override' check, test-first, to refuse pnpmfile hooks and every route that loads one, with a hygiene proof-leg
plant for each, and the spec 003 FR-017 enumeration and docs/ci.md brought in line. Operator decision: never allow."

**Amended**: 2026-12-27, plan squad round 1 (`reviews/plan/round-1/refute.md`; operator fork decisions all (a), relayed
by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck): routes R13 (run-time writes of the workspace hook keys) and R14
(config-location settings) added to the table, FR-003 and SC-001; R1/R2 widened to what Node resolves for the default
names; R9/R10 separator-tolerant; FR-009 P4 pattern; FR-010 extended to spec 003's data-model, US2 scenario 14 and
cli.md; FR-013 (the gate runs no hook code before checking for it) added; Assumptions corrected.

**Amended**: 2026-12-27, spec check 2 (`reviews/spec/check-2.md`, `reviews/spec/check-2-fixes.md`): R14 adds `HOME`
being set (SPEC-2-01); R13 adds a `.pnpmfile.` path written or mentioned in scanned text other than after `rm`
(SPEC-2-02, operator answer (a), typed in the orchestrator session on 2026-12-27 and relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck). FR-003, US3 scenarios 7 and 9 and SC-001 follow.

**Amended**: 2026-12-27, phase 1 gate (operator decision, option 2 "Drop the rm exemption", typed in the
orchestrator session on 2026-12-27 and relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck; it amends the
operator's SPEC-2-02 (a) answer): any literal `.pnpmfile.` path in the scanned places is an R13 finding, after `rm`
included. Reason: review rounds 1–3 of phase 1 (`reviews/phase-1/round-1.md` … `round-3.md`; ARCH-001, ARCH-002,
ARCH-005, R1-01, R2-01, R3-01) each found a new way to write a default pnpmfile past the `rm` exemption (command
substitution, a newline or line continuation, YAML scalar folding). R13 row, FR-003, US3 scenario 9, SC-001, Edge
Cases, Out of scope and Assumptions follow. The same gate widens R12 (ARCH-004, per operator R1-03 decision, applied
by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck); the matched form is in `contracts/hygiene-findings.md`.

**Amended**: 2026-12-27, analysis C3 (`analysis-report.md` at 47e5d3e; operator answer (a) "refuse it", typed in the
orchestrator session on 2026-12-27 and relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck): in the scanned
places, any `pnpmfile=` or `global-pnpmfile=` text (any spelling, anywhere on the line, not only an `.npmrc` key at
the start of a line) is an R11 finding, and `npm config set` of those keys is an R12 finding. Reason: a tracked script
or CI step can write such a setting into a user config pnpm reads at run time (`$HOME/.npmrc`,
`$HOME/.config/pnpm/rc`, research R-01), which no route covered. D2 and Out of scope now say they cover a
contributor's own machine, not CI steps. R11 and R12 rows, US3 scenario 10, FR-003, SC-001, Out of scope and
Assumptions follow.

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
| D2 | Global and user-level pnpmfiles | **Outside the gate.** They live outside the repository; see Out of scope. Clarified 2026-12-27 (analysis C3, operator answer (a)): this covers a contributor's own machine, not CI steps; a tracked script or step that writes such a setting is R11 / R12. |

### Hook routes in pnpm 11.18.0

Established on 2026-12-27 by reading the bundled pnpm 11.18.0 (`requireHooks`, the config reader and
`calcPnpmfilePathsOfPluginDeps`) and by a probe in an empty project pinned to `pnpm@11.18.0`: a hook that writes a
marker file when loaded, run under `pnpm install --lockfile-only --offline` and `pnpm config get`. "Loaded" means the
marker was written. The plan's research re-confirms this table against the bundled pnpm and records the probe.

| # | Route | How it loads a hook | Observed |
|---|---|---|---|
| R1 | A `.pnpmfile.mjs` at the lockfile / project root | loaded by default unless a pnpmfile is configured or `--ignore-pnpmfile` | loaded (pnpm 11 tries `.mjs` first) |
| R2 | A `.pnpmfile.cjs` at the lockfile / project root, or whatever Node's CommonJS resolution finds for that request (`.pnpmfile.cjs.js`, a directory `.pnpmfile.cjs/` with `index.js` or a `package.json` `main`, any case on a case-insensitive file system) | loaded by default, as R1 | loaded; `config get minimumReleaseAge` printed 0; `.pnpmfile.cjs/index.js` and `.pnpmfile.cjs.js` also loaded (round 1 probe) |
| R3 | `pnpmfile` key in `pnpm-workspace.yaml` (a path or a list of paths) | loads each named file | loaded; printed 0 |
| R4 | `globalPnpmfile` key in `pnpm-workspace.yaml` | loads the named file | loaded; printed 0 |
| R5 | `configDependencies` key in `pnpm-workspace.yaml` | a config dependency whose name is `pnpm-plugin-*`, `@pnpm/plugin-*` or `@*/pnpm-plugin-*` has its `pnpmfile.mjs` or `pnpmfile.cjs` loaded automatically; any config dependency's files can also be named by R3 | from the source (not probed: it needs the registry) |
| R6 | `--pnpmfile <path>` / `--pnpmfile=<path>` on the command line | loads the named file | loaded under `install` |
| R7 | `--global-pnpmfile <path>` on the command line | loads the named file | loaded under `install` |
| R8 | `--config.pnpmfile=<path>` / `--config.global-pnpmfile=<path>` | loads the named file | loaded under `install` |
| R9 | `npm_config_pnpmfile` / `npm_config_global_pnpmfile` environment variables, any case, `-` / `_` / `.` or no separator inside `global pnpmfile` (`npm_config_global-pnpmfile`) | loads the named file | loaded (`npm_config_global-pnpmfile` and `NPM_CONFIG_GLOBAL-PNPMFILE` too) |
| R10 | `pnpm_config_pnpmfile` / `pnpm_config_global_pnpmfile` environment variables, any case and separator as R9 | loads the named file | loaded; printed 0 (`pnpm_config_global-pnpmfile` not loaded; refused anyway) |
| R11 | `pnpmfile=` / `global-pnpmfile=` (any spelling) in an `.npmrc`, or anywhere else in the scanned text, such as a step that writes it into `$HOME/.npmrc` or `$HOME/.config/pnpm/rc` (analysis C3 amendment) | loads the named file from the `.npmrc`, or from the user config the text is written into | loaded (`.npmrc`); pnpm reads both user config files (research R-01) |
| R12 | `pnpm config set pnpmfile …` / `pnpm config set global-pnpmfile …`, also with pnpm's global options before `config`, options between `config` and `set`, or the alias `pnpm c`; and `npm config set` of the same keys, in the same forms (analysis C3 amendment) | writes R11 or a user config | follows R11 |
| R13 | A run-time write of a workspace hook key: `pnpm add` / `pnpm install` with the bare `--config` flag (saves the dependency to `configDependencies`), or the key names `configDependencies`, `globalPnpmfile` or `pnpmfile:` written by a script or step; or a run-time write of a default pnpmfile: a `.pnpmfile.` path that is the target of a write (`cp` / `mv` / `ln` / `install` destination, `>` / `>>` / `tee`), or any other mention of a `.pnpmfile.` path, `rm` arguments included | writes R3–R5 into `pnpm-workspace.yaml`, or creates R1 / R2, while the job runs | `pnpm add --help` lists `--config  Save the dependency to configurational dependencies`; then as R5; `cp <hook> .pnpmfile.cjs` before `pnpm run x` loaded the hook (spec check 2 probe) |
| R14 | Config-location settings: `--userconfig` / `--globalconfig`, `--config.userconfig=` / `--config.globalconfig=`, `npm_config_userconfig` / `npm_config_globalconfig` and their `pnpm_config_*` forms (any case and separator), `XDG_CONFIG_HOME`, and `HOME` (the variable itself, not a longer name such as `PNPM_HOME`) | pnpm reads `pnpmfile=` (and any age setting) from a file the rule does not scan, such as a tracked `cfg.rc`, `<dir>/pnpm/rc`, or, through `HOME` with `XDG_CONFIG_HOME` unset, `<dir>/.config/pnpm/rc` and `<dir>/.npmrc` | `--config.userconfig=`, `npm_config_userconfig`, `npm_config_globalconfig` and `XDG_CONFIG_HOME` each loaded a hook (round 1 probe); `HOME=<dir>` loaded a hook from `<dir>/.config/pnpm/rc` and from `<dir>/.npmrc` (spec check 2 probe) |

Not a route: `pnpmfile` under the `pnpm` field of `package.json` (probed: not loaded by pnpm 11.18.0), and
`--ignore-pnpmfile` / `ignore-pnpmfile`, which turns hooks off.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A tracked pnpmfile fails hygiene (Priority: P1)

A contributor (human or agent) commits a `.pnpmfile.cjs` or `.pnpmfile.mjs` anywhere in the repository, or anything
Node resolves for those names (`.pnpmfile.cjs.js`, a `.pnpmfile.cjs/` directory). The hygiene rule fails with "age
override" on that path, whatever the file contains, so the 14-day floor cannot be lowered by a default-loaded hook.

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
4. **Given** a tracked `.pnpmfile.cjs/index.js`, a root `.pnpmfile.cjs.js` or a `.PNPMFILE.CJS`, **When** the hygiene
   rule runs, **Then** it fails with an "age override" finding on that path.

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
`npm_config_pnpmfile` / `pnpm_config_pnpmfile` (or a `global_pnpmfile` form), or writes `pnpmfile=` in an `.npmrc`
or anywhere else in the scanned text, or runs `pnpm config set` / `npm config set` of a pnpmfile key, or `pnpm add --config`, or writes a workspace hook key or a default pnpmfile from a script (R13), or points pnpm
at another config file or home directory (R14), in any place the age-override check already scans. The hygiene rule
fails with "age override".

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
6. **Given** a script or step `pnpm add --config pnpm-plugin-x`, or one that writes `configDependencies:`,
   `globalPnpmfile:` or `pnpmfile:` into a workspace file, **When** the hygiene rule runs, **Then** it fails with
   "age override" (R13).
7. **Given** a workflow step or script setting `npm_config_userconfig`, `npm_config_globalconfig` (or a
   `pnpm_config_*` form), `XDG_CONFIG_HOME` or `HOME` (`env: HOME: tools/cfg`, `HOME=tools/cfg pnpm install`,
   `export HOME=…`), or passing `--config.userconfig=`, **When** the hygiene rule runs, **Then** it fails with "age
   override" naming a config-location route (R14). A read such as `$HOME`, or a longer name such as `PNPM_HOME`,
   gives no finding.
8. **Given** a `--config <file>` flag of another tool (`vitest run --config gates/vitest.config.ts`), **When** the
   hygiene rule runs, **Then** it reports no finding: only `pnpm add` / `pnpm install` with the bare flag is R13.
9. **Given** a script or workflow step `cp tools/hook.js .pnpmfile.cjs` (or `mv`, `ln -s`, `install` onto a
   `.pnpmfile.` path, `echo … > .pnpmfile.cjs`, `>> .pnpmfile.mjs`, `tee .pnpmfile.cjs`), or any other mention of a
   `.pnpmfile.` path, **When** the hygiene rule runs, **Then** it fails with "age override" naming a pnpmfile hook
   route (R13). `rm -f .pnpmfile.cjs` alone fails the same way: no command, `rm` included, makes a `.pnpmfile.` path
   harmless (phase 1 gate amendment).
10. **Given** a workflow step or script that writes `pnpmfile=` or `global-pnpmfile=` anywhere on a line
    (`echo "pnpmfile=tools/hook.cjs" >> ~/.npmrc`, `printf "global-pnpmfile=x\n" > "$HOME/.npmrc"`), or runs
    `npm config set pnpmfile tools/hook.cjs`, **When** the hygiene rule runs, **Then** it fails with "age override"
    naming a pnpmfile hook route (R11, R12; analysis C3 amendment). `ignore-pnpmfile=` still gives no finding.

---

### User Story 4 - The proof leg proves each refusal, and the docs say so (Priority: P2)

The operator relies on the hygiene gate's proof leg: each plant must make the gate fail with its expected text. The
new refusals get plants, and the spec 003 FR-017 enumeration and `docs/ci.md` list the hook routes, so a reader of
either knows a pnpmfile is never allowed.

**Why this priority**: an unproved gate rule can silently stop firing; constitution and CI rules require a plant for
a gate behaviour. The docs keep the policy findable.

**Independent Test**: run the hygiene proof leg; each new plant fails with its expected pattern, and the clean tree
passes. Read FR-017, spec 003's data-model and `docs/ci.md`: they name the hook routes and point to this spec.

**Acceptance Scenarios**:

1. **Given** the hygiene plants, **When** the proof leg runs, **Then** there is at least one new plant per route group
   (tracked pnpmfile; workspace keys; command-line flag; environment variable), and each fails with an
   `age override` pattern.
2. **Given** spec 003's FR-017, its data-model `age override` row, its US2 scenario 14, its `contracts/cli.md` and
   `docs/ci.md`, **When** a reader looks up what counts as an age override, **Then** each lists the hook routes of
   this spec (or refers to its table or contract) and none contradicts it; FR-017 and `docs/ci.md` say no allowance
   exists.
3. **Given** a pnpmfile that removes itself from the index and the work tree when pnpm loads it, **When** the hygiene
   gate command runs as CI runs it, **Then** the gate still fails with "age override" on that file, because the
   detectors run before any pnpm command (FR-013).

### Edge Cases

- A pnpmfile under `node_modules/` or another ignored path is not tracked and is not scanned, as today.
- A file named `pnpmfile.cjs` without the leading dot is only a hook when R3 or R5 names it; those routes are refused,
  so the plain file is not itself a finding.
- A nested, tracked `pnpm-workspace.yaml` (a sub-workspace) with any of the R3–R5 keys fails the same way as the root
  one, because pnpm uses the nearest workspace file for commands run below it.
- `pnpm-workspace.yaml` that is not YAML already fails today ("is not YAML"); the new key check needs no separate
  finding for it.
- Upper case, `-` / `_` / `.` separators and `--key value` vs `--key=value` forms all count, as for the age setting.
- A path such as `.pnpmfile-plant.cjs` or `specs/022-pnpmfile-age-override/` is not a default pnpmfile: only a path
  segment starting `.pnpmfile.` is (R2's Node resolution). The same test decides which mentions in scanned text are
  R13 (US3 scenario 9).
- A clean-up step that removes a default pnpmfile (`rm -f .pnpmfile.cjs`) is an R13 finding like any other mention:
  the rule does not judge what a command does with the path. None is needed, since a tracked pnpmfile already fails
  (FR-001).
- A bare `--config` flag of another tool is not R13; a `--config.<key>=` form is R8 or R14 only for the keys they list.
- An age setting and a hook route on the same line give one finding per kind, not a crash; the message says which.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The hygiene rule `security-age-exception` MUST fail with code "age override" on every tracked file
  that Node can resolve for the requests `.pnpmfile.cjs` or `.pnpmfile.mjs`: any listed path with a segment starting
  `.pnpmfile.` (any case), so the files themselves, `.pnpmfile.cjs.js` and files under a `.pnpmfile.cjs/` directory,
  in any directory outside `node_modules/`, whatever its content (R1, R2; D1).
- **FR-002**: The rule MUST fail with "age override" on a `pnpmfile`, `globalPnpmfile` or `configDependencies` key at
  the top level of any tracked `pnpm-workspace.yaml`, whatever the key's value, including null, empty and list
  values (R3–R5; D1).
- **FR-003**: In every place the age-override check already scans (`.github/workflows/*`, `.github/actions/**`, the
  `scripts` of any `package.json`, any `.npmrc`), the rule MUST fail with "age override" on a hook-route setting:
  the `pnpmfile` / `global-pnpmfile` config keys in any spelling (`pnpmfile`, `global-pnpmfile`, `globalPnpmfile`,
  `global_pnpmfile`), as a flag (`--pnpmfile`, `--global-pnpmfile`, `--config.pnpmfile`,
  `--config.global-pnpmfile`, with a space or `=`), a `pnpm config set` or `npm config set` argument, an
  `npm_config_*` or `pnpm_config_*` environment variable (any case, any separator), or the key followed by `=`
  anywhere in a scanned line or script, not only as an `.npmrc` key at the start of a line (R6–R12; `pnpm config set`
  and `npm config set` in every R12 form of the table; `ignore-pnpmfile=` stays FR-004; analysis C3 amendment); a
  run-time write of a workspace hook key: `pnpm add` / `pnpm install` with the bare `--config` flag, or the key names
  `configDependencies`, `globalPnpmfile` or `pnpmfile:`, or a path with a segment starting `.pnpmfile.` (any case)
  that is the target of a write (`cp` / `mv` / `ln` / `install` destination, `>` / `>>` / `tee`) or any other mention
  of such a path, whatever command it belongs to, `rm` included (R13); and a
  config-location setting: the `userconfig` / `globalconfig` flags and `--config.` forms, their `npm_config_*` /
  `pnpm_config_*` variables, and `XDG_CONFIG_HOME` or `HOME` being set (the variable itself, not a read such as
  `$HOME` and not a longer name such as `PNPM_HOME`) (R14).
- **FR-004**: `--ignore-pnpmfile` and the `ignore-pnpmfile` setting MUST NOT produce a finding.
- **FR-005**: Comments MUST NOT count, with the same comment rules as spec 003 FR-017 (YAML `#`, `.npmrc` `#` / `;`).
- **FR-006**: Each finding MUST name the file, the line where one is known (0 otherwise), and in its message that the
  cause is a pnpmfile hook route (or, for R14, a config-location route), so it can be told apart from an age-setting
  finding.
- **FR-007**: There MUST be no allowance mechanism: no exceptions-file kind, environment variable, marker or flag
  that turns these findings off (D1). Removing the route is the only fix.
- **FR-008**: Each new behaviour MUST be written test-first: the hygiene tests gain failing cases for FR-001 to FR-006
  before the rule changes (constitution, TDD required by class governance-security).
- **FR-009**: The hygiene proof leg MUST gain at least one plant per route group: a tracked pnpmfile (FR-001), a
  workspace key (FR-002), a command-line flag and an environment variable (FR-003). Each plant's expected pattern
  contains `age override`, and starts with `[security-age-exception]` except the environment-variable plant, whose
  finding sits in a workflow and so carries a line number: its pattern is the message part alone, and no plant
  pattern holds a line number (research R-04).
- **FR-010**: Spec 003 FR-017, the `age override` row of spec 003's `data-model.md` and spec 003's US2 scenario 14
  MUST each be amended (the same dated note pointing to this spec) to include the hook routes; spec 003's
  `contracts/cli.md` entry for `checkAgeOverrides` MUST point to this spec's `contracts/hygiene-findings.md`; and
  `docs/ci.md`'s description of "age override" MUST list them and state that no allowance exists.
- **FR-011**: Today's tree MUST still pass the hygiene rule, and no existing finding MAY change.
- **FR-012**: The research behind the hook-route table MUST be recorded in the plan's research against the bundled
  pnpm version, so a later pnpm upgrade can be re-checked against the same list.
- **FR-013**: The hygiene gate MUST execute no repository hook code before it has checked for it: the gate step and
  every hygiene plant's command run the detectors (`tooling/speckit/bin/sync-check.mjs`, `scripts/check-hygiene.mjs`)
  with `node` directly, before any `pnpm` command, so a refused pnpmfile cannot tamper with the check or read the
  gate's secrets.

### Key Entities

- **Hook route**: a way pnpm loads a pnpmfile (table above: R1–R14).
- **Age-override finding**: `{rule: security-age-exception, file, line, message}` with code "age override"; this
  feature adds a hook-route variant of the message.
- **Hygiene plant**: an entry in `gates/plants/hygiene/plant.json` that mutates the tree and names the text the
  hygiene gate must print.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Each of the 14 hook routes in the table, put in a tracked place the rule scans, yields at least one
  "age override" finding (14 of 14), shown by the hygiene tests; R13 is shown both by a workspace-key write and by a
  write of a `.pnpmfile.` path (`cp` to it, a `>` redirect to it) and by `rm -f .pnpmfile.cjs` alone,
  R14 both by `XDG_CONFIG_HOME` and by `HOME` being set, R11 both by an `.npmrc` key and by a workflow step that
  writes `pnpmfile=` into a user config (`echo "pnpmfile=…" >> ~/.npmrc`), and R12 both by `pnpm config set` and by
  `npm config set`.
- **SC-002**: The L1-01 reproduction (a tracked `.pnpmfile.cjs` lowering `minimumReleaseAge` to 0) now fails hygiene,
  run with the gate's own command (FR-013).
- **SC-003**: The hygiene rule reports zero findings on today's tree, and zero for `--ignore-pnpmfile` and for
  comments.
- **SC-004**: Every new plant fails the hygiene gate with its expected pattern in the proof leg, and the proof leg's
  wall time grows by no more than one hygiene run per new plant (CI stays lean).

## Out of scope

- **Global and user-level pnpmfiles** (D2): a `global-pnpmfile` or `pnpmfile` set in a user's own pnpm config
  (`~/.config/pnpm/rc`, a user `.npmrc`) on a contributor's own machine, or a `.pnpmfile.*` outside the repository,
  live outside the repository and the hygiene gate cannot see them. The gate covers tracked files and the places it
  scans; a contributor's own machine is their own. CI steps are not: a tracked script or workflow step that writes
  such a setting into a user config is in scope (R11, R12; clarified 2026-12-27, analysis C3, operator answer (a)).
- Any allowance or exception for a pnpmfile (D1).
- Other follow-ups from the mission 003 landing review (#132), the nearby hygiene change #94, and #90.
- Changing which places the age-override check scans beyond adding tracked `.pnpmfile.*` files and nested
  `pnpm-workspace.yaml` files.
- A hook route the rule cannot see as text: a route name assembled by computed code at run time (for example split
  strings joined by a script) in the scanned places. The rule is textual; R13 and R14 close the named forms only,
  which include any literal `.pnpmfile.` path in the scanned text (R13) but not one assembled from parts.
- Telling a harmless mention of a `.pnpmfile.` path (an `rm` clean-up) from a write: dropped at the phase 1 gate,
  since the scanned text is judged as text, not as a parsed shell or YAML program.

## Assumptions

- The bundled pnpm stays 11.18.0 for this mission; a pnpm upgrade re-checks the hook-route table (FR-012).
- pnpm reads a pnpmfile only through the routes in the table, as far as the research found; the plan squad's round 1
  probes added R13, R14 and the Node-resolution forms of R2, spec check 2 added `HOME` to R14 and default-pnpmfile
  writes to R13 (widened at the phase 1 gate to every mention, `rm` included), the analysis C3 amendment widened R11
  to `pnpmfile=` text anywhere in the scanned places and R12 to `npm config set`, and a later finding of another route
  is a spec amendment. Probed as not a route: a `pnpm` field of `package.json`, and `config-dependencies` set by
  environment or `.npmrc`.
- No scanned place needs to name a `.pnpmfile.` path: today's workflows, actions, `package.json` scripts and
  `.npmrc` files hold none (checked 2026-12-27), so refusing the `rm` clean-up costs no current workflow. Nor does
  any scanned place hold `pnpmfile=` / `global-pnpmfile=` text or an `npm config set` (checked 2026-12-27 for the
  analysis C3 amendment), so the wider R11 and R12 keep FR-011.
- The hygiene rule keeps working on tracked files plus the root `pnpm-workspace.yaml` it already parses; reading a
  nested `pnpm-workspace.yaml` uses the same YAML parser.
- Plants follow the existing hygiene plant format and the proof leg's one-run-per-plant model.
