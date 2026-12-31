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
| FR-003 workflow or action `*.yml` / `*.yaml` file not YAML (analysis C6/C7; only these files, operator Q1 (a)) | the file | 0 | `age override: <path> is not YAML, so its age settings and hook routes cannot be read` |
| FR-003 pnpmfile mention (R6–R13 forms that hold the word), or R13 `configDependencies` / bare `--config`, in a workflow / action decoded key or value, a raw line of another action file (operator Q1 (a)), or an `.npmrc` line | the file | the line (Decoded YAML below; the raw line otherwise) | `age override: pnpmfile hook route: '<matched text>' loads a pnpmfile (never allowed)` |
| FR-003 pnpmfile mention, or R13 `configDependencies` / bare `--config`, in a `package.json` script | the file | 0 | `age override: pnpmfile hook route: '<matched text>' loads a pnpmfile (never allowed) (scripts.<name>)` |
| FR-003 R14 in a workflow / action decoded key or value, a raw line of another action file (operator Q1 (a)), or an `.npmrc` line | the file | the line (Decoded YAML below; the raw line otherwise) | `age override: config-location route: '<matched text>' makes pnpm read settings from a file this rule does not scan (never allowed)` |
| FR-003 R14 in a `package.json` script | the file | 0 | `age override: config-location route: '<matched text>' makes pnpm read settings from a file this rule does not scan (never allowed) (scripts.<name>)` |

Decoded YAML (workflow and action files; per operator C6/C7 decision (a), relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28; research R-02):

