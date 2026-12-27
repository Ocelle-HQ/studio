# Data model: Treat pnpmfile hooks as an age override

No stored data. The entities are the inputs and outputs of the hygiene rule.

## Hook route

One of R1–R14 (spec table; research R-01). Groups, used for plants (FR-009):

| Group | Routes | Detected from |
|---|---|---|
| tracked pnpmfile | R1, R2 | the hygiene file list (`git ls-files -co --exclude-standard`): any path with a segment matching `/^\.pnpmfile\./i` (Node's resolution of the default names), outside `node_modules/` |
| workspace key | R3, R4, R5 | top-level keys `pnpmfile`, `globalPnpmfile`, `configDependencies` of every listed `pnpm-workspace.yaml` (parsed); a document that is not a plain object (missing, empty, comments only, scalar, list) has no keys |
| command-line flag | R6, R7, R8, R12, R13, R14 flag forms | scanned text (research R-02) |
| environment variable / `.npmrc` | R9, R10, R11, R14 variable forms | scanned text (research R-02) |

R13's key-name form (`configDependencies`, `globalPnpmfile`, `pnpmfile:` written by a script or step) and its
default-pnpmfile form (any `.pnpmfile.` path, `rm` arguments included, since the phase 1 gate) are scanned text too
and sit with the command-line group.
R14's variable forms include `XDG_CONFIG_HOME` and `HOME` being set.
R11 (`pnpmfile=` / `global-pnpmfile=` in any spelling) is matched anywhere in a scanned line or script, not only as an
`.npmrc` key, and R12 includes `npm config set`, since the analysis C3 amendment (2026-12-27); the groups are
unchanged.

## Age-override finding (extended)

`{ code: 'age override', file, line, message }` from `scripts/supply-chain/workspace.mjs`, mapped by
`scripts/check-hygiene.mjs` to `{ rule: 'security-age-exception', file, line, message }`. New message forms (pnpmfile
hook route; config-location route for R14): `contracts/hygiene-findings.md`. Validation: `line` is 0 when unknown;
`message` never contains the value of a setting (only the matched token).

## Hygiene plant

Entry of `gates/plants/hygiene/plant.json`: `{ gate: 'hygiene', ciCommand, expectFailPattern, overlays }`, overlays
being `edits` (find/replace in a tracked file) or a `generator` (creates an untracked file). Four new entries P1–P4
(research R-04), appended after the 23 existing ones. `ciCommand` is the hygiene gate's step, which this feature
changes for every plant to run the detectors with `node` first (research R-06, FR-013):
`node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs && pnpm test:scripts && pnpm test:terminology`.
No `expectFailPattern` holds a line number.
