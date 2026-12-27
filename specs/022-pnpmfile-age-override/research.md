# Research: Treat pnpmfile hooks as an age override

Feature: `specs/022-pnpmfile-age-override` · Spec approved at the spec gate of `approvals.md` (2026-12-27T20:25:00Z),
whose note records that D1 (never allow) and D2 (global and user pnpmfiles out of scope) were decided by the operator.

## R-01 Hook routes in the bundled pnpm (FR-012)

**Decision**: the spec's table R1–R12 is the list the rule covers. Re-checked on 2026-12-27 against the bundled
pnpm 11.18.0 (`package.json` `packageManager`).

**Method** (repeatable after a pnpm upgrade):

1. Source: in the bundled `pnpm.mjs`, `requireHooks` (hooks/pnpmfile) loads, in order, `globalPnpmfile`, then — only
   when no `pnpmfile` is configured and `--ignore-pnpmfile` is not set — `.pnpmfile.mjs`, else `.pnpmfile.cjs`, from
   the lockfile/project root, then every configured `pnpmfile` (string or list).
   `calcPnpmfilePathsOfPluginDeps` adds `pnpmfile.mjs`, else `pnpmfile.cjs`, of every `configDependencies` entry
   whose name starts with `pnpm-plugin-` or `@pnpm/plugin-`, or contains `/pnpm-plugin-`.
2. Probe: an empty project with `packageManager: pnpm@11.18.0`; a hook that writes a marker file when it is loaded and
   sets `minimumReleaseAge` to 0 in `updateConfig`; each route applied alone; commands `pnpm install
   --lockfile-only --offline`, `pnpm config get minimumReleaseAge` and `pnpm run <script>`.

**Results**:

| Route | install | config get | Notes |
|---|---|---|---|
| `.pnpmfile.cjs` | loaded | loaded, printed 0 | also loaded by `pnpm run` |
| `.pnpmfile.mjs` | tried first (an ESM file is imported) | tried | |
| workspace `pnpmfile` (string, list) | loaded | loaded, 0 | |
| workspace `globalPnpmfile` | loaded | loaded, 0 | |
| workspace `global-pnpmfile`, `config-dependencies` (kebab case) | not read | not read | pnpm 11 reads camelCase workspace keys only |
| workspace `configDependencies: {}` | no load, no error | | an entry with a plugin name loads its pnpmfile (source; needs the registry to probe) |
| `--pnpmfile`, `--pnpmfile=`, `--global-pnpmfile`, `--config.pnpmfile=` | loaded | (flag not accepted by `config get`) | |
| `npm_config_pnpmfile`, `NPM_CONFIG_PNPMFILE`, `npm_config_global_pnpmfile` | loaded | loaded (printed 20160: hook ran after the value was read) | loading is the risk, not the printed value |
| `pnpm_config_pnpmfile`, `PNPM_CONFIG_PNPMFILE`, `pnpm_config_global_pnpmfile` | loaded | loaded, 0 | |
| `.npmrc` `pnpmfile=`, `global-pnpmfile=` | loaded | loaded | |
| `package.json` `pnpm.pnpmfile` | not loaded | not loaded | not a route |
| `--ignore-pnpmfile` with `.pnpmfile.cjs` | not loaded | not loaded | turns hooks off |

**Alternatives considered**: trusting the issue's list only (misses `.pnpmfile.mjs`, `globalPnpmfile`, the flag and
environment routes); reading only pnpm's docs (they lag the bundled version).

## R-02 What counts as a hook-route setting in scanned text (settles SPEC-1-02)

**Decision**: a finding needs a *setting* that names a pnpmfile to load, not a bare mention of the word. Matched, case
insensitive, outside comments, in the places FR-003 lists:

- a flag: `--pnpmfile`, `--global-pnpmfile` / `--globalPnpmfile` / `--global_pnpmfile`, each also after `--config.`;
- an environment variable: `npm_config_pnpmfile`, `npm_config_global_pnpmfile`, `pnpm_config_pnpmfile`,
  `pnpm_config_global_pnpmfile`;
- `pnpm config set [flags] pnpmfile|global-pnpmfile|globalPnpmfile`;
- in an `.npmrc` only: a key `pnpmfile` or `global-pnpmfile` (any of the spellings) at the start of a line, before `=`.