- Which files: of the files the rule already scans as a workflow or action, only those named `*.yml` or `*.yaml`
  (`.github/workflows/*.yml` / `*.yaml`, and any `*.yml` / `*.yaml` file under `.github/actions/`), per operator
  Q1 (a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28. Only these can give the "is not
  YAML" finding. The scanned set is unchanged: every other file under `.github/actions/` (a helper script, a README)
  keeps the raw-text scan it had before the analysis C6/C7 amendment, line by line, with the age-setting matcher,
  the pnpmfile mention, R13 and R14. Every line counts: there is no comment rule, so a `#` (at the line start or
  anywhere else) starts nothing and a shell comment naming `pnpmfile` is a finding (per operator Q3 (a), relayed by
  orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28). Its findings carry the raw line number, and it never
  gives the "is not YAML" finding, whatever its text. `package.json` scripts (decoded by `JSON.parse`) and `.npmrc`
  files (`#` / `;` comment lines) are unchanged.
- Parse: each file with the `yaml` package that `scripts/check-hygiene.mjs` already loads (`parseDocument`). A
  document with parse errors (including more than one document) gives the "is not YAML" finding above, line 0, and
  no other finding for that file. Warnings are not errors.
- What is matched: every scalar node of the document, keys and values alike, at any depth, as YAML decodes it:
  escapes (`\"`, `\x66`, `\u0070`, …) and escaped line breaks of double-quoted scalars resolved, block and flow
  folding applied, no YAML comments (a `#` inside a scalar is content). A string scalar is matched as its decoded
  value; a scalar that decodes to another type (number, boolean, null) is matched as its source text. A mapping key
  is matched as its decoded text followed by `:` (so an env key `HOME` reads `HOME:` and matches R14 as before). An
  alias is not followed: the anchored node is matched once, where it is written. Each decoded value is split at its
  newlines, and each resulting line is matched as one scanned line was before (the age-setting matcher, the pnpmfile
  mention, R13 and R14; segments for the bare `--config` rule end at a newline as at a line end).
- Line: from the node's range in the source. For a literal block scalar (`|`), a decoded line's number is the header
  line plus one plus its index in the decoded value, so a hit in a `run: |` block names its own line. For every other
  scalar (plain, quoted, folded `>`), every hit names the line where the scalar starts.
- Duplicates: findings with the same file, line and message are reported once.

Matched tokens (research R-02), case-insensitive unless stated:

- Pnpmfile mention (FR-003; per operator C4/C5 decision (b), relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28): every occurrence of `pnpmfile`, case-insensitive, anywhere in a
  scanned line or script outside comments (for a workflow or action `*.yml` / `*.yaml` file, a decoded line), whatever comes before or after
  it, is a finding, unless it is one of the
  ignore forms: the occurrence is directly preceded by `ignore-`, `ignore_` or (for `Pnpmfile`) `ignore`, exactly as
  written in `ignore-pnpmfile`, `ignore_pnpmfile`, `ignorePnpmfile` and `--ignore-pnpmfile` (FR-004), so
  `npm_config_ignore_pnpmfile` gives none and `IGNORE-PNPMFILE` or `ignorepnpmfile` is a mention. The matched text is
  the token holding the occurrence: the longest run of letters, digits, `-`, `_` and `.` around it, so never `=`,
  `:`, a quote, `[]`, `/` or anything after them. Matches (token in brackets): `--pnpmfile x` (`--pnpmfile`),
  `--globalPnpmfile=x` (`--globalPnpmfile`), `--config.global-pnpmfile=x` (`--config.global-pnpmfile`),
  `NPM_CONFIG_GLOBAL-PNPMFILE: x` (`NPM_CONFIG_GLOBAL-PNPMFILE`), an `.npmrc` line `pnpmfile=x`, `"pnpmfile"=x`,
  `'pnpmfile' = x` or `pnpmfile[]=x` (`pnpmfile`), `PNPMFILE=x` (`PNPMFILE`),
  `run: echo "global-pnpmfile=x" >> ~/.npmrc` (`global-pnpmfile`), `pnpm config set pnpmfile y`,
  `pnpm set --location project pnpmfile y`, `npm set pnpmfile y` (`pnpmfile`), `echo "globalPnpmfile: x" >>
  pnpm-workspace.yaml` (`globalPnpmfile`), `cp hook.js tools/.pnpmfile.cjs` and `rm -f .pnpmfile.cjs`
  (`.pnpmfile.cjs`), `node .pnpmfile-plant.cjs` (`.pnpmfile-plant.cjs`), `echo pnpmfile` (`pnpmfile`). No match:
  the four ignore forms, comments. A line with two tokens (`--pnpmfile .pnpmfile.cjs`) gives two findings; the same
  token twice on one line gives one. This rule replaces the separate R6–R12 matchers and R13's `globalPnpmfile`,
  `pnpmfile:` and `.pnpmfile.` path matchers (see the note at the end). The route table of the spec (R1–R14) stays
  the record of what pnpm loads; for scanned text this is the single rule for every route form that names a
  pnpmfile, and it also covers the `pnpm set` / `npm set` alias (analysis C4) and quoted and `[]` `.npmrc` keys
  (analysis C5), which the form lists missed.
- R13 forms without the word: `--config` (bare: not followed by `.`, a name character or `-`) inside a `pnpm add` /
  `pnpm install` / `pnpm i` command segment; the exact word `configDependencies`. (R13's `globalPnpmfile`,
  `pnpmfile:` and `.pnpmfile.` path forms are pnpmfile mentions, with no `rm` exemption since the phase 1 gate.)
- R14: `--userconfig`, `--globalconfig`, `--config.userconfig`, `--config.globalconfig`;
  `(npm|pnpm)_config_(user|global)[-_.]?config`; `XDG_CONFIG_HOME` or `HOME` when set (followed by `=` or `:`, or
  after `export`), `HOME` only as the whole name (not preceded by a name character: `PNPM_HOME` does not match).

Rules:

- One finding per distinct matched token per line (or per script, per key, per path). Overlapping matches on one span
  give one finding, the longer token winning. A line with both an age setting and a hook route gives two findings,
  one of each kind.
- `<matched text>` is the matched token as written (for example `--pnpmfile`, `NPM_CONFIG_PNPMFILE`, `pnpmfile`,
  `XDG_CONFIG_HOME`, `HOME`, `.pnpmfile.cjs`), never the value after `=`, `:` or a space, so no path or secret from a
  value is echoed beyond a token that itself holds `pnpmfile`.
- No finding for the ignore forms `--ignore-pnpmfile` / `ignore-pnpmfile` / `ignore_pnpmfile` (also inside
  `npm_config_ignore_pnpmfile`) / `ignorePnpmfile`, comments (in a workflow or action `*.yml` / `*.yaml` file, YAML
  comments only: a `#` inside a scalar is content; another file under `.github/actions/` has no comments, per
  operator Q3 (a)), reads such as `$HOME`, longer names such as `PNPM_HOME`, or another tool's `--config <file>`. Any other occurrence of `pnpmfile` is a finding: a `.pnpmfile.`
  path after `rm`, a path such as `.pnpmfile-plant.cjs`, and the bare word in an `echo` included.
- A workspace document that is not a plain object (missing, empty, scalar, list) has no keys: no FR-002 finding, no
  throw (research R-03).
- No exit code, flag or environment variable turns these findings off (FR-007).
- Plant patterns (research R-04); no pattern holds a line number:
  P1 `[security-age-exception] .pnpmfile.cjs: age override: a pnpmfile hook`;
  P2 `[security-age-exception] pnpm-workspace.yaml: age override: pnpmfile hook route: key 'configDependencies'`;
  P3 `[security-age-exception] package.json: age override: pnpmfile hook route: '--pnpmfile'`;
  P4 `age override: pnpmfile hook route: 'npm_config_pnpmfile'` (the message part alone: the workflow finding
  carries `ci.yml:<line>`, which a pattern must not pin).
  Under the mention rule P3's appended `--pnpmfile .pnpmfile-plant.cjs` gives two findings (`--pnpmfile` and
  `.pnpmfile-plant.cjs`); P3's pattern matches the first, so the patterns are unchanged.

