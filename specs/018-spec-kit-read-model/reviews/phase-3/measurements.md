# Phase 3 measurements

Recorded by the implementer for the phase review (analysis C10). The budget is +70 s on the contract proof leg over
the phase-1 base of 450 s.

## CI, phase-2 head (the figure phase 3 starts from)

Run 53099945556 at cea6302, 24 of 24 jobs green:

| Job | Time | Against the base |
|---|---|---|
| proof (contract) | 511 s | +61 s over 450 s; 9 s of the +70 s budget left |
| proof (rust) | 167 s | |
| contract | 204 s | |

The CI figure for phase 3 itself does not exist yet: nothing was pushed. It must be read from the branch's first CI
run after this phase is pushed.

## Local, contract proof leg (`node scripts/gate-proof.mjs local --only contract`)

Same machine, worktree of HEAD each time:

| Commit | Result | Wall clock |
|---|---|---|
| 5de0a11 (before phase 3) | `contract ok (planted exit 1, 329634 ms)` | 5 min 33 s |
| 250a90f (phase 3 green) | `contract ok (planted exit 1, 300408 ms)` | 5 min 9 s |

On this machine the two runs differ by more than phase 3 could add, in the other direction, so the local leg does not
show the growth. Here is what phase 3 adds to the leg:

- one more planted run (plant 4, 15 plants in total). It runs the whole of `pnpm contract:check` and stops in
  `no-copy`. `pnpm contract:check` takes about 7.5 s locally, of which `no-copy` is about 3 s and `no-parse` about
  0.7 s;
- on the clean run, `no-copy` and `no-parse` (about 4 s), plus the new `test:contract` cases;
- every other planted run stops in the vendored or Spec Kit check, before `no-copy`, so it costs nothing more.

Phase 1 measured about 12.7 s per planted run locally and about 23 s in CI. On that ratio, phase 3 adds an estimated
15 to 25 s to the CI leg. That is more than the 9 s left in the budget, so the leg would come to about 526 to 536 s
against 520 s. Only the CI run can settle it. If CI confirms it, the fix needs an operator decision, for example a
larger budget or a cheaper plant 4. Reordering `contract:check` would be a plan change.

## Corpus size

The committed raw trees hold 215 files and 1849757 bytes, matching PROVENANCE.md § Sizes (measured with
`git ls-files` and `wc -c` on the committed trees). The model holds 78 files and 398252 bytes.

## SC-005 (manual), partial

In a scratch directory outside the repository:

- `specify init empty-project` with the R11 command line exited 0. `diff -r` against `raw/empty-project` found only
  three differences, all install timestamps (`installed_at` in the two integration manifests, and `installed_at` and
  `updated_at` in `workflow-registry.json`).
- The two E5 commands, replayed, gave a tail byte-identical to the last 300066 bytes of
  `raw/unknown-content/specs/001-starter-log/research.md`. The 788 bytes before it are the size PROVENANCE.md records.
- Not done: replaying the slash commands of the other situations. An agent runs them, and their bytes are expected to
  differ. The reviewer still has to compare the situations with US3 scenario 5.
