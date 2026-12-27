# Research: Treat pnpmfile hooks as an age override

Feature: `specs/022-pnpmfile-age-override` · Spec approved at the spec gate of `approvals.md` (2026-12-27T20:25:00Z),
whose note records that D1 (never allow) and D2 (global and user pnpmfiles out of scope) were decided by the operator.

## R-01 Hook routes in the bundled pnpm (FR-012)

**Decision**: the spec's table R1–R14 is the list the rule covers (R13, R14 and R2's Node-resolution forms added by
the plan squad, round 1). Re-checked on 2026-12-27 against the bundled pnpm 11.18.0 (`package.json`
`packageManager`). A unit case in `scripts/supply-chain/workspace.test.mjs` takes the part of `packageManager`
before the first `+` (the field holds `pnpm@11.18.0+sha512.<hash>` today; a value with no `+` is compared whole),
asserts that it equals `pnpm@11.18.0` and fails, pointing here, when it changes, so a pnpm upgrade cannot land
without re-running this method (FR-012; operator decision on PLAN-ARCHITECTURE-1-005). The `+sha512.<hash>` suffix
is not compared: it identifies the same release, and every version change changes the part before `+`.

**Method** (repeatable after a pnpm upgrade):

1. Source: in the bundled `pnpm.mjs`, `requireHooks` (hooks/pnpmfile) loads, in order, `globalPnpmfile`, then — only
   when no `pnpmfile` is configured and `--ignore-pnpmfile` is not set — `.pnpmfile.mjs`, else `.pnpmfile.cjs`, from
   the lockfile/project root, then every configured `pnpmfile` (string or list). The default file is pushed as the
   request `.pnpmfile.cjs` and a non-`.mjs` path is loaded with `require`, so Node's CommonJS resolution applies:
   `X`, `X.js`, `X.json`, `X.node`, then `X/` as a directory (`package.json` `main`, `index.js`); on a
   case-insensitive file system any case resolves.
   `calcPnpmfilePathsOfPluginDeps` adds `pnpmfile.mjs`, else `pnpmfile.cjs`, of every `configDependencies` entry
   whose name starts with `pnpm-plugin-` or `@pnpm/plugin-`, or contains `/pnpm-plugin-`. `pnpm add --help` lists
   `--config  Save the dependency to configurational dependencies`, so `pnpm add --config <name>` writes
   `configDependencies` at run time (R13). The config reader takes `userconfig`, `globalconfig` and
   `XDG_CONFIG_HOME` as the locations of the rc files it reads `pnpmfile=` from, and with `XDG_CONFIG_HOME` unset
   falls back to `$HOME/.config/pnpm/rc` and reads `$HOME/.npmrc` (R14).
2. Probe: an empty project with `packageManager: pnpm@11.18.0`; a hook that writes a marker file when it is loaded and
   sets `minimumReleaseAge` to 0 in `updateConfig`; each route applied alone; commands `pnpm install
   --lockfile-only --offline`, `pnpm config get minimumReleaseAge` and `pnpm run <script>`. Plan squad round 1 re-ran
   it under `pnpm run x` for the rows marked (round 1).

**Results**:

