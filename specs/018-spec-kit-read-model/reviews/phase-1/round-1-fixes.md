# Phase 1, review round 1: fixes

Red commit `3c85795` (tests only), recorded by `red.sh 1 fix-1` (`red-commits` line `fix-1`, log `red-fix-1.log`,
exit 1). It failed on assertions, not on a load error: the two new enum cases of `rust-safe.test.mjs` (no finding
for an enum that holds `null`) and both cases of the new `generate.test.mjs` (`byCodeUnit` not exported, three
`.sort()` calls without a comparator). Fix commits: `087cf98` (code), `ac6792e` (measurements, T016 tick).
Tested candidate: `ac6792e`.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed: PR CI run 53061263108 at `12a4ccd` recorded (figures relayed by the orchestrator): contract gate step 177 s (+4 s over 173 s, budget +20 s), `proof (contract)` 401 s (-49 s from 450 s, budget +70 s), no budget exceeded; T016 ticked. Not a behaviour defect, so no red test. | none (docs) | `reviews/phase-1/measurements.md` § "T016: the branch figures" and the closed T016 note; `tasks.md` T016 |
| R1-02 | fixed: `ownProblems` rejects an `enum` that holds `null` as rule `null-enum`, with its pointer, whether or not the schema has a `type`; the header comment lists it | `rust-safe.test.mjs`: "an enum that holds null fails, with a type and without one (review R1-02)", "an enum that holds null fails inside an array item and a union branch (review R1-02)" | `scripts/spec-kit-contract/rust-safe.mjs` |
| R1-03 | fixed (note, done at the orchestrator's request): `generate.mjs` exports `byCodeUnit`, a UTF-16 code-unit comparator equal to the default order, and all four string sorts use it (`sortedKeys`, the example and schema file lists, the routes). `pnpm contract:generate` leaves the tree clean. SonarCloud configuration unchanged. | `generate.test.mjs`: "byCodeUnit orders strings as a default sort does", "every sort in generate.mjs names its comparator" | `scripts/spec-kit-contract/generate.mjs` |
| R1-04 | deferred: note only; excluding `**/*.generated.ts` from copy-paste detection changes a quality setting, which the operator decides (constitution IX) | none | - |
| R1-05 | deferred: note only; outside R9's list, for the next R9 revision | none | - |
| R1-06 | deferred: note only; nothing is dropped today (data-model.md § Errors fixes the media type) | none | - |
| R1-07 | deferred: note only; docs wording for the README rows, not asked for by a phase-1 task | none | - |
| R1-08 | deferred: note only; a change to invariant 7 of the contract table belongs in a later contract change | none | - |
| R1-09 | deferred: note only; the Rust side is phase 2 by the approved plan | none | - |

## Checks on `ac6792e`

Local environment as in `measurements.md` (4 vCPU Linux container, Node v22.24.0, pnpm 11.18.0).

| Command | Result |
|---|---|
| `pnpm contract:generate`, then `git status -- contracts packages scripts` | exit 0, clean (generated files byte-identical) |
| `node scripts/spec-kit-contract/check.mjs` | `spec-kit-contract: validated 54 documents` |
| `node scripts/spec-kit-contract/rust-safe.mjs` | `rust-safe: 0 problem(s)` |
| `pnpm contract:check && pnpm test:contract` | exit 0, 399 pass, 0 fail, 140 s |
| `pnpm contract:drift` | exit 0, in sync (204 files), 0 lines naming `contracts/spec-kit/` |
| `npm run -s hygiene` | sync-check in sync, `hygiene: 0 finding(s)` |
| `pnpm test:scripts` | exit 0, 1624 pass, 0 fail |
| `pnpm test:terminology` | exit 0, `terminology: 304 file(s) scanned, 0 finding(s)`, 15 pass |
| `pnpm lint`, `pnpm lint:no-io`, `pnpm lint:data-driven` | exit 0 each |
| `node scripts/gate-proof.mjs local --only contract --ref ac6792e` | `contract ok (planted exit 1, 314968 ms)`, exit 0 |
| cargo | not run: no file under `crates/` changed |
