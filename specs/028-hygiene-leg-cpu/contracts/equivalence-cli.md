# Contract: `scripts/hygiene/equivalence.mjs`

A repository tool (not a test file, not in any `ciCommand`). Node 22, no dependency beyond the scanner's own.

```text
node scripts/hygiene/equivalence.mjs record [--out <file>]
node scripts/hygiene/equivalence.mjs compare --baseline <rev> [--evidence <file>] [--control <rule>]
```

## `record`

Builds the fixtures (`equivalence-fixtures.mjs`) in a temporary directory, runs the working tree's scanner on them in
every applicable mode, and writes `{cases: [{fixture, mode, argv, stdout, exit}]}` with `stdout` as the exact text
(finding lines only; fixture paths relative to the fixture root) to `--out` (default
`scripts/hygiene/fixtures/equivalence-expected.json`). Exit 0, or 2 on a tool error.

## `compare`

1. Resolves `<rev>` to a commit; extracts `scripts/` of that commit with `git archive` into a temporary directory and
   links the checkout's `node_modules` beside it, so the baseline scanner loads `yaml`.
2. Runs both scanners with the fixed environment (plan D8) on:
   - the clean working tree (`--root <tree>`, default mode);
   - each plant of `gates/plants/hygiene/plant.json`, applied with `applyPlant` to a temporary copy of the tree
     (tracked and untracked-not-ignored files), default mode;
   - every fixture in every mode it applies to.
3. Compares stdout byte for byte and exit status. Writes the evidence record (`data-model.md`, `equivalence.json`).
4. Exit 0 when every case is the same; 1 at the first difference, printing `tree`, `mode`, and the first differing
   line of each output (line text of fixtures only; for the clean tree and plants, the finding line as the gate prints
   it); 2 on a tool error (bad revision, a scanner that exits with a status not in 0-2, a plant that does not apply).

`--control <rule>`: the "new" scanner is a temporary copy of the working tree's scanner whose output drops every line
of that rule (`FINDING [<rule>]`) and adjusts the count line. The command must exit 1; the evidence records it as
`control`. Exit 0 under `--control` is printed as a failure of the check itself (exit 1 with
`control not detected`).

Temporary directories are removed on exit; the working tree is never modified.
