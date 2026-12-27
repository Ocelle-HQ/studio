# Contract: hook-route findings of the `security-age-exception` hygiene rule

Extends `specs/003-security-age-exceptions/contracts/cli.md` § `scripts/check-hygiene.mjs` (existing; new rule) and
its § Library (`scripts/supply-chain/`) table. Output format unchanged:
`FINDING [security-age-exception] <file>: <message>` (with `:<line>` after the file when the line is known, as for
existing findings). Every message below starts with `age override: ` (FR-006), then names the pnpmfile or
config-location cause, so it never reads like an age-setting finding (`a release-age setting outside …`,
`minimumReleaseAge is …`).

| Source (spec) | file | line | message |
|---|---|---|---|
| FR-001 a listed path with a segment starting `.pnpmfile.` (any case; `.pnpmfile.cjs`, `.pnpmfile.mjs`, `.pnpmfile.cjs.js`, `.pnpmfile.cjs/index.js`, …) outside `node_modules/` | the listed path as written (for a directory, each listed file under it) | 0 | `age override: a pnpmfile hook (pnpmfile hooks are never allowed; remove the file)` |
| FR-002 workspace key | the `pnpm-workspace.yaml` path | 0 | `age override: pnpmfile hook route: key '<key>' loads a pnpmfile (never allowed)` |
| R-03 nested workspace not YAML | the nested path | 0 | `age override: <path> is not YAML, so its hook keys cannot be read` |
| FR-003 R6–R13 in a workflow / action / `.npmrc` line | the file | the line | `age override: pnpmfile hook route: '<matched text>' loads a pnpmfile (never allowed)` |
| FR-003 R6–R13 in a `package.json` script | the file | 0 | `age override: pnpmfile hook route: '<matched text>' loads a pnpmfile (never allowed) (scripts.<name>)` |
| FR-003 R14 in a workflow / action / `.npmrc` line | the file | the line | `age override: config-location route: '<matched text>' makes pnpm read settings from a file this rule does not scan (never allowed)` |
| FR-003 R14 in a `package.json` script | the file | 0 | `age override: config-location route: '<matched text>' makes pnpm read settings from a file this rule does not scan (never allowed) (scripts.<name>)` |

Matched tokens (research R-02), case-insensitive unless stated:

- R6–R8: `--pnpmfile`, `--global-pnpmfile` / `--globalPnpmfile` / `--global_pnpmfile`, each also after `--config.`.
- R9–R10: `(npm|pnpm)_config_(global[-_.]?)?pnpmfile`, for example `npm_config_pnpmfile`, `NPM_CONFIG_GLOBAL-PNPMFILE`.
- R11: an `.npmrc` key `pnpmfile` / `global-pnpmfile` (any spelling) before `=`.
- R12: `pnpm [global options] config set [flags] pnpmfile|global-pnpmfile|globalPnpmfile`, where each global option
  is an unquoted word starting with `-` (`--dir`, `-C`, `-w`, `--filter=a`, `-r`), optionally followed by one unquoted
  value word not starting with `-` (`--dir x`, `-C x`), all in the same command segment (operator decision, approvals.md
  row 2026-12-27T21:53:42Z, `R1-03 widen matcher`). For example `pnpm --dir x config set pnpmfile y` matches;
  `pnpm --dir x config set registry y` does not.
- R13: `--config` (bare: not followed by `.`, a name character or `-`) inside a `pnpm add` / `pnpm install` / `pnpm i`
  command segment; the exact words `configDependencies` and `globalPnpmfile`; `pnpmfile` as a YAML key (followed by
  `:`, not preceded by a name character, `-`, `_` or `.`); a path segment starting `.pnpmfile.` (any case) that is not
  an argument of an `rm` command in the same command segment (up to `&&`, `||`, `;`, `|` or the end of the line), the
  matched text being that segment (for example `.pnpmfile.cjs`), not the directories before it.
- R14: `--userconfig`, `--globalconfig`, `--config.userconfig`, `--config.globalconfig`;
  `(npm|pnpm)_config_(user|global)[-_.]?config`; `XDG_CONFIG_HOME` or `HOME` when set (followed by `=` or `:`, or
  after `export`), `HOME` only as the whole name (not preceded by a name character: `PNPM_HOME` does not match).

Rules:

- One finding per matched route per line (or per script, per key, per path). Overlapping matches on one span give
  one finding, the longer token winning. A line with both an age setting and a hook route gives two findings, one of
  each kind.
- `<matched text>` is the matched token as written (for example `--pnpmfile`, `NPM_CONFIG_PNPMFILE`,
  `XDG_CONFIG_HOME`, `HOME`, `.pnpmfile.cjs`), never the value after it, so no path or secret from a value is
  echoed.
- No finding for `--ignore-pnpmfile` / `ignore-pnpmfile` / `*_ignore_pnpmfile` / `ignorePnpmfile`, comments, a
  `.pnpmfile.` path after `rm` (`rm -f .pnpmfile.cjs`), paths such as `.pnpmfile-plant.cjs`, reads such as `$HOME`,
  longer names such as `PNPM_HOME`, or another tool's `--config <file>`.
- A workspace document that is not a plain object (missing, empty, scalar, list) has no keys: no FR-002 finding, no
  throw (research R-03).
- No exit code, flag or environment variable turns these findings off (FR-007).
- Plant patterns (research R-04); no pattern holds a line number:
  P1 `[security-age-exception] .pnpmfile.cjs: age override: a pnpmfile hook`;
  P2 `[security-age-exception] pnpm-workspace.yaml: age override: pnpmfile hook route: key 'configDependencies'`;
  P3 `[security-age-exception] package.json: age override: pnpmfile hook route: '--pnpmfile'`;
  P4 `age override: pnpmfile hook route: 'npm_config_pnpmfile'` (the message part alone: the workflow finding
  carries `ci.yml:<line>`, which a pattern must not pin).

## Library (extends `specs/003-security-age-exceptions/contracts/cli.md` § Library (`scripts/supply-chain/`))

`scripts/supply-chain/workspace.mjs`, Node built-ins only, used by the hygiene rule only:

| Export | Purpose |
|---|---|
| `checkAgeOverrides(files)` (existing) | also returns the R6–R14 findings above for the scanned places |
| `checkPnpmfiles(paths)` (new) | FR-001 findings for the listed paths; reads no content |
| `checkWorkspaceHookKeys(parsed, file)` (new) | FR-002 findings for one parsed workspace document; no keys for a non-plain-object value |
