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
- R12: `pnpm [global options] config|c [config options] set [flags] pnpmfile|global-pnpmfile|globalPnpmfile`, all in
  the same command segment, `config` and `c` each a whole word. Each global option and each config option is a word
  starting with `-` (`--dir`, `-C`, `-w`, `--filter=a`, `-r`, `--location`, `-g`), optionally followed by one value
  word not starting with `-`: unquoted (`--dir x`, `--location project`) or a single- or double-quoted string, which
  may hold spaces (`-C "a b"`, `-C 'a b'`). Matches: `pnpm --dir x config set pnpmfile y`,
  `pnpm config --location project set pnpmfile y`, `pnpm c set pnpmfile y`, `pnpm -C "a b" config set pnpmfile y`.
  No match: `pnpm --dir x config set registry y`, `pnpm c get pnpmfile`. Global options before `config`: operator
  decision, approvals.md row 2026-12-27T21:53:42Z, `R1-03 widen matcher`. Config options between `config` and `set`,
  the `pnpm c` alias and quoted values with spaces: ARCH-004 (phase 1 review rounds 2–3), per operator R1-03
  decision, applied by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck (amended 2026-12-27, phase 1 gate).
- R13: `--config` (bare: not followed by `.`, a name character or `-`) inside a `pnpm add` / `pnpm install` / `pnpm i`
  command segment; the exact words `configDependencies` and `globalPnpmfile`; `pnpmfile` as a YAML key (followed by
  `:`, not preceded by a name character, `-`, `_` or `.`); a path segment starting `.pnpmfile.` (any case) anywhere
  in the scanned text outside comments, whatever command it belongs to (a write destination, a redirect, an `echo`,
  an `rm` argument), the matched text being that segment (for example `.pnpmfile.cjs`), not the directories before
  it. There is no `rm` exemption: `rm -f .pnpmfile.cjs` is a finding (amended 2026-12-27 at the phase 1 gate,
  operator option 2 "Drop the rm exemption", which amends the SPEC-2-02 (a) answer; see the note at the end).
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
- No finding for `--ignore-pnpmfile` / `ignore-pnpmfile` / `*_ignore_pnpmfile` / `ignorePnpmfile`, comments, paths
  such as `.pnpmfile-plant.cjs`, reads such as `$HOME`, longer names such as `PNPM_HOME`, or another tool's
  `--config <file>`. A `.pnpmfile.` path after `rm` is a finding (R13).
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

## Amendment 2026-12-27 (phase 1 gate)

- R13: operator decision at the phase 1 gate, option 2 "Drop the rm exemption" (typed in the orchestrator session
  on 2026-12-27, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck), amending the SPEC-2-02 (a) answer. Any
  literal `.pnpmfile.` path in the scanned places is a finding, `rm` included. Reason: review rounds 1–3 of phase 1
  (`reviews/phase-1/round-1.md` … `round-3.md`; ARCH-001, ARCH-002, ARCH-005, R1-01, R2-01, R3-01) each found a new
  bypass of the exemption (command substitution, a newline or shell line continuation, YAML scalar folding). The
  ARCH-006 note (code exempting less than the contract) no longer applies: nothing is exempt.
- R12: widened to config options between `config` and `set`, the `pnpm c` alias and quoted option values with
  spaces (ARCH-004), per operator R1-03 decision, applied by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck.
- Message forms, plant patterns P1–P4 and the Library table are unchanged.