## Library (extends `specs/003-security-age-exceptions/contracts/cli.md` § Library (`scripts/supply-chain/`))

`scripts/supply-chain/workspace.mjs`, Node built-ins only, used by the hygiene rule only:

| Export | Purpose |
|---|---|
| `checkAgeOverrides(files, yaml)` (existing; `yaml` parameter added by the analysis C6/C7 amendment) | also returns the pnpmfile mention, R13 and R14 findings above for the scanned places; `yaml` is the `yaml` module namespace, passed in by `scripts/check-hygiene.mjs` (and by the tests), used to decode workflow and action files, so the module itself still imports nothing beyond Node built-ins |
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

## Amendment 2026-12-27 (analysis C3)

- R11 and R12: operator answer (a) "refuse it" to analysis C3 (`analysis-report.md` at 47e5d3e), typed in the
  orchestrator session on 2026-12-27 and relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck. In the scanned
  places, any `pnpmfile=` or `global-pnpmfile=` text (any spelling, anywhere on the line, not only an `.npmrc` key at
  the start of a line) is an R11 finding, and `npm config set` of those keys is an R12 finding. Reason: a tracked
  script or CI step can write such a setting into a user config pnpm reads (`$HOME/.npmrc`,
  `$HOME/.config/pnpm/rc`; research R-01), and no route covered it. D2 covers a contributor's own machine, not CI
  steps.
- R12 `[flags]` after `set` is now defined as the code reads it (analysis I3).
- Message forms, plant patterns P1–P4 and the Library table are unchanged: both forms use the pnpmfile hook route
  message with the matched key (R11) or the whole command span (R12) as `<matched text>`.

## Amendment 2026-12-28 (analysis C4 and C5)

- Pnpmfile mention rule: per operator C4/C5 decision (b), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck,
  2026-12-28 ("refuse any pnpmfile mention"), on analysis C4 and C5 (`analysis-report.md` at 0b1990d). In the scanned
  places any occurrence of the word `pnpmfile` (any case, any separator, `globalPnpmfile` and `.pnpmfile.` paths
  included) is a finding naming the matched token; the only exceptions are `ignore-pnpmfile`, `ignorePnpmfile`,
  `ignore_pnpmfile` and `--ignore-pnpmfile`. It replaces the R6–R12 match lists and R13's pnpmfile forms that the earlier notes describe.
  Reason: C4 (`pnpm set` / `npm set`, the alias of `config set`, outside R12; a probe wrote a workspace `pnpmfile`
  key and loaded the hook) and C5 (a quoted or `[]` `.npmrc` key outside R11; a probe loaded the hook) were each a
  form a list had left out.
- Unchanged: R13's `configDependencies` and bare `--config` forms, R14, the FR-001 and FR-002 rows, the message
  forms, plant patterns P1–P4 and the Library exports. `<matched text>` for a mention is the token holding the word
  (the R12 whole-command span of the analysis C3 note no longer applies).

## Amendment 2026-12-28 (analysis C6 and C7)

