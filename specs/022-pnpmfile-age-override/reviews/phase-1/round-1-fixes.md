# Phase 1, round 1 fixes

Red commit: 8e86d058abbc3ed1356eb6da9a36746d758c86aa (`red.sh 1 fix-1`: tests-only, red, recorded; red-fix-1.log,
assertion failures at lines 2559 and 2602). Fix commit and tested candidate: e83b77c8cd4f4e026a48e44edf7935e08757403c.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| ARCH-001 | fixed | workspace.test.mjs "a default pnpmfile path is exempt only as an argument of the rm command itself (R13)": `echo rm > .pnpmfile.cjs`, `printf 'x // rm ' > .pnpmfile.cjs`, `rm -f a > .pnpmfile.cjs` give one finding each (workflow and package.json script); `rm -f`, `rm -f old`, `sudo rm -f`, `LC_ALL=C rm -f` and `pnpm i && rm -f` of `.pnpmfile.cjs` stay clean, also in a multi-line `run: \|` block | scripts/supply-chain/workspace.mjs `RM_COMMAND`, `rmArgument`: exempt only when rm is the command word (after whitespace, a YAML `- run:` prefix or opening quote, env assignments or `sudo`) and no `<` / `>` comes before the path |
| R1-01 | fixed | same test: `rm -f a & cp b .pnpmfile.cjs` and `rm -f a &cp b .pnpmfile.cjs` give one finding | scripts/supply-chain/workspace.mjs `rmArgument`: the rm command ends at a single `&`; the bare `--config` segment rule keeps the contract boundaries |
| R1-02 | deferred: operator action, not a code change. The known tooling gap #63 (no `node_modules` in tdd-check worktrees) makes the three `check-hygiene.mjs` tests fail at both head and base and skips `security-age-exception.test.mjs`. It needs either a written operator acceptance for this phase or a tooling fix; the implementer may write neither. In a checkout with dependencies, `node --test scripts/hygiene/security-age-exception.test.mjs` passes 18/18 and `pnpm test:scripts` 730/730 at the candidate | none | specs/022-pnpmfile-age-override/reviews/phase-1/tdd-check.json (operator) |
| R1-03 | fixed (operator decision, option a, relayed by the orchestrator on 2026-12-27; no written decision record exists under reviews/ yet) | workspace.test.mjs "pnpm config set of a pnpmfile key after pnpm global options (R12, operator decision R1-03)": `pnpm --dir x`, `pnpm -C x`, `pnpm --dir=x`, `pnpm -w … --location project` before `config set` of each key give one finding with the exact token; `pnpm --dir x config set registry y` and `pnpm -C x install && echo config set pnpmfile` stay clean | scripts/supply-chain/workspace.mjs R12 pattern in `HOOK_PATTERNS`. The contract text (contracts/hygiene-findings.md R12, `pnpm config set [flags] …`) is not changed here and now spells a narrower form than the code |
| R1-04 | not changed (note, optional) | none | — |
| R1-05 | not changed (note, none required) | none | — |

## Checks run at the candidate

| Command | Result |
|---------|--------|
| `node --test scripts/supply-chain/workspace.test.mjs` | pass, 36/36 |
| `node --test scripts/hygiene/security-age-exception.test.mjs` | pass, 18/18 |
| `pnpm test:scripts` | pass, 730/730 |
| `pnpm test:terminology` | pass |
| `node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs` | pass, 0 findings |
