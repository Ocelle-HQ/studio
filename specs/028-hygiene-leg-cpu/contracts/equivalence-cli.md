# Contract: `scripts/hygiene/equivalence.mjs`

A repository tool (not a test file, not in any `ciCommand`). Node 22, no dependency beyond the scanner's own.

```text
node scripts/hygiene/equivalence.mjs record --baseline <rev> [--out <file>] [--force] [--fixtures <module>]
node scripts/hygiene/equivalence.mjs compare --baseline <rev> [--evidence <file>] [--control <rule>]
                                     [--tree <dir>]... [--baseline-scanner <dir>] [--new-scanner <dir>] [--fixtures <module>]
```

## Common rules

- **Baseline extraction.** `--baseline <rev>` resolves `<rev>` to a commit, extracts `scripts/` of that commit with
  `git archive` into a temporary directory and links the checkout's `node_modules` beside it, so the baseline scanner
  loads `yaml` (`scripts/check-hygiene.mjs` loads it through dynamic `import('yaml')`, which a static import scan
  does not show). `--baseline-scanner <dir>` uses a scanner directory as given instead (small form only).
- **Environment.** Every scanner spawn gets an explicit environment, never bare `...process.env`: `PATH`, the same
  `HOME`, `GIT_CONFIG_NOSYSTEM=1`, `GIT_CONFIG_GLOBAL` set to an empty file, and each `HYGIENE_*` variable set to the
  case's fake value or empty (plan D8). Parent `HYGIENE_*` values never reach a spawn.
- **Paths.** Every fixture spawn uses the fixture root as `cwd` and `--root`, with relative `--scan-dir`, `--record`
  and `--stories-index` arguments, so stdout is stored and compared unmodified and holds no machine path.
- **Default mode.** The clean tree is scanned with `--root <tree>`. Default mode and `--root <repository root>` differ
  only in `parseArgs` (the root defaults to the scanner's parent directory), which plan D8 freezes.
- **Nothing personal is written.** No output file holds an absolute path or the OS username (at most a boolean that
  it was a forbidden name).

## `record`

Builds the fixtures (`equivalence-fixtures.mjs`, or the module given by `--fixtures`) in a temporary directory, runs
the **baseline** scanner extracted from `<rev>` (never the working tree's) on them, and writes to `--out` (default
`scripts/hygiene/fixtures/equivalence-expected.json`):

- `baseline`: the revision and the blob ids of `scripts/check-hygiene.mjs` and every module it imports under
  `scripts/`;
- `in_process`: for each fixture file and each option set the fixtures use (the default options `{}`, as
  `scripts/contract/check.mjs` calls `scanText`, among them), the findings of the baseline `scanText`;
- `cli`: for each fixture and applicable mode, `{fixture, mode, argv, stdout, exit}` with `stdout` the complete text
  (every finding line and the closing count line), unmodified.

It refuses to overwrite an existing `--out` file without `--force` (exit 2). Exit 0, or 2 on a tool error.

## `compare`

1. Extracts the baseline scanner (Common rules). The new scanner is the working tree's (`--new-scanner <dir>` in the
   small form). The tool refuses (exit 2) when the two scanner directories are the same, or when tracked files of
   the working tree have uncommitted changes (the plant trees are checkouts of HEAD).
2. Runs both scanners on:
   - the clean tree (`--root <tree>`), a git checkout of HEAD (`git worktree add --detach`) with the untracked, not
     ignored files of the working tree copied in;
   - each plant of `gates/plants/hygiene/plant.json`, identified as `plant:<index>:<expectFailPattern>`, applied with
     `applyPlant` to its own such checkout, default mode;
   - every fixture in every mode it applies to.
   Small form: when any of `--tree`, `--baseline-scanner`, `--new-scanner` or `--fixtures` is given, only the trees
   given by `--tree` (each a git repository, scanned with `--root`) and the fixtures of `--fixtures` are compared; no
   clean tree and no plant. The default (none of them) is the full evidence run. The tool's own tests use only the
   small form.
3. Each case carries an expected exit: 0 for the clean tree; for a plant, 1 when its `expectFailPattern` matches the
   baseline scanner's stdout, else 0; for a fixture, the exit in the expected file. On the clean tree, a plant or a
   `--tree`, each side must exit 0 or 1 and print a count line; exit 2, an empty count line or an exit other than the
   expected one is a tool error, also when both sides agree.
4. Compares stdout byte for byte and exit status. Writes the evidence record (`data-model.md`, `equivalence.json`)
   with the blob ids of every module of the scanner's module set (`scripts/check-hygiene.mjs` and every module it
   imports under `scripts/`, plan D1) as each side loaded it.
5. Exit 0 when every case is the same; 1 at the first difference, printing `tree`, `mode`, and the first differing
   line of each output (line text of fixtures only; for the clean tree and plants, the finding line as the gate prints
   it); 2 on a tool error (bad revision, a scanner that exits with a status not in 0-2, exit 2 or a missing count line
   on a tree case, a plant that does not apply, a refused overwrite or dirty tree).

`--control <rule>`: the "new" scanner is a temporary copy of the working tree's scanner in which that rule is
disabled in the source of the module that emits it (its finding is never pushed), not by filtering the output after
the run. The command must exit 1; the evidence records it as `control`, with the control copy's blob ids for the whole
module set and the path of the emitting module, found by the same rule extraction the fixture coverage check uses
(plan D6); the blobs must differ from HEAD's in that module and equal HEAD's in every other. A rule that no module
of the set emits, or that more than one emits, is a tool error (exit 2). Exit 0 under `--control` is printed as a failure of the check itself (exit 1 with
`control not detected`).

Temporary directories and worktrees are removed on exit; the working tree is never modified.
