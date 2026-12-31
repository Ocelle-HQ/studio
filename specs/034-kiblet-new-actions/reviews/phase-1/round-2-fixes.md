# Phase 1 review round 2: fixes

Tested candidate: `e682048c9de748b3bb605e815b82bfc1d6add706`.

Red commit: `99cabbc526c6ef3ad5c336f8256dc125f1d4c811` (`red-fix-2.log`). Only G8 and G13 of
`tooling/speckit/test/constitution-ii.test.mjs` fail there. G14 is unchanged and passes at both commits.

"Record" is `specs/029-constitution-kiblet-boundary/spec.md`, Addition 1. "Lenses" are `rust-host`, `lit` and `svelte` in
`tooling/speckit/governance/classes.json`.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| OP-01 | fixed | G13 (record), G8 (lenses) | Record: Terms, "Actions and hosts", FR-025. Lenses: all three |
| OP-02 | fixed | G13, G8 | Record: D29, "Actions and hosts", FR-025, K20. Lenses: `lit` and `svelte` say what is lasting, `rust-host` says when the answer is not connected |
| OP-03 | fixed | G13, G8 | Record: Terms, FR-025. Lenses: `lit` and `svelte` |
| OP-04 | fixed | G13, G8 | Record: FR-027. Lenses: all three |
| OP-05 | fixed | G13 | Record: "Accepted risk" |
| OP-06 | fixed | G13, G8 | Record: the whole addition, 22 examples. Its copy in this mission's `spec.md` and plan P2 were already changed in `98746bcc`; this fix does not touch them |

The texts were copied by a script from the committed `spec.md` ("The addition") and `plan.md` (P2), not typed. The record
has the SHA-256 `9c48d2a84db772cdf881390f20ba34ad6185a2dddd8f2c22dc531f496a1adcf0` that round 2 names.

## Runs

`red.sh 1 fix-2` was started twice on the same red commit. The first run was cut off by the caller's time limit of 590
seconds before it gave a result. Its partial log showed G8 and G13 as the only failures; it was replaced by the log of
the second, complete run.

| Command, on the candidate | Result |
|---|---|
| `node --test tooling/speckit/test/constitution-ii.test.mjs` | exit 0, 14 passed |
| `npm run hygiene` | exit 0, 0 findings, sync check in sync |
| `pnpm test:scripts` | exit 0, 1587 passed, 0 failed, 0 skipped |
