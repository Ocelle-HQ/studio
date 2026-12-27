# Data model: Treat pnpmfile hooks as an age override

No stored data. The entities are the inputs and outputs of the hygiene rule.

## Hook route

One of R1–R12 (spec table; research R-01). Groups, used for plants (FR-009):

| Group | Routes | Detected from |
|---|---|---|
| tracked pnpmfile | R1, R2 | the hygiene file list (`git ls-files -co --exclude-standard`), basename `.pnpmfile.cjs` / `.pnpmfile.mjs`, outside `node_modules/` |
| workspace key | R3, R4, R5 | top-level keys `pnpmfile`, `globalPnpmfile`, `configDependencies` of every listed `pnpm-workspace.yaml` (parsed) |
| command-line flag | R6, R7, R8, R12 | scanned text (research R-02) |
| environment variable / `.npmrc` | R9, R10, R11 | scanned text (research R-02) |

## Age-override finding (extended)

`{ code: 'age override', file, line, message }` from `scripts/supply-chain/workspace.mjs`, mapped by
`scripts/check-hygiene.mjs` to `{ rule: 'security-age-exception', file, line, message }`. New message forms:
`contracts/hygiene-findings.md`. Validation: `line` is 0 when unknown; `message` never contains the value of a
setting (only the matched token).

## Hygiene plant

Entry of `gates/plants/hygiene/plant.json`: `{ gate: 'hygiene', ciCommand, expectFailPattern, overlays }`, overlays
being `edits` (find/replace in a tracked file) or a `generator` (creates an untracked file). Four new entries P1–P4
(research R-04). `ciCommand` is the hygiene gate's step, unchanged.