| Route | install | config get | Notes |
|---|---|---|---|
| `.pnpmfile.cjs` | loaded | loaded, printed 0 | also loaded by `pnpm run` |
| `.pnpmfile.mjs` | tried first (an ESM file is imported) | tried | |
| directory `.pnpmfile.cjs/index.js`; root `.pnpmfile.cjs.js` (round 1) | loaded | loaded, 0 | Node resolution of the default request (R2) |
| workspace `pnpmfile` (string, list) | loaded | loaded, 0 | |
| workspace `globalPnpmfile` | loaded | loaded, 0 | |
| workspace `global-pnpmfile`, `config-dependencies` (kebab case) | not read | not read | pnpm 11 reads camelCase workspace keys only |
| workspace `configDependencies: {}` | no load, no error | | an entry with a plugin name loads its pnpmfile (source; needs the registry to probe) |
| `--pnpmfile`, `--pnpmfile=`, `--global-pnpmfile`, `--config.pnpmfile=` | loaded | (flag not accepted by `config get`) | |
| `npm_config_pnpmfile`, `NPM_CONFIG_PNPMFILE`, `npm_config_global_pnpmfile` | loaded | loaded (printed 20160: hook ran after the value was read) | loading is the risk, not the printed value |
| `npm_config_global-pnpmfile`, `NPM_CONFIG_GLOBAL-PNPMFILE` (round 1) | loaded under `run` | | separators vary (R9) |
| `pnpm_config_pnpmfile`, `PNPM_CONFIG_PNPMFILE`, `pnpm_config_global_pnpmfile` | loaded | loaded, 0 | |
| `pnpm_config_global-pnpmfile` (round 1) | not loaded under `run` | | refused anyway: the matcher is separator-tolerant (R-02) |
| `pnpm add --config <name>` | writes `configDependencies` (from `--help`) | | then as R5; not probed end to end (needs the registry) (R13) |
| `pnpm_config_config_dependencies=…`, `config-dependencies=` in `.npmrc` | | `config get configDependencies` printed `undefined` | not routes |
| `--config.userconfig=<rc>`, `npm_config_userconfig=<rc>`, `npm_config_globalconfig=<rc>`, `XDG_CONFIG_HOME=<dir>` with `<dir>/pnpm/rc` (round 1) | loaded under `run` (the rc holds `pnpmfile=`) | | R14; the rc's name is not `.npmrc`, so the rule never scans it |
| `--userconfig <rc>` | not loaded | | refused anyway (R14 lists the flag) |
| `HOME=<dir>` with `<dir>/.config/pnpm/rc`, or with `<dir>/.npmrc`, holding `pnpmfile=` (spec check 2; `XDG_CONFIG_HOME` and `NPM_CONFIG_USERCONFIG` unset) | loaded under `run`; control (`HOME` at an empty directory) not loaded | | R14; the rule never scans a file named `rc` (a tracked `<dir>/.npmrc` is also caught by R11, the `rc` file is not) |
| `cp <hook> .pnpmfile.cjs` in the same shell before `pnpm run x` (spec check 2) | loaded under `run` | | R13, default-pnpmfile write: the hook file has no `.pnpmfile.` name until the job runs |
| `.npmrc` `pnpmfile=`, `global-pnpmfile=` | loaded | loaded | |
| `package.json` `pnpm.pnpmfile` | not loaded | not loaded | not a route |
| `--ignore-pnpmfile` with `.pnpmfile.cjs` | not loaded | not loaded | turns hooks off |

**Gate exposure (round 1)**: `pnpm run` loads a root `.pnpmfile.cjs` before the script starts, and
`pnpm --ignore-pnpmfile run x` / `pnpm run --ignore-pnpmfile x` exit 1 with `Unknown option: 'ignore-pnpmfile'`;
`pnpm_config_ignore_pnpmfile=true` does not stop the load; `ignorePnpmfile: true` in `pnpm-workspace.yaml` does, but
the pull request that adds a hook can remove it. See R-06.

**Alternatives considered**: trusting the issue's list only (misses `.pnpmfile.mjs`, `globalPnpmfile`, the flag and
environment routes); reading only pnpm's docs (they lag the bundled version).

## R-02 What counts as a hook-route setting in scanned text (settles SPEC-1-02)

**Decision**: a finding needs a *setting* that names a pnpmfile to load, not a bare mention of the word. Matched, case
insensitive, outside comments, in the places FR-003 lists:

