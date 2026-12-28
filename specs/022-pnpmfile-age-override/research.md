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
   it under `pnpm run x` for the rows marked (round 1). The analysis run of 2026-12-27 (`analysis-report.md`, C4 and
   C5) re-ran it under `pnpm run x` with `HOME` at an empty scratch directory and `XDG_CONFIG_HOME` empty, and npm
   10.9.9 for the `npm` forms, for the rows marked (analysis C4) / (analysis C5).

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
| `pnpm_config_global-pnpmfile` (round 1) | not loaded under `run` | | refused anyway: a pnpmfile mention (R-02) |
| `pnpm add --config <name>` | writes `configDependencies` (from `--help`) | | then as R5; not probed end to end (needs the registry) (R13) |
| `pnpm_config_config_dependencies=…`, `config-dependencies=` in `.npmrc` | | `config get configDependencies` printed `undefined` | not routes |
| `--config.userconfig=<rc>`, `npm_config_userconfig=<rc>`, `npm_config_globalconfig=<rc>`, `XDG_CONFIG_HOME=<dir>` with `<dir>/pnpm/rc` (round 1) | loaded under `run` (the rc holds `pnpmfile=`) | | R14; the rc's name is not `.npmrc`, so the rule never scans it |
| `--userconfig <rc>` | not loaded | | refused anyway (R14 lists the flag) |
| `HOME=<dir>` with `<dir>/.config/pnpm/rc`, or with `<dir>/.npmrc`, holding `pnpmfile=` (spec check 2; `XDG_CONFIG_HOME` and `NPM_CONFIG_USERCONFIG` unset) | loaded under `run`; control (`HOME` at an empty directory) not loaded | | R14; the rule never scans a file named `rc` (a tracked `<dir>/.npmrc` is also caught by R11, the `rc` file is not) |
| `cp <hook> .pnpmfile.cjs` in the same shell before `pnpm run x` (spec check 2) | loaded under `run` | | R13, default-pnpmfile write: the hook file has no `.pnpmfile.` name until the job runs |
| `.npmrc` `pnpmfile=`, `global-pnpmfile=` | loaded | loaded | |
| `.npmrc` `"pnpmfile"=hook.cjs`, `'pnpmfile' = hook.cjs`, `pnpmfile[]=hook.cjs` (analysis C5) | loaded under `run` | | pnpm's ini reader takes quoted and array keys; R11 |
| `.npmrc` `PNPMFILE=`, `globalPnpmfile=`, `global.pnpmfile=` (analysis C5) | not loaded under `run` | | refused anyway (pnpmfile mention) |
| `pnpm set --location project pnpmfile hook.cjs` (analysis C4) | writes `pnpmfile: hook.cjs` into `pnpm-workspace.yaml`; the next `pnpm run x` loaded the hook | | `pnpm help set` prints the `pnpm config set` usage: a top-level alias; R12 then R3 |
| `npm config set pnpmfile …`, `npm set pnpmfile …` (npm 10.9.9; analysis C4) | refused by npm: "`pnpmfile` is not a valid npm option" | | no hook loaded today; refused anyway (pnpmfile mention) |
| `package.json` `pnpm.pnpmfile` | not loaded | not loaded | not a route |
| `--ignore-pnpmfile` with `.pnpmfile.cjs` | not loaded | not loaded | turns hooks off |

**Gate exposure (round 1)**: `pnpm run` loads a root `.pnpmfile.cjs` before the script starts, and
`pnpm --ignore-pnpmfile run x` / `pnpm run --ignore-pnpmfile x` exit 1 with `Unknown option: 'ignore-pnpmfile'`;
`pnpm_config_ignore_pnpmfile=true` does not stop the load; `ignorePnpmfile: true` in `pnpm-workspace.yaml` does, but
the pull request that adds a hook can remove it. See R-06.

**Alternatives considered**: trusting the issue's list only (misses `.pnpmfile.mjs`, `globalPnpmfile`, the flag and
environment routes); reading only pnpm's docs (they lag the bundled version).

## R-02 What counts as a hook-route setting in scanned text (settles SPEC-1-02)

