# Phase 4 review round 1: fixes

Tested candidate: 15916f8ff71bb93fb9ccb988e6b09d6810541731

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed | none: docs only, no behaviour defect (red skipped per the procedure) | docs/ci.md:346-358; specs/003-security-age-exceptions/spec.md:161-168 and 348-355; specs/003-security-age-exceptions/data-model.md:90. The refused routes (`configDependencies`, a bare `--config` in `pnpm add` / `install`, the config-location settings) are now separated by semicolons from the "other than the four `ignore-pnpmfile` forms" clause, and each note adds "The only exemptions are the four `ignore-pnpmfile` forms." Commit 15916f8. |
| ARCH-013 | deferred: note, not blocking; the CI `Gate: proof (hygiene)` wall time is only available from this branch's pull-request run, so the local figure is replaced at landing as Andy's remedy says | none | docs/ci.md:179, 190-193 (unchanged) |

## Checks on the tested candidate

| Command | Result |
|---|---|
| `CI=true pnpm test:scripts` | pass, 749/749, 0 skipped |
| `pnpm lint` | pass, exit 0 |
| `node scripts/check-hygiene.mjs` | pass, exit 0, 0 findings |
| `node tooling/speckit/bin/sync-check.mjs` | pass, exit 0, in sync |
