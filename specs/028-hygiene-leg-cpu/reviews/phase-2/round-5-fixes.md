# Phase 2, round 5 fixes

Tested candidate: ae797b4e (`docs(028-hygiene-leg-cpu): re-record T029 diff check at final head a3578197`). It
changes only `specs/028-hygiene-leg-cpu/evidence/leg.json`. Its code equals the final head a3578197
(`git diff --name-only ae797b4e a3578197 -- . ':(exclude)specs/028-hygiene-leg-cpu'` is empty).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R5-01 | fixed | none: records only, no behaviour change (see below) | specs/028-hygiene-leg-cpu/evidence/leg.json `diff_check` and `diff_check_history` (ae797b4e) |
| R5-02 | note, no change | n/a | n/a |

## R5-01

ae797b4e re-applies 1dc32589 with `git cherry-pick -n 1dc32589`, which the recovery revert 2d11a5fc removed. It is a
new commit. History was not rewritten. Before the cherry-pick, `leg.json` at HEAD was identical to the version at
1dc32589's parent, so the cherry-pick applied cleanly. After it, `leg.json` is byte-identical to the version at
1dc32589.

Before committing, I checked the record against the tree:

- `diff_check.base` is ef8cd2bf and `diff_check.head` is a35781972be33620c36026d21c9b9aea5d96c74a.
- Check 1 (allowed change set) is `fail`. Its notes name `scripts/hygiene/equivalence.mjs` and
  `scripts/hygiene/equivalence-fixtures.mjs` as outside the allowed set. They list the rest of
  `git diff --name-only ef8cd2bf a3578197` (package.json, the two `scripts/hygiene/equivalence*.test.mjs` files, the
  eight `tooling/speckit/test/` files and the feature records) as inside it. That matches the actual diff exactly.
- Check 4 (untouched directory suites) is `fail`. Its notes name all four files that
  `git diff --name-only ef8cd2bf a3578197 -- scripts/hygiene scripts/gate-proof scripts/supply-chain scripts/vendor`
  lists: `equivalence.mjs`, `equivalence-fixtures.mjs`, `equivalence.test.mjs` and `equivalence-fixtures.test.mjs`.
- `ok` is `false`, which agrees with `checks[]` (data-model.md "Diff check"). `ok_basis` explains why.
- `deviation` names the four files and commits e08269f1 and 85cc09f7. It also names the operator decision
  `specs/028-hygiene-leg-cpu/reviews/phase-2/architecture-4-decision.md` (commit 95e8d6a7, ARCH-006, choice
  `overrule`) as the basis for accepting the deviation.
- The 358a8e97 record is kept in `diff_check_history`, marked `superseded_by` a3578197 with a history-only note.
- No check was edited to pass.

## Behaviour

No red commit. The finding concerns a record, not a behaviour: the change touches only `evidence/leg.json`, and no
code, test or configuration changed.

## Checks at ae797b4e

| Command | Result |
|---|---|
| `node scripts/check-hygiene.mjs` | 0 findings, exit 0 (also run before the commit) |
| `pnpm lint` | exit 0 (also run before the commit) |
| `node tooling/speckit/bin/sync-check.mjs` | exit 0 |
| `node scripts/test-inventory.mjs compare --expected specs/028-hygiene-leg-cpu/evidence/test-inventory-phase-1.txt` | identical, 1617 tests, exit 0 |
| `pnpm test:scripts` | 1617 tests, 1617 pass, 0 fail, 0 skipped, exit 0 |
| `git diff --name-only ef8cd2bf a3578197 -- scripts/hygiene scripts/gate-proof scripts/supply-chain scripts/vendor` | the four `scripts/hygiene/equivalence*` files, as the record says |

## Not done in this step

- R5-02 (CI jobs not started because of the billing lock) cannot be fixed in the repository. `Gate: all` must be
  green on the landing head once Actions runs jobs again.
- `tasks.md` and the review file were not edited. Nothing was pushed.
