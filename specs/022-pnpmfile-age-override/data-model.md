# Data model: Treat pnpmfile hooks as an age override

No stored data. The entities are the inputs and outputs of the hygiene rule.

## Hook route

One of R1–R14 (spec table; research R-01). Groups, used for plants (FR-009):

| Group | Routes | Detected from |
|---|---|---|
| tracked pnpmfile | R1, R2 | the hygiene file list (`git ls-files -co --exclude-standard`): any path with a segment matching `/^\.pnpmfile\./i` (Node's resolution of the default names), outside `node_modules/` |
| workspace key | R3, R4, R5 | top-level keys `pnpmfile`, `globalPnpmfile`, `configDependencies` of every listed `pnpm-workspace.yaml` (parsed); a document that is not a plain object (missing, empty, comments only, scalar, list) has no keys |
| command-line flag | R6, R7, R8, R12, R13, R14 flag forms | scanned text (research R-02): the pnpmfile mention rule for every form that holds the word `pnpmfile`; R13's bare `--config` and R14's flags by their own forms |
| environment variable / `.npmrc` | R9, R10, R11, R14 variable forms | scanned text (research R-02): the pnpmfile mention rule for every form that holds the word; R14's variables by their own forms |

R13's key-name form (`configDependencies`, `globalPnpmfile`, `pnpmfile:` written by a script or step) and its
default-pnpmfile form (any `.pnpmfile.` path, `rm` arguments included, since the phase 1 gate) are scanned text too
and sit with the command-line group.
R14's variable forms include `XDG_CONFIG_HOME` and `HOME` being set.
R11 (`pnpmfile=` / `global-pnpmfile=` in any spelling) is matched anywhere in a scanned line or script, not only as an
`.npmrc` key, and R12 includes `npm config set`, since the analysis C3 amendment (2026-12-27); the groups are
unchanged.
Since the analysis C4/C5 amendment (2026-12-28, per operator C4/C5 decision (b), relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28) the scanned-text forms of R6–R13 that hold the word are not matched
route by route: any occurrence of `pnpmfile` in scanned text, except the ignore forms `ignore-pnpmfile`,
`ignorePnpmfile`, `ignore_pnpmfile` and `--ignore-pnpmfile`, is one pnpmfile mention finding. The groups above only
sort the routes for plants (FR-009); they are unchanged, and R13's `configDependencies` / bare `--config` forms and
R14 keep their own forms.
Since the analysis C6/C7 amendment (2026-12-28, per operator C6/C7 decision (a), relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28) "scanned text" of a workflow or action file means its decoded YAML:
every key (read as `<key>:`) and scalar value as the `yaml` parser decodes it, escapes and escaped line breaks
resolved and YAML comments gone, split into decoded lines (contract "Decoded YAML"). A workflow or action file that is
not valid YAML is one finding. `package.json` scripts and `.npmrc` lines are scanned as before.
Since the operator Q1 (a) amendment (2026-12-28, per operator Q1 (a) / Q2 (a), relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28) that applies to `*.yml` and `*.yaml` workflow and action files only;
only they can give the "is not YAML" finding. "Scanned text" of any other file under `.github/actions/` is its raw
lines, every line counting: no comment rule, so a `#` line is scanned too (per operator Q3 (a), relayed by
orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, 2026-12-28; it replaces the Q1 reading that kept spec 003 FR-017's
YAML `#` rule there). Shell quoting in scanned text is not decoded (Q2 (a); spec Out of scope, #153).

## Age-override finding (extended)

`{ code: 'age override', file, line, message }` from `scripts/supply-chain/workspace.mjs`, mapped by
`scripts/check-hygiene.mjs` to `{ rule: 'security-age-exception', file, line, message }`. New message forms (pnpmfile
hook route; config-location route for R14): `contracts/hygiene-findings.md`. Validation: `line` is 0 when unknown;
`message` never contains the value of a setting (only the matched token; for a pnpmfile mention the token is the run
of letters, digits, `-`, `_` and `.` holding the word, so a value shows only where it itself holds `pnpmfile`, and
never past `=`, `:`, a quote, `/` or a space). In a workflow or action `*.yml` / `*.yaml` file `line` comes from the
YAML node range: the line of a decoded line within a literal block scalar (`|`), otherwise the line where the key or scalar starts;
the "is not YAML" finding has `line` 0 (analysis C6/C7 amendment). In any other scanned file under
`.github/actions/` (not `*.yml` / `*.yaml`), `line` is the raw line number (operator Q1 (a)). Findings with the same `file`, `line` and
`message` are reported once.

## Hygiene plant

Entry of `gates/plants/hygiene/plant.json`: `{ gate: 'hygiene', ciCommand, expectFailPattern, overlays }`, overlays
being `edits` (find/replace in a tracked file) or a `generator` (creates an untracked file). Four new entries P1–P4
(research R-04), appended after the 23 existing ones. `ciCommand` is the hygiene gate's step, which this feature
changes for every plant to run the detectors with `node` first (research R-06, FR-013):
`node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs && pnpm test:scripts && pnpm test:terminology`.
No `expectFailPattern` holds a line number.
