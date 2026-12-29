# Phase 2 review round 4: fixes

Round 4 reviewed the earlier candidate `3a4988518f68bfb38de3335ac99cb28fb750576c`. Both blocking findings had
already been fixed by commits that came after that candidate and are on the current HEAD. This round changes no code,
test, plan or contract. It checks the earlier fixes at the current HEAD and records them. No red commit: ARCH-001
is a design-artifact finding (no behaviour defect), and the fix for R4-01 is a test-fixture race that round 3's fix
record already covers (strengthened in its fix commit, see `round-3-fixes.md`).

Tested candidate: `e788dd7a790351740040b638a05c29259c311c26`. The note commit that follows it adds only this file.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| ARCH-001 | fixed (by ce59fbe7, Planner Pim's plan and contract remediation, re-approved in a4555942; no code change, as the finding asked) | none (docs only) | `contracts/leg-cli.md` line 54 adds the `stage tracing needs bash 4.1 or later at /bin/bash (found <X.Y>)` / `(found none)` refusal to the exit-status list. `plan.md` D3 (lines 124-130) now says `/bin/bash -c <ciCommand>` with a fixed path and PATH unchanged, and that the bash 4.1 probe runs once per leg before any run. Both cite round-2.md OP-01 and OP-02 |
| R4-01 | fixed (by 9d3a5366, recorded in 2c78fa42 as OP-03); checked again at the current HEAD | none (fixture race; the assertion `plant 1 before plant 0` is unchanged since red) | `scripts/gate-proof/gate-proof.test.mjs` `POOL_GATE`: plant 0 waits until the leg has restored plant 1's flag. At `e788dd7a`: full `pnpm test:scripts` 1554/1554, 0 fail, 0 skipped, in 3 of 3 runs; the pool tests alone (`--test-name-pattern=pool`, 9 tests) passed 8 of 8 runs |
| ARCH-002 | note, not changed: no hygiene plant has a prepare today; the finding is non-blocking | — | — |
| ARCH-003 | note, not changed: non-blocking docs hygiene in tasks.md / research.md, which belong to the planner | — | — |

Checks at the tested candidate: `pnpm test:scripts` exit 0 (1554/1554, 3 runs); `pnpm hygiene` exit 0; `npx eslint
scripts/gate-proof` exit 0.