- Decoded YAML: per operator C6/C7 decision (a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28,
  on analysis C6 and C7 (`analysis-report.md` at a95fd5e). Workflow and action files are matched on their decoded YAML
  (section "Decoded YAML" above), with lines from the node ranges, and a workflow or action file that is not valid
  YAML is a finding (new row). Reason: C6, the line-by-line YAML comment rule dropped text after a `#` that is content
  in a quoted or block scalar (`"echo \" #\"; pnpm install --pnpmfile x"`; in a `run: |` block,
  `echo x\ # ; echo "pnpmfile=x" >> ~/.npmrc`); C7, YAML escapes and escaped line breaks (`--pnpm\x66ile`,
  `\u0070npmfile=`, `"npm_config_pnpm\x66ile":`) spell a route the raw text does not show. Each probe loaded a hook
  past the rule. A shell comment in a `run` block now counts (`echo ok # pnpmfile` is a mention).
- Operator-confirmed, unchanged: the ignore forms are matched case-sensitively and exactly as written; a separator may
  come before or after the word, not inside it (`pnpm-file` is not a mention); the matched token is the
  `[A-Za-z0-9._-]` run around the occurrence; `npm config get pnpmfile`, `pnpm c get pnpmfile`,
  `xnpm config set pnpmfile y`, `pnpm run c set pnpmfile y` and `… && echo set pnpmfile` each give one finding.
- Changed: the workflow / action rows' `line` (Decoded YAML), the Library signature `checkAgeOverrides(files, yaml)`,
  and the comment rule for workflows and actions (age settings included). Unchanged: message forms of the existing
  rows, `package.json` and `.npmrc` handling, plant patterns P1–P4 (a plant that edits a workflow must keep it valid
  YAML, or its finding becomes the "is not YAML" one).

## Amendment 2026-12-28 (operator Q1 and Q2)

- Per operator Q1 (a) / Q2 (a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28 (spec
  re-approval at 2fc4186, approvals.md row 2026-12-28T00:38:59Z).
- Q1 (a): only `*.yml` and `*.yaml` workflow and action files are decoded as YAML, and only those can give the "is
  not YAML" finding (row renamed). Every other scanned file under `.github/actions/` keeps the raw-text scan (section
  "Decoded YAML", Which files): the mention rule, R13, R14 and the age forms, line by line, with raw line numbers
  (its comment rule is replaced by the Q3 amendment below). Changed: the "not YAML" row's source, the pnpmfile and R14 rows' `line`
  column, the comment bullet. Unchanged: message forms, plant patterns P1–P4, the Library signature.
- Q2 (a): shell quoting that decodes a route in static text (`--pnpm''file`, `$'\x70npmfile'`) is not decoded and
  gives no finding: the rule does not parse shell. Accepted residual risk, spec Out of scope, follow-up issue #153.
  No row changes.

## Amendment 2026-12-28 (operator Q3)

- Per operator Q3 (a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28.
- In a file under `.github/actions/` not named `*.yml` / `*.yaml` (raw-text scan, Q1 (a)) every line counts: no `#`
  comment rule, so spec 003 FR-017's YAML `#` rule applies to no workflow or action file. `echo "\" #"; pnpm install
  --pnpmfile x` on such a line gives one pnpmfile hook route finding (token `--pnpmfile`), and a line `# pnpmfile`
  gives one. Changed: "Decoded YAML" Which files, the comment bullet. Unchanged: rows, message forms, plant patterns
  P1–P4, the Library signature.

## Amendment 2026-12-28 (analysis U1, U2, I1, I2)

- Per operator U1 (a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28.
- U1 (a): a GitHub expression (`${{ … }}`) in a workflow or action file is not evaluated. GitHub fills it in before
  the shell runs, so it is text worked out at run time: `--pnpm${{ '' }}file` and `H${{ '' }}OME=` give no finding.
  Accepted residual risk, spec Out of scope, follow-up issue #153.
- U2: a shell line continuation inside a word (`--pnpm\` then `file` on the next line) is one more shell-quoting form
  of the Q2 (a) residual and gives no finding (#153).
- I1: the other workflow rules of `scripts/check-hygiene.mjs` (`workflowFindings`) skip a file only when the YAML
  parser throws a `YAMLParseError`, so the "is not YAML" finding prints; a non-YAML workflow exits 1 with that
  finding instead of failing closed (exit 2), and any other error still fails closed (plan Design 3). This is a
  documented deviation, not operator-accepted, for the phase review to judge.
- I2: the pnpmfile mention bullet names `*.yml` / `*.yaml` workflow and action files for decoded lines.
- Unchanged: rows, message forms, plant patterns P1–P4, the Library signature.