- a flag: `--pnpmfile`, `--global-pnpmfile` / `--globalPnpmfile` / `--global_pnpmfile`, each also after `--config.`;
- an environment variable, separator-tolerant and case-insensitive: `(npm|pnpm)_config_(global[-_.]?)?pnpmfile`
  (so `npm_config_global-pnpmfile` and `NPM_CONFIG_GLOBAL-PNPMFILE` match), in a workflow `env:` block, an
  `export` / inline assignment or a script;
- R12, `pnpm|npm [global options] config|c [config options] set [flags] pnpmfile|global-pnpmfile|globalPnpmfile`,
  all in the same command segment: each global or config option a word starting with `-` (`--dir`, `-C`, `-w`,
  `--filter=a`, `-r`, `--location`, `-g`), optionally followed by one value word not starting with `-`, unquoted
  (`--dir x`, `--location project`) or single- or double-quoted and possibly holding spaces (`-C "a b"`); `[flags]`
  after `set` any run of words before the key in the segment, so `pnpm config set --location project pnpmfile y`
  matches (analysis I3: this is how the code reads it); `pnpm` / `npm`, `config` and `c` as whole words (contract
  R12 lists matches and non-matches). `npm config set` of these keys was added by the analysis C3 amendment
  (operator answer (a)); whether npm accepts the key was not probed, and it is refused either way. Global options were added on the operator
  decision in approvals.md row 2026-12-27T21:53:42Z (`R1-03 widen matcher`; phase 1 review R1-03); config options,
  the `pnpm c` alias and quoted values (ARCH-004) at the phase 1 gate, per operator R1-03 decision, applied by
  orchestrator session_01PdRUzLLMTUsYhrGHpfXHck;
- R11, a key `pnpmfile` or `global-pnpmfile` (any of the spellings) followed by optional spaces and `=`, anywhere in
  a scanned line or script, not preceded by a name character, `-`, `_` or `.` (so not `ignore-pnpmfile=`; `--pnpmfile=`
  and `npm_config_pnpmfile=` stay flag and variable findings). Before the analysis C3 amendment this matched only an
  `.npmrc` key at the start of a line, which missed a step such as `echo "pnpmfile=tools/hook.cjs" >> ~/.npmrc` or
  `printf "global-pnpmfile=x\n" > "$HOME/.npmrc"`: pnpm reads `$HOME/.npmrc` and `$HOME/.config/pnpm/rc` (R-01), so
  such a step loads a hook in CI;
- R13, `pnpm add` / `pnpm install` / `pnpm i` with the bare `--config` flag (`--config` not followed by `.`, a name
  character or `-`), matched only inside that pnpm command's segment (up to `&&`, `||`, `;`, `|` or the end of the
  line), so `vitest run --config gates/vitest.config.ts` (`package.json` `test:no-io`, `test:data-driven`) and
  `cem analyze --config …` (`packages/mission-ui/package.json`) never match;
- R13, the workspace key names written by a script or step: the exact camelCase words `configDependencies` and
  `globalPnpmfile`, and `pnpmfile` used as a YAML key (`pnpmfile` followed by optional spaces and `:`, not preceded
  by a name character, `-`, `_` or `.`, so `npm_config_pnpmfile:` and `ignorePnpmfile:` are not this form);
- R14, config-location settings: the flags `--userconfig` / `--globalconfig` and `--config.userconfig` /
  `--config.globalconfig` (space or `=`), the variables `(npm|pnpm)_config_(user|global)[-_.]?config` (any case),
  and `XDG_CONFIG_HOME` or `HOME` being set (followed by `=` or `:`, or after `export`), not a read such as
  `$XDG_CONFIG_HOME` or `$HOME`; `HOME` only as the whole name (not preceded by a name character, so `PNPM_HOME`,
  `JAVA_HOME` and `XDG_CONFIG_HOME` are not a `HOME` match);
- R13, default-pnpmfile writes (spec check 2, SPEC-2-02; amended at the phase 1 gate): a path with a segment
  starting `.pnpmfile.` (any case; the FR-001 test), anywhere in the text outside comments, whatever command it
  belongs to. The write forms (`cp` / `mv` / `ln` / `install` destination, `>` / `>>` / `tee`) are all covered by
  "any mention", so no shell or command parser is needed; `rm -f .pnpmfile.cjs` matches too.

