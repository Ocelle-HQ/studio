# Phase 3, review round 2: fixes

Tested candidate: `0d8d2f2` (see `evidence.md`, "Review round 2 fixes"). Both findings are refactors with no
behaviour change: no red commit and no `red.sh` run. The pinning tests (`caacfb7`) pass on the code from before the
fix (74 of 74) and on the candidate (74 of 74). Each is shown meaningful by a mutation of the old code that it
catches and the earlier suite does not (`mutation-fix-2.log`). `community-templates.test.mjs` is SKIPPED by
`story-test.sh` (studio#63), so these runs were by hand in a scratch worktree with `pnpm install --frozen-lockfile
--offline`.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| OP-01 | fixed: `show()` uses `JSON.stringify(value) ?? String(value)` with no comparison to `undefined`; identical for every input, as `JSON.stringify` returns a string or `undefined`. No NOSONAR | none (refactor). Pinning test `issue forms: a malformed id that JSON cannot render is shown with String()` (undefined, function, symbol, `toJSON` returning undefined); it kills mutations `String(json)` and `value === undefined ? ...`, which the earlier suite survives | `scripts/hygiene/community-templates.mjs` (`0d8d2f2`), `scripts/hygiene/community-templates.test.mjs` (`caacfb7`) |
| OP-02 | fixed: the heading check matches only the opening `/^ {0,3}#{1,6}[ \t]/`, slices the rest of the line off and trims it. A line holding a lone CR, U+2028 or U+2029 stays a non-heading, as `.` in the old `(.*)$` never matched those. 2,000,000 fuzzed lines give 0 differences, and the worst case drops from 2791.9 ms to 0.1 ms. No NOSONAR. The file's other regexes do not have this shape and were left unchanged | none (refactor). Pinning tests `a prompt heading within the boundaries is accepted` and `a prompt heading outside the boundaries is a problem` (0/3/4 leading spaces, leading tab, 1/6/7 hashes, tab separator, no separator, trailing whitespace, no-break space, CRLF, lone CR, U+2028, U+2029); they kill 12 mutations of the old regex, trim and split, which the earlier suite survives | `scripts/hygiene/community-templates.mjs` (`0d8d2f2`), `scripts/hygiene/community-templates.test.mjs` (`caacfb7`) |