Not matched: `--ignore-pnpmfile`, `ignore-pnpmfile=`, `npm_config_ignore_pnpmfile` (FR-004), and a file name such as
`rm -f .pnpmfile.cjs` or a word in an `echo`.

**Rationale**: the existing age check matches the setting name anywhere because no harmless use of
`minimum-release-age` exists in a script; `pnpmfile` does have harmless uses (cleaning up, `--ignore-pnpmfile`), and
a false positive blocks every commit. All twelve routes still match (SC-001).

**Alternatives considered**: any occurrence of `pnpmfile` (false positives on `--ignore-pnpmfile` and clean-up
scripts); an allow-list of harmless forms (larger, and the forms that load a hook are the closed set).

## R-03 Workspace keys (settles SPEC-1-01 and SPEC-1-03)

**Decision**:

- The keys refused are exactly `pnpmfile`, `globalPnpmfile` and `configDependencies`, at the top level, with any
  value (null, empty, string, list, map). Kebab or snake spellings in a workspace file are not read by pnpm 11
  (R-01), so they are not findings; the spec's edge case on spellings applies to scanned text (R-02), not to
  workspace keys.
- Every tracked `pnpm-workspace.yaml` is read: the root one (already parsed by the rule) and any nested one. A nested
  one is parsed the same way (`parseDocument`, merge keys resolved). A nested one that is not YAML gives
  `age override: <path> is not YAML, so its hook keys cannot be read` (fail closed, like the root's "is not YAML"
  finding). The root keeps its one existing "is not YAML" finding and gets no second one.
- A nested workspace file is checked for the three keys only. Its own `minimumReleaseAge` is outside this mission's
  scope (spec Out of scope); none is tracked today. Noted as a candidate follow-up for the landing pass.

**Rationale**: matches what pnpm reads; avoids a crash or a silent skip on a broken nested file.

## R-04 Plants and the proof budget (settles SPEC-1-04)

**Decision**: four new hygiene plants, one per route group (FR-009):

| Plant | Overlay | Expected pattern |
|---|---|---|
| P1 tracked pnpmfile | generator writes a NEW untracked root `.pnpmfile.cjs` whose content is inert (`module.exports = { hooks: {} }`) | `[security-age-exception] .pnpmfile.cjs: age override` |
| P2 workspace key | edit `pnpm-workspace.yaml`: add `configDependencies: {}` after `minimumReleaseAge: 20160` | `[security-age-exception] pnpm-workspace.yaml: age override` |
| P3 flag | edit the root `package.json` `storybook` script: append `--pnpmfile .pnpmfile-plant.cjs` | `[security-age-exception] package.json: age override` |
| P4 environment variable | edit `.github/workflows/ci.yml`: add an `npm_config_pnpmfile` env entry to the hygiene step | `[security-age-exception] .github/workflows/ci.yml: age override` |

Each plant's pattern must match only the new finding: P2 and P3 share a prefix with existing plants, so their
patterns add the distinguishing text from the message contract (`contracts/hygiene-findings.md`).

Safety of the plants in CI: the gate command runs through `pnpm`, and `pnpm run` loads a default `.pnpmfile.cjs`
(R-01). P1's file is therefore inert and written by us. P2 uses `configDependencies: {}`, which pnpm accepts with no
registry access; a real entry or a `pnpmfile` key naming a missing file would make pnpm fail before the hygiene
script runs, so the pattern would not show. P3 and P4 edit text pnpm does not execute during the gate.

**Budget**: the hygiene proof leg took 84 s for 17 plants (`docs/ci.md`, Performance budgets), about 5 s a plant,
with a 10-minute leg timeout. Four plants add about 20 s (≈104 s), within budget; no new job, no new gate.
SC-004 is read against that 10-minute timeout.

**Alternatives considered**: one plant per route (12 plants, ≈60 s more for no extra proof of the code path);
an `.npmrc` plant (pnpm would load the named file during the gate run).

## R-05 Where the code goes

**Decision**: extend `scripts/supply-chain/workspace.mjs` (`checkAgeOverrides` gains the R-02 matcher; a new
`checkWorkspaceHookKeys(parsed, file)` for R-03; a new `checkPnpmfiles(files)` for FR-001) and wire them in
`securityAgeExceptionFindings` in `scripts/check-hygiene.mjs`, where `files` already lists tracked and untracked,
non-ignored files. Node built-ins only in the library, as today; `yaml` stays in the hygiene script.

**Rationale**: the age-override code and its tests already live there; one rule, one code.