Overlapping matches on the same span give one finding: the longer token wins (`--globalPnpmfile` is a flag finding,
not also an R13 key-name finding; a workflow key `npm_config_pnpmfile:` is an environment-variable finding only).

Not matched: `--ignore-pnpmfile`, `ignore-pnpmfile=`, `npm_config_ignore_pnpmfile`, `ignorePnpmfile:` (FR-004), the
word `pnpmfile` with no `.pnpmfile.` path (in an `echo`, say), `$HOME` / `${HOME}` / `PNPM_HOME`, and another
tool's `--config <file>`. Today's tree has none of the R13 / R14 forms, no `HOME` assignment and no `.pnpmfile.`
path in the scanned places (checked 2026-12-27 with `git ls-files` and `grep`, and again at the phase 1 gate
amendment), and no `pnpmfile=` / `global-pnpmfile=` text or `npm config set` (checked 2026-12-27 with `git grep` for
the analysis C3 amendment), so FR-011 holds.

**Rationale**: the existing age check matches the setting name anywhere because no harmless use of
`minimum-release-age` exists in a script; `pnpmfile` does have harmless uses (`--ignore-pnpmfile`, the word in an
`echo`), and a false positive blocks every commit. For `.pnpmfile.` paths the operator first chose (SPEC-2-02 (a)) to keep only
the `rm` clean-up harmless and refuse every other mention. At the phase 1 gate (2026-12-27, option 2 "Drop the rm
exemption", typed in the orchestrator session and relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck) the
operator dropped that exemption: every mention is refused, `rm` included. Reason: phase 1 review rounds 1–3
(`reviews/phase-1/round-1.md` … `round-3.md`; ARCH-001, ARCH-002, ARCH-005, R1-01, R2-01, R3-01) each found a new way
to make a write look like an `rm` argument to a line-by-line text scan (command substitution, a newline or shell line
continuation, YAML scalar folding); deciding what a command does needs a shell and YAML parser, which a textual rule
does not have. No scanned place names a `.pnpmfile.` path today, so the wider match costs nothing (FR-011). For
`pnpmfile=` text the operator answered analysis C3 with (a) "refuse it" (typed in the orchestrator session on
2026-12-27, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck): a setting written into a user config by a CI
step is in scope, since D2 covers only a contributor's own machine; the key followed by `=` has no harmless use in
the scanned places, so it matches anywhere on the line, as does `npm config set` of the key. All
fourteen routes still match (SC-001). The R13 key names and R14 variables have no harmless use in the scanned
places today, so they match as names; the bare `--config` flag has (other tools), so it is scoped to the pnpm
command.

**Alternatives considered**: any occurrence of `pnpmfile` (false positives on `--ignore-pnpmfile` and clean-up
scripts); an allow-list of harmless forms (larger, and the forms that load a hook are the closed set); an `rm`
exemption for `.pnpmfile.` paths (SPEC-2-02 (a); dropped at the phase 1 gate after three review rounds each found a
bypass); recording a step that writes `pnpmfile=` into a user config as accepted residual risk (analysis C3
option 2, not chosen).

## R-03 Workspace keys (settles SPEC-1-01 and SPEC-1-03)

**Decision**:

- The keys refused are exactly `pnpmfile`, `globalPnpmfile` and `configDependencies`, at the top level, with any
  value (null, empty, string, list, map). Kebab or snake spellings in a workspace file are not read by pnpm 11
  (R-01), so they are not findings; the spec's edge case on spellings applies to scanned text (R-02), not to
  workspace keys.
- A parsed document that is not a plain object (a missing file, an empty or comments-only document, a scalar or a
  list) has no keys: `checkWorkspaceHookKeys` returns no finding for it and never throws. Today
  `scripts/check-hygiene.mjs` leaves the root `workspace` null for a missing or empty file and still runs its checks
  (review round 5, R5-02), so a throw there would turn the existing "age override" finding into a fail-closed exit 2
  (FR-011).
- Every tracked `pnpm-workspace.yaml` is read: the root one (already parsed by the rule) and any nested one. A nested
  one is parsed the same way (`parseDocument`, merge keys resolved). A nested one that is not YAML gives
  `age override: <path> is not YAML, so its hook keys cannot be read` (fail closed, like the root's "is not YAML"
  finding). The root keeps its one existing "is not YAML" finding and gets no second one.
- A nested workspace file is checked for the three keys only. Its own `minimumReleaseAge` is outside this mission's
  scope (spec Out of scope); none is tracked today. Noted as a candidate follow-up for the landing pass.

**Rationale**: matches what pnpm reads; avoids a crash or a silent skip on a broken nested file.

## R-04 Plants and the proof budget (settles SPEC-1-04)

**Decision**: four new hygiene plants, one per route group (FR-009), appended after the 23 existing plants of
`gates/plants/hygiene/plant.json`. Their expected patterns are the ones in `contracts/hygiene-findings.md` (Plant
patterns); this table names the overlays only:

| Plant | Overlay |
|---|---|
| P1 tracked pnpmfile (and tamper proof) | generator writes a NEW untracked root `.pnpmfile.cjs` (exactly that target) whose code, if pnpm ever loads it, deletes itself (`require('fs').unlinkSync(__filename)`) and exports no hooks |
| P2 workspace key | one edit of `pnpm-workspace.yaml`: add `configDependencies: {}` after `minimumReleaseAge: 20160` |
| P3 flag | one edit of the root `package.json` `storybook` script: append `--pnpmfile .pnpmfile-plant.cjs` (the name does not start `.pnpmfile.`, so FR-001 does not fire on it) |
| P4 environment variable | one edit of `.github/workflows/ci.yml`: add an `npm_config_pnpmfile` env entry to the hygiene step |

**No ci.yml line numbers in plant patterns.** A workflow finding prints `file:line`, and the proof leg matches the
pattern as a plain substring (`scripts/gate-proof/lib.mjs`), so a line number in a pattern would break `proof
(hygiene)` on any edit above the hygiene step. P4's pattern is therefore the message part alone (operator decision
on PLAN-CI-PERF-1-001), unique among the plants; it gives up the rule-id-and-path convention for this one plant
(FR-009).

