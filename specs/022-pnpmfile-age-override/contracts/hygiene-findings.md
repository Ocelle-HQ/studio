# Contract: hook-route findings of the `security-age-exception` hygiene rule

Extends `specs/003-security-age-exceptions/contracts/cli.md` § check-hygiene. Output format unchanged:
`FINDING [security-age-exception] <file>: <message>` (with `:<line>` after the file when the line is known, as for
existing findings). Every message below starts with `age override: ` (FR-006), then names the pnpmfile cause, so it
never reads like an age-setting finding (`a release-age setting outside …`, `minimumReleaseAge is …`).

| Source (spec) | file | line | message |
|---|---|---|---|
| FR-001 tracked `.pnpmfile.cjs` / `.pnpmfile.mjs` | the file's path | 0 | `age override: a pnpmfile hook (pnpmfile hooks are never allowed; remove the file)` |
| FR-002 workspace key | the `pnpm-workspace.yaml` path | 0 | `age override: pnpmfile hook route: key '<key>' loads a pnpmfile (never allowed)` |
| R-03 nested workspace not YAML | the nested path | 0 | `age override: <path> is not YAML, so its hook keys cannot be read` |
| FR-003 workflow / action / `.npmrc` line | the file | the line | `age override: pnpmfile hook route: '<matched text>' loads a pnpmfile (never allowed)` |
| FR-003 `package.json` script | the file | 0 | `age override: pnpmfile hook route: '<matched text>' loads a pnpmfile (never allowed) (scripts.<name>)` |

Rules:

- One finding per matched route per line (or per script, per key, per file). A line with both an age setting and a
  hook route gives two findings, one of each kind.
- `<matched text>` is the matched token as written (for example `--pnpmfile`, `NPM_CONFIG_PNPMFILE`), never the value
  after it, so no path or secret from a value is echoed.
- No finding for `--ignore-pnpmfile` / `ignore-pnpmfile` / `*_ignore_pnpmfile`, comments, or plain file-name mentions.
- No exit code, flag or environment variable turns these findings off (FR-007).
- Plant patterns (research R-04): P1 `[security-age-exception] .pnpmfile.cjs: age override: a pnpmfile hook`;
  P2 `[security-age-exception] pnpm-workspace.yaml: age override: pnpmfile hook route: key 'configDependencies'`;
  P3 `[security-age-exception] package.json: age override: pnpmfile hook route: '--pnpmfile'`;
  P4 `[security-age-exception] .github/workflows/ci.yml:<line>: age override: pnpmfile hook route: 'npm_config_pnpmfile'`
  (the implementer writes the real line number of the edited file into the pattern; the proof leg would catch a wrong one).