**Decision** (amended 2026-12-28 for analysis C4 and C5, per operator C4/C5 decision (b), relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28): in the places FR-003 lists, outside comments, a finding is either a
**pnpmfile mention** or one of the R13 / R14 forms that do not hold the word:

- **Pnpmfile mention** (the single scanned-text rule for every route form that names a pnpmfile): any occurrence of
  `pnpmfile`, case-insensitive, whatever comes before or after it (a separator, a quote, `[]`, `--`, `.`, a letter as
  in `globalPnpmfile`, or nothing). It covers R6–R8 (`--pnpmfile`, `--global-pnpmfile` / `--globalPnpmfile` /
  `--global_pnpmfile`, each also after `--config.`), R9–R10 (`npm_config_*` / `pnpm_config_*` pnpmfile variables in
  any case and separator), R11 (`pnpmfile=` / `global-pnpmfile=` in any spelling anywhere on a line, and the quoted
  and `[]` keys of analysis C5), R12 (`pnpm` / `npm` `config set`, `c set` and the `set` alias of analysis C4, with
  any options, since the key itself is a mention) and R13's `globalPnpmfile`, `pnpmfile:` and `.pnpmfile.` path
  forms (any command, `rm` included). The finding names the token holding the occurrence: the longest run of
  letters, digits, `-`, `_` and `.` around it (contract, Matched tokens).
- **Exceptions**: only the ignore forms `ignore-pnpmfile`, `ignorePnpmfile`, `ignore_pnpmfile` and
  `--ignore-pnpmfile`, as written (an occurrence directly preceded by `ignore-`, `ignore_`, or `ignore` before
  `Pnpmfile`), including inside a longer name (`npm_config_ignore_pnpmfile`). Any other spelling is a mention.
- R13 without the word: `pnpm add` / `pnpm install` / `pnpm i` with the bare `--config` flag (`--config` not followed
  by `.`, a name character or `-`), matched only inside that pnpm command's segment (up to `&&`, `||`, `;`, `|` or
  the end of the line), so `vitest run --config gates/vitest.config.ts` (`package.json` `test:no-io`,
  `test:data-driven`) and `cem analyze --config …` (`packages/mission-ui/package.json`) never match; and the exact
  camelCase word `configDependencies`.
- R14, config-location settings (unchanged): the flags `--userconfig` / `--globalconfig` and `--config.userconfig` /
  `--config.globalconfig` (space or `=`), the variables `(npm|pnpm)_config_(user|global)[-_.]?config` (any case),
  and `XDG_CONFIG_HOME` or `HOME` being set (followed by `=` or `:`, or after `export`), not a read such as
  `$XDG_CONFIG_HOME` or `$HOME`; `HOME` only as the whole name (not preceded by a name character, so `PNPM_HOME`,
  `JAVA_HOME` and `XDG_CONFIG_HOME` are not a `HOME` match).

Overlapping matches on the same span give one finding: the longer token wins. Two different tokens on one line
(`--pnpmfile .pnpmfile.cjs`) give two findings; the same token twice gives one.

**Decoded YAML for workflows and actions** (amended 2026-12-28 for analysis C6 and C7, per operator C6/C7 decision
(a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28): the "scanned text" of a workflow or action
file is its decoded YAML, not its raw lines. Each file is parsed with the `yaml` package (2.9.1, already loaded by
`scripts/check-hygiene.mjs`); every scalar node, key or value, is matched as YAML decodes it, split at its newlines,
each decoded line matched as a scanned line was before; keys read as `<key>:`; non-string scalars as their source
text; aliases not followed. Lines come from the node ranges: a literal block scalar's decoded line `i` is on the
header line + 1 + `i`, any other scalar's hits on its start line. Parse errors (also `MULTIPLE_DOCS`, `DUPLICATE_KEY`)
give one "is not YAML" finding for the file, fail closed as R-03. Probed 2026-12-28 with `yaml` 2.9.1: a `run: |`
block's node range starts on the `run:` line and its value holds `#` and everything after it; `"pnpm install
--pnpm\x66ile t"` decodes to `pnpm install --pnpmfile t`; the three tracked files (`.github/workflows/ci.yml`,
`.github/workflows/contract-drift.yml`, `.github/actions/node/action.yml`) parse with no error or warning, and their
decoded scalars hold no age setting, `pnpmfile`, `configDependencies`, bare `--config`, R14 flag or variable, or
`HOME` / `XDG_CONFIG_HOME` assignment, so FR-011 holds. The same three earlier mention-rule choices stand,
operator-confirmed with this decision: the ignore forms case-sensitive and exact; separators around the word, not
inside it (`pnpm-file` is not a mention); the token the `[A-Za-z0-9._-]` run around the hit. So do the implementer's
extra mention cases (`npm config get pnpmfile`, `pnpm c get pnpmfile`, `xnpm config set pnpmfile y`,
`pnpm run c set pnpmfile y`, `… && echo set pnpmfile`: one finding each).