**Plant patterns stay out of the clean output.** The proof leg fails when any plant pattern appears in the clean
run, which is the whole gate command including `pnpm test:scripts` (`scripts/gate-proof/lib.mjs`). Test titles and
any text a passing test prints never quote a rule message (the rule recorded in `scripts/hygiene/hygiene.test.mjs`);
patterns in tests are assembled from parts. Checked locally with `node scripts/gate-proof.mjs leg --gate hygiene`
(`docs/ci.md` § Running the gates locally; commit first, it restores from HEAD).

**Plant descriptor test.** `scripts/hygiene/hygiene.test.mjs` deep-equals every plant pattern and indexes plants by
position; the four contract patterns are appended to its list (assembled from parts, as the existing entries), the
existing index checks stay valid, and new assertions check P1's generator writes exactly `.pnpmfile.cjs` and holds
the self-delete, and P2–P4 have one edit each. It changes in the same commit as `plant.json`.

**Safety of the plants in CI**: the gate command runs the detectors with `node` before any `pnpm` command (R-06),
so a planted hook is never loaded before the finding stops the command. P1 is the tamper proof: if a later change
put a `pnpm` command first again, pnpm would load P1's hook, the file would vanish, the finding would not print and
the proof leg would fail. `scripts/gate-proof/lib.mjs` `restorePlant` removes generated targets with `force`, so a
deleted target restores cleanly. P2 keeps `configDependencies: {}` (accepted by pnpm with no registry access), so
the plant stays harmless even when pnpm runs.

