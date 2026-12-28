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

**Amended**: 2026-12-28, analysis C4 and C5 (`analysis-report.md` at 0b1990d), per operator C4/C5 decision (b),
relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28: "refuse any pnpmfile mention". In the scanned
places, any occurrence of the word `pnpmfile` (any case, whatever comes before or after it, `globalPnpmfile` and
`.pnpmfile.` paths included) is a finding naming the matched token. The only exceptions are the ignore forms
`ignore-pnpmfile`, `ignorePnpmfile`, `ignore_pnpmfile` and `--ignore-pnpmfile`. This one "pnpmfile mention" rule
replaces the separate scanned-text forms of R6–R13 that name a pnpmfile. R13's `configDependencies` and bare
`--config` forms, R14, the workspace-key check (FR-002) and the tracked-file check (FR-001) stay as they were.
Reason: analysis C4 found the `pnpm set` / `npm set` alias of `config set` outside R12 (a probe wrote a workspace
`pnpmfile` key and loaded the hook), and C5 found a quoted or `[]` `pnpmfile` key in an `.npmrc` outside R11 (a probe
loaded the hook). Each fix to a form list had so far left a new form out. The route table stays as the record of what
pnpm loads, with the C4 and C5 probe results in the R11 and R12 rows. US3 scenarios 3, 5, 9 and 10 and a new scenario
11, Edge Cases, FR-003, FR-004, SC-001, Out of scope and Assumptions follow.

**Amended**: 2026-12-28, analysis C6 and C7 (`analysis-report.md` at a95fd5e), per operator C6/C7 decision (a),
relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28: workflow and action files are matched on their
decoded YAML, not on their raw lines. Each file is parsed as YAML; every key and scalar value, as YAML decodes it
(escapes such as `\x66` and `\u0070` and escaped line breaks resolved, no YAML comments), is matched by the same rules
as before, and each finding carries the line the YAML parser gives for it. A workflow or action file that is not
valid YAML is a finding. A `#` inside a block or quoted scalar is content, not a comment, so it counts, a shell
comment in a `run: |` block included. Reason: analysis C6 found that the line-by-line comment rule dropped text after
a `#` that YAML and the shell treat as content (a quoted `"\" #"`, a `\ #` in a block scalar), and C7 found that YAML
escapes and escaped line breaks spell a route the raw text does not show; in both, a probe step loaded a hook and the
rule reported nothing. `package.json` scripts (already decoded by the JSON reader) and `.npmrc` files are unchanged.
US3 scenario 5 and a new scenario 12, Edge Cases, FR-003, FR-005, FR-006, SC-001, SC-003, Out of scope and
Assumptions follow. The same decision confirms, as operator-confirmed, three earlier choices of the pnpmfile mention
rule (the ignore forms are matched case-sensitively and exactly as written; a separator may come before or after the
word but not inside it, so `pnpm-file` is not a mention; the matched token is the run of letters, digits, `.`, `_`
and `-` around the occurrence) and the implementer's extra cases: `npm config get pnpmfile`, `pnpm c get pnpmfile`,
`xnpm config set pnpmfile y`, `pnpm run c set pnpmfile y` and `… && echo set pnpmfile` each give one finding.