*Rationale*: GitHub runs the decoded value. The raw-line rule dropped text after any `#` that followed whitespace
outside a quote it tracked on one line, but in a block scalar or a quoted scalar `#` is content, and its quote
tracking ignored `\"` (analysis C6: three probe steps loaded a hook, `checkAgeOverrides` returned `[]`); and
double-quoted escapes and escaped line breaks spell a route the raw text never shows (analysis C7: four probe forms).
Decoding removes both classes at once instead of adding forms to a comment stripper, the lesson of C4/C5. The cost:
a shell comment in a `run` block now counts (`echo ok # pnpmfile`), one more harmless mention decision (b) accepts;
none exists today. `package.json` scripts are already decoded by `JSON.parse`; an `.npmrc` key spelled with `\u`
escapes was probed against pnpm 11.18.0 and not loaded (analysis C7), so `.npmrc` stays line-based.

*Alternatives considered*: a better raw-line comment stripper that knows block scalars, quote escapes and `\ `
(would chase each next YAML form, as the form lists did); recording the C6/C7 forms as accepted residual risk in Out
of scope (analysis option 2, not chosen); matching the parsed JavaScript value instead of the nodes (loses line
numbers and expands aliases more than once).

**File types and shell quoting** (amended 2026-12-28 per operator Q1 (a) / Q2 (a), relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28): only workflow and action files named `*.yml` or `*.yaml` are decoded
as above, and only those can give the "is not YAML" finding. Every other scanned file under `.github/actions/` (the
scan takes every file there) keeps the raw-text scan it had before the C6/C7 amendment: line by line, the
age-setting matcher, the pnpmfile mention, R13 and R14, with raw line numbers and no comment rule: every line
counts, so a shell comment naming `pnpmfile` is a finding and the C6 comment forms (`echo "\" #"; …`) hide nothing
(per operator Q3 (a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28; it replaces the Q1
reading that kept spec 003 FR-017's YAML `#` rule there, and the raw-line comment stripper `yamlCode` goes). *Rationale*
(Q3): a line-level `#` rule cannot tell a comment from a `#` inside shell quoting, which is how C6 hid a route; with
no such file tracked today, counting every line costs nothing. Such a file need not be YAML (a shell helper, a README), so it never gives the "is not YAML" finding.
Checked 2026-12-28 with `git ls-files`: every tracked file under `.github/workflows/` and `.github/actions/` is a
`*.yml` file today, so FR-011 holds. Shell quoting is not decoded (Q2 (a)): `--pnpm''file`, `--pnpm""file` and
`$'\x70npmfile'` spell `--pnpmfile` / `pnpmfile` only once a shell reads them, and the rule, which does not parse
shell, gives no finding for them. Nor does a line continuation inside a word (`--pnpm\` then `file` on the next
line, in a `run: |` block or a `package.json` script), which POSIX treats as quoting: bash reads it as `--pnpmfile`
(analysis U2). That is accepted residual risk (spec Out of scope), with follow-up issue #153.
GitHub expressions are not evaluated either (per operator U1 (a), relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28): GitHub fills in a `${{ … }}` expression in a `run` or `env` value
before the shell runs, so `--pnpm${{ '' }}file` runs as `--pnpmfile` and `H${{ '' }}OME=` as `HOME=`, and the
analysis probe got no finding for either. That text is worked out at run time, like computed code: accepted residual
risk (spec Out of scope), with follow-up issue #153.

The route table (spec; R-01) stays the record of what pnpm loads and how each route was probed; the rule no longer
keeps a form list per route for scanned text. History of the replaced form lists, kept for the record: R11 matched an
`.npmrc` key at the start of a line until the analysis C3 amendment widened it to `pnpmfile=` text anywhere (operator
answer (a)); R12 gained global options (approvals.md row 2026-12-27T21:53:42Z, `R1-03 widen matcher`), config
options, the `pnpm c` alias and quoted values (ARCH-004, phase 1 gate, per operator R1-03 decision, applied by
orchestrator session_01PdRUzLLMTUsYhrGHpfXHck) and `npm config set` (analysis C3); R13's `.pnpmfile.` path form lost
its `rm` exemption at the phase 1 gate. Analysis C4 then found `pnpm set` (and `npm set`) outside R12, and C5 found
quoted and `[]` keys outside R11, both loading a hook in a probe (R-01).

Not matched: the four ignore forms (FR-004), comments, `$HOME` / `${HOME}` / `PNPM_HOME`, and another tool's
`--config <file>`. Today's tree has no occurrence of `pnpmfile` outside comments in the scanned places (checked
2026-12-28 with `git grep -i pnpmfile` over `.github/workflows`, `.github/actions` and `.npmrc` files and a read of
every tracked `package.json` `scripts`, for the analysis C4/C5 amendment), and none of the R13 / R14 forms or a `HOME`
assignment (checked 2026-12-27), so FR-011 holds.

**Rationale**: until the analysis C4/C5 amendment the rule matched only *settings* that name a pnpmfile, because
`pnpmfile` has harmless uses (`--ignore-pnpmfile`, the word in an `echo`) and a false positive blocks every commit.
Each widening of a form list (phase 1 review rounds 1–3 for R13's `rm` exemption; analysis C3 for R11 / R12) was
followed by a new form the list missed: analysis C4 (`pnpm set`, a documented alias, wrote a workspace `pnpmfile` key
and loaded the hook) and C5 (pnpm's ini reader takes `"pnpmfile"=` and `pnpmfile[]=`). The operator chose (b),
refuse any mention: the closed set is now the harmless forms (the four ignore forms), not the loading forms, so a new
spelling or alias of a route that names a pnpmfile is refused without a spec change. The cost is false positives on
harmless mentions (an `echo`, a `.pnpmfile-plant.cjs` path in a step); no scanned place holds one today, so it costs
no current workflow (FR-011). The R13 `configDependencies` word and the R14 variables have no harmless use in the
scanned places today, so they match as names; the bare `--config` flag has (other tools), so it is scoped to the pnpm
command.

**Alternatives considered**: a *setting* matcher per route (the rule until 2026-12-28; analysis C4 and C5 show it
left forms out after each widening); widening R11 and R12 again for the quoted, `[]` and `set` forms (analysis C4 and
C5 option 1, not chosen); recording those forms as accepted residual risk (option 2, not chosen); an `rm` exemption
for `.pnpmfile.` paths (SPEC-2-02 (a); dropped at the phase 1 gate after three review rounds each found a bypass); an
allow-list of harmless forms wider than the four ignore forms (not chosen: the operator named exactly those four).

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
| P3 flag | one edit of the root `package.json` `storybook` script: append `--pnpmfile .pnpmfile-plant.cjs` (the name does not start `.pnpmfile.`, so FR-001 does not fire on it; under the pnpmfile mention rule the edit gives two findings, `--pnpmfile` and `.pnpmfile-plant.cjs`, and P3's pattern matches the first) |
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
non-ignored files. Node built-ins only in the library, as today; `yaml` stays loaded by the hygiene script, which
since the analysis C6/C7 amendment passes the module into `checkAgeOverrides(files, yaml)` to decode workflow and
action files (R-02), so the library still imports no package; its unit tests import `yaml` to pass it. The two new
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