**Budget**: the latest recorded run (`docs/ci.md`, run 51049836905) took 30 s for the hygiene gate and 105 s for its
proof leg with 23 plants, about 4.6 s a plant, under a 10-minute leg timeout. (The Performance budgets row, 84 s for
17 plants, is stale; Design 6 corrects it.) Four plants add about 20 s: ≈125 s for 27 plants. SC-004 is checked as
written: each planted run of P1–P4 stops at `node scripts/check-hygiene.mjs`, so the leg grows by at most four
planted runs; the 10-minute timeout is the outer bound.

**Alternatives considered**: one plant per route (14 plants, ≈65 s more for no extra proof of the code path); an
`.npmrc` plant (pnpm would load the named file if it ran); a separate tamper plant (P1 already proves it); P4 in a
new generated file under `.github/actions/` (fork option (b), not chosen).

## R-05 Where the code goes

**Decision**: extend `scripts/supply-chain/workspace.mjs` (`checkAgeOverrides` gains the R-02 matchers; a new
`checkWorkspaceHookKeys(parsed, file)` for R-03; a new `checkPnpmfiles(files)` for FR-001) and wire them in
`securityAgeExceptionFindings` in `scripts/check-hygiene.mjs`, where `files` already lists tracked and untracked,
non-ignored files. Node built-ins only in the library, as today; `yaml` stays in the hygiene script. The two new
exports extend the Library table of `specs/003-security-age-exceptions/contracts/cli.md` (this feature's contract
lists them).

`checkPnpmfiles` refuses any listed path outside `node_modules/` with a segment matching `/^\.pnpmfile\./i` (R2's
Node resolution: the file, `.pnpmfile.cjs.js`, files under a `.pnpmfile.cjs/` directory, any case).

**Rationale**: the age-override code and its tests already live there; one rule, one code.

## R-06 The gate checks before pnpm runs (FR-013)

**Decision**: the hygiene gate step (`.github/workflows/ci.yml`) and every hygiene plant's `ciCommand` become
`node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs && pnpm test:scripts && pnpm test:terminology`.
The detectors run with `node` directly (the `package.json` `hygiene` script, kept for local use, is the same two
commands), so no pnpm command, and so no pnpmfile, runs before the check; when the check fails, `&&` stops the
command before the first `pnpm`. The hygiene job keeps its setup (pinned pnpm, locked fetch of `yaml` and `ajv`, no
`pnpm install`).

**Rationale**: a hook loaded by `pnpm hygiene` runs with the gate's secrets in its environment and can untrack or
delete itself, so the gate would pass (round 1 probe). `pnpm --ignore-pnpmfile run` is rejected by pnpm 11.18.0
(`Unknown option`), the environment form does not stop the load, and `ignorePnpmfile: true` in the workspace file can
be removed by the same pull request (R-01, Gate exposure).

**Proof**: P1 (R-04) is a self-deleting hook that must still be reported; `scripts/hygiene/hygiene.test.mjs` asserts
the plants' single `ciCommand` starts with the two `node` detector commands before any `pnpm`, and `gate-proof.mjs
coverage` already binds the ci.yml step to the plants' `ciCommand`, so both change in one commit. Quickstart step 3
runs the real gate command.

**Residual (outside this gate)**: the other gate jobs run `pnpm install --frozen-lockfile`, which loads a hook in the
same pull request; they hold no registry credential (ci.yml header), and the failing hygiene gate blocks the merge.
Recorded in plan § Risks for the landing review.

**Alternatives considered**: `pnpm --ignore-pnpmfile` (rejected by pnpm for `run`); `pnpm_config_ignore_pnpmfile`
(does not stop the load); `ignorePnpmfile: true` in the workspace file (removable by the same change).
