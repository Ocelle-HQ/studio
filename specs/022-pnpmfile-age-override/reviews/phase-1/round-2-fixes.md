# Phase 1, round 2 fixes

Red commit: 320245bd08b8861a6d5c91cdaf05d35ddf4ef89d (`red.sh 1 fix-2`: tests-only, red, recorded; red-fix-2.log:2583,
an assertion failure, `+ []` against the expected finding). Fix commit and tested candidate:
24fc67443b8154c21e0f5106e1d94ccc0551494f.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| ARCH-002 | fixed | workspace.test.mjs "a default pnpmfile path in a substitution or after a newline inside rm's command is not exempt (R13)": `rm -f a $(cp b .pnpmfile.cjs)`, ``rm -f a `cp b .pnpmfile.cjs` `` and `rm -f "$(cp b .pnpmfile.cjs)"` give one finding each, in a workflow and in a package.json script; `rm -f .pnpmfile.cjs`, `"rm -f .pnpmfile.cjs"` and `rm -f old .pnpmfile.cjs` stay clean, as do the round-1 clean cases | scripts/supply-chain/workspace.mjs `rmArgument`: a `$(` or a backtick before the path in rm's command refuses the exemption |
| ARCH-003 | not for the implementer: a document change for Planner Pim (contracts/hygiene-findings.md R12 line and research.md R-02 matcher row, to the approved form in approvals.md row 2026-12-27T21:53:42Z). No code change; no red test (non-behavioural) | none | specs/022-pnpmfile-age-override/contracts/hygiene-findings.md, research.md (planner) |
| R2-01 | fixed | same test: package.json scripts `rm -f a\ncp b .pnpmfile.cjs`, `rm -f a\n cp b .pnpmfile.cjs` and `rm -f a\r\ncp b .pnpmfile.cjs` (real newlines after parsing), and the workflow step `run: "rm -f a\ncp b .pnpmfile.cjs"` (YAML escape) give one finding each | scripts/supply-chain/workspace.mjs `rmArgument`: rm's command also ends at a newline or a carriage return, and any backslash before the path refuses the exemption |
| ARCH-004 | not changed (note, optional; depends on the ARCH-003 contract decision) | none | — |
| R2-02 | not changed (note, none required) | none | — |

## Checks run at the candidate

| Command | Result |
|---------|--------|
| `node --test scripts/supply-chain/workspace.test.mjs` | pass, 37/37 |
| `pnpm test:scripts` | pass, 731/731 |
| `pnpm test:terminology` | pass |
| `pnpm hygiene` (sync-check and check-hygiene) | pass, 0 findings |
