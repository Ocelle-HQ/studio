# Contract: `scripts/test-inventory.mjs`

```text
node scripts/test-inventory.mjs record --out <file> [-- <command…>]
node scripts/test-inventory.mjs compare --expected <file> [-- <command…>]
```

The command defaults to the `test:scripts` file list run as `node --test --test-reporter=tap <list>` (read from
`package.json`, never a copy). The tool parses TAP: each `# Subtest: <name>` opens a level by indentation; each
`ok`/`not ok` line closes it. A test is a leaf (a subtest with no child subtests); its line is its ancestors' names and
its own joined by ` > `. Output: lines sorted by byte order, duplicates kept, then `count: <n>`.

- `record`: writes the list. Exit 0 if the command's tests all passed, 1 otherwise (the list is still written).
- `compare`: builds the list and compares with `--expected`. Exit 0 when identical; 1 with the first missing line
  (in expected, not in actual) and the first extra line, and both counts; 2 on a parse or tool error.

A test that fails still appears in the list; a skipped or todo test appears with a ` # SKIP` / ` # TODO` suffix, so a
test turned into a skip is a difference.
