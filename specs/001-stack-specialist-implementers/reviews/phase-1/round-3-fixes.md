# Phase 1 review round 3: fixes

Tested candidate: `01e5ac9c39afd538257a606ecef69b113095c3e2`. Red commit: `4f41e481c0a6bef761da43da8669e181c42118e1`
(`red-commits` label `fix-3`, `red-fix-3.log`). The new timing test fails on its assertion there: `parsePhases took
5747 ms on a 100000-space heading`. The only other failures in the log are the three hygiene tests that need `yaml`
in the clean worktree, the known gap in approvals rows `tdd-gap-phase-1` and `tdd-gap-phases-2-8`.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| OP-01 | fixed | skipped: no behaviour change. The explicit compare gives the default sort's UTF-16 code-unit order, so no test can fail first; the existing `paths are sorted, unique, ...` test still covers the order | `tooling/speckit/bin/lib/phase-paths.mjs`: `extractPaths` sorts with `byCodeUnit = (a, b) => (a < b ? -1 : a > b ? 1 : 0)`, not localeCompare |
| OP-02 | fixed | `a long adversarial heading line is parsed in linear time and does not match (review OP-02)` (a 100000-space heading ending in `\r` returns no phase in under 250 ms; the same with a title still matches) and `phase headings match as before: ... (review OP-02)` (a table of 15 heading lines: CRLF, U+2028/U+2029, tabs, empty and whitespace-only titles, malformed headings). The table passed against the old regex in the red commit, so it pins the old matches | `tooling/speckit/bin/lib/phase-paths.mjs`: `PHASE_HEADING = /^## Phase ([0-9]+):\s*(\S[^\n\r\u2028\u2029]*)?$/`. The title starts with a non-space and holds no line terminator, so no quantifiers overlap. An empty title leaves group 2 undefined, which `parsePhases` reads as `''` |

The fix commit also imports `performance` from `node:perf_hooks` in the test file, because eslint's `no-undef` flagged
the global. The assertions are unchanged. A further 300000-case random comparison of the old and new regex outside
the repository found no difference in match or groups.

Checks on the candidate:
- `node --test tooling/speckit/test/phase-paths.test.mjs`: 20/20.
- `npm run test:scripts`: 903/903, 0 skipped.
- `npm run hygiene`: 0 findings.
- `npm run lint`: clean.