**Amended**: 2026-12-28, spec re-approval at 2fc4186 (approvals.md row 2026-12-28T00:38:59Z), per operator Q1 (a) /
Q2 (a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28. Q1 (a): of the workflow and action
files, only `*.yml` and `*.yaml` files are decoded as YAML, and only those can give the "is not YAML" finding. Every
other scanned file under `.github/actions/` (a helper script, a README) keeps the raw-text scan it had before the
analysis C6/C7 amendment: line by line, with the same matchers (age settings, the pnpmfile mention rule, R13 and
R14); its comment rule is replaced by Q3 below. Q2 (a): obfuscation that shell quoting decodes in static
text, such as `--pnpm''file` or `$'\x70npmfile'`, is accepted residual risk, out of scope, with follow-up issue #153;
the rule does not parse shell. US3 scenario 12, Edge Cases, FR-003, FR-005, FR-006, SC-001, SC-003, Out of scope and
Assumptions follow.

**Amended**: 2026-12-28, per operator Q3 (a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28.
In a scanned file under `.github/actions/` that is not named `*.yml` or `*.yaml` (raw-text scan per Q1 (a)), every
line counts: there is no `#` comment rule, so spec 003 FR-017's YAML `#` rule no longer applies to any workflow or
action file. A shell comment such as `# pnpmfile` in such a file is a finding, and so is a route after a `#` that a
line-level rule would have taken for a comment (`echo "\" #"; pnpm install --pnpmfile x`). US3 scenario 13, Edge
Cases, FR-005, SC-001 and SC-003 follow.

**Amended**: 2026-12-28, analysis U1, U2 and I3 (`analysis-report.md` at 6cff874), per operator U1 (a), relayed by
orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28. U1 (a): a GitHub expression (`${{ … }}`) in a workflow or
action file is filled in by GitHub before the shell runs, so it is text worked out at run time; a route it spells
(`--pnpm${{ '' }}file`, `H${{ '' }}OME=`) is accepted residual risk, out of scope, with follow-up issue #153. U2: a
shell line continuation inside a word (`--pnpm\` then `file` on the next line) is named among the shell-quoting
examples of the Q2 (a) residual (#153). I3: FR-003 names `.github/workflows/*.yml` / `*.yaml`, the files the check
has scanned there since spec 003. Edge Cases, FR-003 and Out of scope follow.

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
| R11 | `pnpmfile=` / `global-pnpmfile=` (any spelling) in an `.npmrc`, or anywhere else in the scanned text, such as a step that writes it into `$HOME/.npmrc` or `$HOME/.config/pnpm/rc` (analysis C3 amendment); the key may also be quoted (`"pnpmfile"=`, `'pnpmfile' =`) or an array key (`pnpmfile[]=`) (analysis C5) | loads the named file from the `.npmrc`, or from the user config the text is written into | loaded (`.npmrc`); pnpm reads both user config files (research R-01); the quoted and `[]` keys loaded too (analysis C5 probe); `PNPMFILE=`, `globalPnpmfile=` and `global.pnpmfile=` were not loaded (refused anyway) |
| R12 | `pnpm config set pnpmfile …` / `pnpm config set global-pnpmfile …`, also with pnpm's global options before `config`, options between `config` and `set`, the alias `pnpm c`, or the top-level alias `pnpm set`; and `npm config set` / `npm set` of the same keys, in the same forms (analysis C3 amendment; aliases: analysis C4) | writes R11, R3 or a user config | follows R11; `pnpm set --location project pnpmfile hook.cjs` wrote `pnpmfile:` into `pnpm-workspace.yaml` and the next `pnpm run x` loaded the hook (analysis C4 probe); npm 10.9.9 refuses `pnpmfile` as an option for `npm config set` and `npm set` (refused anyway) |
| R13 | A run-time write of a workspace hook key: `pnpm add` / `pnpm install` with the bare `--config` flag (saves the dependency to `configDependencies`), or the key names `configDependencies`, `globalPnpmfile` or `pnpmfile:` written by a script or step; or a run-time write of a default pnpmfile: a `.pnpmfile.` path that is the target of a write (`cp` / `mv` / `ln` / `install` destination, `>` / `>>` / `tee`), or any other mention of a `.pnpmfile.` path, `rm` arguments included | writes R3–R5 into `pnpm-workspace.yaml`, or creates R1 / R2, while the job runs | `pnpm add --help` lists `--config  Save the dependency to configurational dependencies`; then as R5; `cp <hook> .pnpmfile.cjs` before `pnpm run x` loaded the hook (spec check 2 probe) |
| R14 | Config-location settings: `--userconfig` / `--globalconfig`, `--config.userconfig=` / `--config.globalconfig=`, `npm_config_userconfig` / `npm_config_globalconfig` and their `pnpm_config_*` forms (any case and separator), `XDG_CONFIG_HOME`, and `HOME` (the variable itself, not a longer name such as `PNPM_HOME`) | pnpm reads `pnpmfile=` (and any age setting) from a file the rule does not scan, such as a tracked `cfg.rc`, `<dir>/pnpm/rc`, or, through `HOME` with `XDG_CONFIG_HOME` unset, `<dir>/.config/pnpm/rc` and `<dir>/.npmrc` | `--config.userconfig=`, `npm_config_userconfig`, `npm_config_globalconfig` and `XDG_CONFIG_HOME` each loaded a hook (round 1 probe); `HOME=<dir>` loaded a hook from `<dir>/.config/pnpm/rc` and from `<dir>/.npmrc` (spec check 2 probe) |

Not a route: `pnpmfile` under the `pnpm` field of `package.json` (probed: not loaded by pnpm 11.18.0), and
`--ignore-pnpmfile` / `ignore-pnpmfile`, which turns hooks off.

The table records what pnpm loads; it is not the list of forms the rule matches in scanned text. In the scanned places
the rule has a single **pnpmfile mention** rule: any occurrence of the word `pnpmfile`, except the ignore forms, is a
finding (FR-003, FR-004). It covers every form of R6–R12 and R13's `globalPnpmfile`, `pnpmfile:` and `.pnpmfile.`
path forms, and any later form of a route that names a pnpmfile. R13's `configDependencies` and bare `--config`
forms and R14 do not hold the word, so they keep their own forms (per operator C4/C5 decision (b), relayed by
orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28).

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
or anywhere else in the scanned text, or runs `pnpm config set` / `pnpm set` / `npm config set` / `npm set` of a pnpmfile key, or `pnpm add --config`, or writes a workspace hook key or a default pnpmfile from a script (R13), or
otherwise mentions `pnpmfile` other than in an ignore form, or points pnpm at another config file or home directory
(R14), in any place the age-override check already scans. The hygiene rule fails with "age override".

**Why this priority**: these routes need a hook file too, which US1 or a tracked path would usually expose, but a hook
can live at any path, so the route itself must be refused.

**Independent Test**: put each form in a workflow step, a `package.json` script and an `.npmrc`; the hygiene rule fails
on each.

**Acceptance Scenarios**:

1. **Given** a `package.json` script `pnpm install --pnpmfile tools/hook.cjs`, **When** the hygiene rule runs,
   **Then** it fails with `[security-age-exception] package.json: age override` naming the script.
2. **Given** a workflow step with `env: npm_config_pnpmfile: tools/hook.cjs` (or `PNPM_CONFIG_PNPMFILE`, or a
   `global_pnpmfile` form), **When** the hygiene rule runs, **Then** it fails with "age override" on that line.
3. **Given** an `.npmrc` line `pnpmfile=tools/hook.cjs`, `global-pnpmfile=…`, `"pnpmfile"=tools/hook.cjs`,
   `'pnpmfile' = tools/hook.cjs` or `pnpmfile[]=tools/hook.cjs`, **When** the hygiene rule runs, **Then** it fails
   with "age override" on that line (analysis C5 amendment).
4. **Given** `--ignore-pnpmfile`, `ignore-pnpmfile`, `ignorePnpmfile` or `ignore_pnpmfile` in a script, workflow or
   `.npmrc`, **When** the hygiene rule runs, **Then** it reports no finding for it (turning hooks off is not an
   override).
5. **Given** the word `pnpmfile` only in a YAML comment (as the YAML parser defines one, outside any scalar) or an
   `.npmrc` comment, **When** the hygiene rule runs, **Then** it reports no finding (comments do not count, FR-005).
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
11. **Given** any other mention of the word `pnpmfile` in a workflow step, action, script or `.npmrc` line, such as
    `pnpm set --location project pnpmfile tools/hook.cjs`, `npm set pnpmfile x`,
    `echo '"pnpmfile"=x' >> ~/.npmrc`, `echo "pnpmfile[]=x" >> ~/.npmrc`, `echo pnpmfile`, `PNPMFILE=x` or
    `node .pnpmfile-plant.cjs`, **When** the hygiene rule runs, **Then** it fails with "age override" naming a
    pnpmfile hook route and the matched token (pnpmfile mention rule; analysis C4/C5 amendment). Only the ignore forms
    of scenario 4 give no finding. Scenarios 1–3, 9 and 10 are cases of this rule.
12. **Given** a workflow or action step whose decoded YAML holds a route that its raw text hides or seems to comment
    out, such as `- run: "echo \" #\"; pnpm install --pnpmfile tools/hook.cjs"`, a `run: |` block line
    `echo x\ # ; echo "pnpmfile=tools/hook.cjs" >> ~/.npmrc` or `echo ok # pnpmfile`, `- run: "pnpm install
    --pnpm\x66ile tools/hook.cjs"`, `- run: "echo \u0070npmfile=x >> ~/.npmrc"`, a double-quoted `run` split by an
    escaped line break inside `--pnpmfile`, or an env key `"npm_config_pnpm\x66ile": x`, **When** the hygiene rule
    runs, **Then** it fails with "age override" naming the decoded token, on the line the YAML parser gives (analysis
    C6/C7 amendment). **Given** a workflow or action `*.yml` / `*.yaml` file that is not valid YAML, **Then** it
    fails with "age override" saying the file is not YAML.
13. **Given** a file under `.github/actions/` that is not named `*.yml` or `*.yaml`, such as a helper script holding
    `pnpm install --pnpmfile tools/hook.cjs`, **When** the hygiene rule runs, **Then** it fails with "age override"
    naming the token, on that raw line, as before the decoded-YAML amendment; and such a file whose text is not YAML
    (for example `key: [unclosed`) gives no "is not YAML" finding (per operator Q1 (a), relayed by orchestrator
    session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28). In such a file every line counts, with no comment rule: a line
    `echo "\" #"; pnpm install --pnpmfile x` fails with one finding naming `--pnpmfile`, and a comment line
    `# pnpmfile` fails with one finding (per operator Q3 (a), relayed by orchestrator
    session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28).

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
- Upper case, `-` / `_` / `.` separators, quotes, `[]` and `--key value` vs `--key=value` forms all count: in
  scanned text any occurrence of the word `pnpmfile` counts, whatever surrounds it (pnpmfile mention rule).
- A tracked file such as `.pnpmfile-plant.cjs` or `specs/022-pnpmfile-age-override/` is not a default pnpmfile: only
  a path segment starting `.pnpmfile.` is (R2's Node resolution, FR-001). In scanned text the mention rule applies
  instead: `node .pnpmfile-plant.cjs` or a `specs/022-pnpmfile-age-override/` path in a step is a finding (analysis
  C4/C5 amendment).
- The ignore forms are exactly `ignore-pnpmfile`, `ignorePnpmfile`, `ignore_pnpmfile` and `--ignore-pnpmfile`, as
  written; a variable that holds one of them (`npm_config_ignore_pnpmfile`) gives no finding, and any other spelling
  is a mention.
- A clean-up step that removes a default pnpmfile (`rm -f .pnpmfile.cjs`) is a finding like any other mention:
  the rule does not judge what a command does with the path. None is needed, since a tracked pnpmfile already fails
  (FR-001).
- A bare `--config` flag of another tool is not R13; a `--config.<key>=` form is R8 or R14 only for the keys they list.
- An age setting and a hook route on the same line give one finding per kind, not a crash; the message says which.
- A separator may come before or after the word `pnpmfile`, not inside it: `pnpm-file` or `pnpm_file` is not the word
  and gives no finding (operator-confirmed with the C6/C7 decision). The ignore forms are matched case-sensitively, as
  written, and the matched token is the run of letters, digits, `.`, `_` and `-` around the occurrence (both
  operator-confirmed). A read or another command that names the key (`npm config get pnpmfile`,
  `pnpm c get pnpmfile`, `xnpm config set pnpmfile y`, `pnpm run c set pnpmfile y`, `… && echo set pnpmfile`) is a
  mention: one finding each (operator-confirmed).
- In a workflow or action file the rule reads the YAML as YAML decodes it (analysis C6/C7 amendment): a `#` inside a
  block scalar (`run: |`) or a quoted scalar is content, so text after it counts, a shell comment in a `run` block
  included (one more harmless mention, as decision (b) accepts); only a YAML comment outside any scalar does not
  count. YAML escapes (`\x66`, `\u0070`, `\"`) and escaped line breaks in a double-quoted scalar are resolved before
  matching, so a route they spell is found. A key and a value are each read whole, so an env key `HOME:` is still
  `HOME` being set (R14). An anchored value reused through an alias is read once, where it is written.
- A workflow or action file that is not valid YAML is a finding (fail closed, as for a nested `pnpm-workspace.yaml`):
  the rule cannot read what it holds. GitHub cannot run such a file either, so no working file is lost. This applies
  to `*.yml` and `*.yaml` files only (per operator Q1 (a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck,
  2026-12-28).
- Any other scanned file under `.github/actions/` (a helper script, a README, a `.json`) is not decoded as YAML and
  never gives the "is not YAML" finding; it keeps the raw-text scan, line by line, with the age-setting matcher, the
  pnpmfile mention rule, R13 and R14, as before the analysis C6/C7 amendment (per operator Q1 (a)). Every line of
  such a file counts: there is no comment rule, so a shell comment `# pnpmfile` is a finding, and so is a route after
  a `#` on its line (`echo "\" #"; pnpm install --pnpmfile x`) (per operator Q3 (a), relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28).
- Shell quoting that spells a route only once the shell decodes it (`--pnpm''file`, `--pnpm""file`,
  `$'\x70npmfile'`, or a line continuation inside a word: `--pnpm\` then `file` on the next line) is not decoded: the
  rule does not parse shell (accepted residual risk, Out of scope, #153). A YAML escaped line break is decoded
  (analysis C6/C7 amendment); a shell backslash-newline is not.
- A GitHub expression (`${{ … }}`) that spells a route only once GitHub fills it in before the shell runs
  (`--pnpm${{ '' }}file`, `H${{ '' }}OME=`) is not evaluated: it is text worked out at run time (accepted residual
  risk, Out of scope, #153; per operator U1 (a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck,
  2026-12-28).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The hygiene rule `security-age-exception` MUST fail with code "age override" on every tracked file
  that Node can resolve for the requests `.pnpmfile.cjs` or `.pnpmfile.mjs`: any listed path with a segment starting
  `.pnpmfile.` (any case), so the files themselves, `.pnpmfile.cjs.js` and files under a `.pnpmfile.cjs/` directory,
  in any directory outside `node_modules/`, whatever its content (R1, R2; D1).
- **FR-002**: The rule MUST fail with "age override" on a `pnpmfile`, `globalPnpmfile` or `configDependencies` key at
  the top level of any tracked `pnpm-workspace.yaml`, whatever the key's value, including null, empty and list
  values (R3–R5; D1).
- **FR-003**: In every place the age-override check already scans (`.github/workflows/*.yml` / `*.yaml`,
  `.github/actions/**`, the `scripts` of any `package.json`, any `.npmrc`), the rule MUST fail with "age override" on
  the text as it is decoded for use: for a workflow or action file named `*.yml` or `*.yaml`, every key and scalar
  value as YAML decodes it (escapes and escaped line breaks resolved; per operator C6/C7 decision (a), relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28), and such a file that is not valid YAML is itself a finding; for any
  other scanned file under `.github/actions/`, its raw lines, and it never gives the "is not YAML" finding (per
  operator Q1 (a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28); for a `package.json`, each
  script as JSON decodes it; for an `.npmrc`, its lines. In that text the rule fails on:
  a **pnpmfile mention**: any occurrence of the word `pnpmfile`, in any case, whatever comes before or after it
  (`--pnpmfile`, `--global-pnpmfile`, `--config.pnpmfile`, `npm_config_pnpmfile`, `NPM_CONFIG_GLOBAL-PNPMFILE`,
  `global_pnpmfile`, `globalPnpmfile`, `pnpmfile=`, `"pnpmfile"=`, `pnpmfile[]=`, `pnpmfile:`, a `pnpm config set`,
  `pnpm set`, `npm config set` or `npm set` argument, a `.pnpmfile.` path after any command, `rm` included, or the
  bare word in an `echo`), except the ignore forms of FR-004; each finding names the matched token. This one rule
  covers every scanned-text form of R6–R12 and R13's key-name and `.pnpmfile.` path forms (per operator C4/C5
  decision (b), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28; it replaces the separate R6–R13
  form lists of the analysis C3 amendment and earlier);
  a run-time write of `configDependencies`: `pnpm add` / `pnpm install` with the bare `--config` flag, or the key
  name `configDependencies` (R13); and a
  config-location setting: the `userconfig` / `globalconfig` flags and `--config.` forms, their `npm_config_*` /
  `pnpm_config_*` variables, and `XDG_CONFIG_HOME` or `HOME` being set (the variable itself, not a read such as
  `$HOME` and not a longer name such as `PNPM_HOME`) (R14).
- **FR-004**: The ignore forms `--ignore-pnpmfile`, `ignore-pnpmfile`, `ignorePnpmfile` and `ignore_pnpmfile`, as
  written, MUST NOT produce a finding, including inside a longer name such as `npm_config_ignore_pnpmfile`. They are
  the only exceptions to the pnpmfile mention rule of FR-003 (analysis C4/C5 amendment).
- **FR-005**: Comments MUST NOT count: in a workflow or action `*.yml` / `*.yaml` file, YAML comments as the YAML
  parser defines them (a `#` inside a block or quoted scalar is content and counts, a shell comment in a `run` block
  included); in an `.npmrc`, `#` / `;` comment lines as in spec 003 FR-017 (analysis C6/C7 amendment; it replaces
  the line-by-line YAML `#` rule of spec 003 FR-017 for workflow and action `*.yml` / `*.yaml` files, for age
  settings too). In any other scanned file under `.github/actions/` there are no comments: every line counts, a line
  that starts with `#` included, and spec 003 FR-017's YAML `#` rule no longer applies there either, for age settings
  too (per operator Q3 (a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28).
- **FR-006**: Each finding MUST name the file, the line where one is known (0 otherwise; in a workflow or action
  `*.yml` / `*.yaml` file, the line the YAML parser gives for the key or value, or for the line within a literal block
  scalar; in any other scanned file under `.github/actions/`, the raw line), and in its message that the cause is a
  pnpmfile hook route (or, for R14, a config-location route, or a workflow or action `*.yml` / `*.yaml` file that is
  not YAML), so it can be told apart from an age-setting finding.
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
  `npm config set`. The pnpmfile mention rule is also shown by the analysis C4 and C5 forms
  (`pnpm set --location project pnpmfile y`, `npm set pnpmfile y`, `"pnpmfile"=x`, `'pnpmfile' = x` and
  `pnpmfile[]=x` in an `.npmrc` and in a workflow `echo`) and by a bare mention (`echo pnpmfile`), each with the
  matched token in its message, and by no finding for each of the four ignore forms (FR-004). Decoded YAML is shown by
  the analysis C6 and C7 probe forms (US3 scenario 12), each one finding, and by a workflow that is not YAML; the
  raw-text scan of a non-YAML action file by a helper file holding a route (one finding on its raw line) and by a
  non-YAML action file whose text is not YAML (no "is not YAML" finding) (US3 scenario 13, operator Q1 (a)); and in
  such a file, by `echo "\" #"; pnpm install --pnpmfile x` (one finding, token `--pnpmfile`) and a `# pnpmfile`
  comment line (one finding) (US3 scenario 13, operator Q3 (a)).
- **SC-002**: The L1-01 reproduction (a tracked `.pnpmfile.cjs` lowering `minimumReleaseAge` to 0) now fails hygiene,
  run with the gate's own command (FR-013).
- **SC-003**: The hygiene rule reports zero findings on today's tree, and zero for the ignore forms of FR-004
  (`--ignore-pnpmfile` among them) and for comments (YAML comments as the parser defines them in `*.yml` / `*.yaml`
  workflow and action files; `.npmrc` comments). Other files under `.github/actions/` have no comment rule (operator
  Q3 (a)).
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
  which include any literal `.pnpmfile.` path in the scanned text (R13) but not one assembled from parts. YAML
  escapes and escaped line breaks in a workflow or action file are not computed code: the YAML is decoded before
  matching (analysis C6/C7 amendment).
- Telling a harmless mention of a `.pnpmfile.` path (an `rm` clean-up) from a write: dropped at the phase 1 gate,
  since the scanned text is judged as text, not as a parsed shell program. Workflow and action files are decoded as
  YAML first (analysis C6/C7 amendment), but what a shell command does with the decoded text is not judged.
- Shell-quoting obfuscation in static text: a route that only appears once the shell decodes its quoting, such as
  `--pnpm''file`, `--pnpm""file`, `$'\x70npmfile'` or a line continuation inside a word (`--pnpm\` then `file` on
  the next line, in a `run: |` block or a `package.json` script), gives no finding. The rule does not parse shell;
  this is accepted residual risk, with follow-up issue #153 (per operator Q2 (a), relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28). YAML escapes are still decoded (analysis C6/C7 amendment); shell
  escapes and quotes are not.
- GitHub expressions in a workflow or action file: a route that only appears once GitHub fills in a `${{ … }}`
  expression before the shell runs, such as `--pnpm${{ '' }}file` or `H${{ '' }}OME=`, gives no finding. The
  expression is text worked out at run time, like computed code; the rule does not evaluate expressions. This is
  accepted residual risk, with follow-up issue #153 (per operator U1 (a), relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28).
- Telling a harmless mention of the word `pnpmfile` (an `echo`, a path such as `.pnpmfile-plant.cjs`) from a
  setting: dropped by the analysis C4/C5 amendment (operator decision (b), relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28). Only the four ignore forms are exempt; any other mention is removed
  or reworded.

## Assumptions

- The bundled pnpm stays 11.18.0 for this mission; a pnpm upgrade re-checks the hook-route table (FR-012).
- pnpm reads a pnpmfile only through the routes in the table, as far as the research found; the plan squad's round 1
  probes added R13, R14 and the Node-resolution forms of R2, spec check 2 added `HOME` to R14 and default-pnpmfile
  writes to R13 (widened at the phase 1 gate to every mention, `rm` included), the analysis C3 amendment widened R11
  to `pnpmfile=` text anywhere in the scanned places and R12 to `npm config set`, analysis C4 and C5 found the
  `pnpm set` alias and quoted or `[]` `.npmrc` keys and replaced the scanned-text form lists with the pnpmfile mention
  rule, and a later finding of another route is a spec amendment (a new form of a route that names a pnpmfile is
  already a mention). Probed as not a route: a `pnpm` field of `package.json`, and `config-dependencies` set by
  environment or `.npmrc`.
- No scanned place needs to name a `.pnpmfile.` path: today's workflows, actions, `package.json` scripts and
  `.npmrc` files hold none (checked 2026-12-27), so refusing the `rm` clean-up costs no current workflow. Nor does
  any scanned place hold `pnpmfile=` / `global-pnpmfile=` text or an `npm config set` (checked 2026-12-27 for the
  analysis C3 amendment), so the wider R11 and R12 keep FR-011. No scanned place holds the word `pnpmfile` at all
  outside comments (checked 2026-12-28 with `git grep -i` over workflows, actions and `.npmrc` files and a read of
  every tracked `package.json` `scripts`, for the analysis C4/C5 amendment), so the mention rule keeps FR-011. Today's
  workflow and action files are valid YAML, and their decoded keys and values hold no age setting, `pnpmfile`,
  `configDependencies`, bare `--config`, R14 flag or variable, or `HOME` / `XDG_CONFIG_HOME` assignment (checked
  2026-12-28 by decoding each with the repository's `yaml` package, for the analysis C6/C7 amendment), so decoded
  matching keeps FR-011. Every tracked file under `.github/workflows/` and `.github/actions/` today is a `*.yml` file
  (checked 2026-12-28 with `git ls-files`, for the operator Q1 (a) amendment), so the raw-text scan of other action
  files changes no finding today.
- The hygiene rule keeps working on tracked files plus the root `pnpm-workspace.yaml` it already parses; reading a
  nested `pnpm-workspace.yaml`, and decoding workflow and action files, use the same YAML parser.
- Plants follow the existing hygiene plant format and the proof leg's one-run-per-plant model.
