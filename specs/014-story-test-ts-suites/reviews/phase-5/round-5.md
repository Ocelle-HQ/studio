---
phase: 5
round: 5
reviewer: reviewer-renata
verdict: changes_requested
base: 9ea1bf18f11d98a36ea6a6a481248762b3fc66d0
head: 7313f9ceb89ad52e77848d311eca61674984fdac
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene, rust-host, lit]
---

# Phase 5 review, round 5

This round reviews phase 5 of `specs/014-story-test-ts-suites` after the operator's landing round 4 (OP-01). The
change class is `governance-security`. `review-plan.mjs phase 5` gives the lenses security, ci-perf, docs-hygiene,
rust-host and lit. The two stack lenses appear only because the two main merges (1c365c7, 1eb1b49) put main's
`Cargo.toml`, `crates/kitty-core/src/contract.rs` and `packages/mission-ui/package.json` into the phase range. Phase 5's
own commits touch neither stack. Architect Andy does not apply (`architecture-check.sh required` prints
`{"applicable":false}`).

Tested candidate: `dc8dd8d`. The commits after it touch only evidence: `013500f` adds the fix note, `red-commits` and
`red-fix-4.log`, and `7313f9c` adds the tdd-check logs and `tdd-check.json`, as `git diff --name-only` shows. The
checks below ran on HEAD `7313f9c`, which has the same code and tests as `dc8dd8d`.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R5-01 | blocking | red-first | ci-perf | reviews/phase-5/tdd-check.json; check-final-tests-on-base.log:8679 | `tdd-check.sh 5` (head `013500f`) reports `fail`. Red `86b6274` exits 1, red `521664e` (fix-4) exits 1 and HEAD exits 0, but the final tests on base exit 2 (counted 2). That problem rule is binding, so this round cannot approve. I judge it **a main-merge artifact and not a phase-5 defect**. Evidence is in "Base failure analysis" below. In short, the base run now overlays main's tests and installs with main's dependency bumps on top of base `9ea1bf1`. Four node files are unusable (exit 2): `landing-record`, `profile-scorecard` and `sync-check` need main's modules and exports (`landing-record.mjs`, `GIT_LOCATIONS`, `profileParts`, all from fcf060a / #96), and `stylelint-exceptions` lost packages in the middle of its run. I reproduced the stylelint loss: an unchanged test (`scripts/manifest-screen.test.mjs`, through `scripts/check-manifest.mjs`'s `pnpm --filter … exec`) reinstalls the worktree's `node_modules` to base's manifests. No rule subtracts a merged main range, and with no scaffold no rule counts these exit-2 signals as red. | **Operator decision**, as in phase 4 round 2 (R2-01). Either accept phase 5 at this round through `accept.sh`, citing the pass at `29335b6` (round 3), red `521664e` exit 1, HEAD exit 0 and this analysis, or direct a tooling change outside phase 5's scope. Phase 5's code needs no change. |
| R5-02 | note | contract-fidelity | ci-perf | tooling/speckit/bin/story-setup.sh:17-20, 99-104; scripts/check-manifest.mjs:31-35 | This is a latent gap in the D3 overlay, which phases 1 and 3 built; phase 5 did not change it. D3 installs HEAD's dependencies and then restores the run commit's `package.json` and `pnpm-lock.yaml`, so node_modules and the manifests disagree on purpose. pnpm 11's dependency check before `pnpm exec`/`pnpm run` sees that mismatch and reinstalls to the run commit's manifests while other test files run in parallel. That breaks D3's premise that "the tests then run with HEAD's node_modules". It fails closed (unusable exit 2, never a false pass), but it makes a base run nondeterministic whenever a phase range changes dependency versions. | Follow-up issue, not phase 5: export `npm_config_verify_deps_before_run=false` (or the equivalent) into the environment of the base and scaffold test runs, with a fixture test. |
| R5-03 | note | security | security | round-4-fixes.md | The implementer reports that it filled the shared offline pnpm store with `pnpm fetch` from a scratch copy. The fix note does not record this. The fetch happened outside the repository and changed no tracked file. `pnpm fetch` takes the versions and integrity hashes from the committed lockfile (main's, which passed main's age gate), so it brings in no package outside the lockfile, and the setup install stays `--offline --frozen-lockfile`. It changes the environment that the check's offline install depends on (measurements R-02), so it should be written down. | Record environment preparation such as a store fetch, with the lockfile commit it used, in the fix note or `measurements.md` from now on. No change is needed for this round. |
| R5-04 | note | red-first | security | reviews/phase-5/red-commits | The red commit was amended once (`6dfcb8f` → `521664e`, reflog 02:04 → 02:19). `6dfcb8f` is on no remote branch, so the amend happened before any push. `red.sh` line 6 allows exactly this ("A commit that is not red is not recorded: strengthen the tests, amend, and run again"). The fix note explains why: the first attempt was exit 2, a module error, and was not recorded. The recorded red changes only `sync-check.test.mjs`. | None. |

## Base failure analysis

- **The cause is the two main merges.** The phase range `9ea1bf1..HEAD` now carries main's changes. The overlay
  manifests from `013500f` (`package.json`, `pnpm-lock.yaml`, `packages/mission-ui/package.json`,
  `apps/storybook/package.json`) bump `@eslint/js` 9.39.5→10.0.1, `stylelint-declaration-strict-value` 1.12.1→1.13.0,
  `eslint-plugin-lit`, `eslint-plugin-svelte`, `svelte-eslint-parser`, `typescript-eslint` and others. Phase 5's own
  manifest change before the merges was the `test:scripts` list only, which explains the pass at `29335b6`.
- **The packages the base log reports missing are exactly the bumped ones.** The log names
  `stylelint-declaration-strict-value`, `@eslint/js`, `eslint-plugin-lit`, `eslint-plugin-svelte`,
  `svelte-eslint-parser` and `typescript-eslint`. Within the one file, results switch between pass and fail
  (103 pass, then a run of "Could not find", then passes again), which fits a reinstall happening during the run
  and does not fit a store miss at setup.
- **Reproduction** in a disposable worktree at `9ea1bf1`, deleted afterwards and never committed:
  `story-setup.sh` with the same overlay produced a clean install, and `node_modules/stylelint-declaration-strict-value`
  pointed to 1.13.0. `node --test scripts/stylelint-exceptions.test.mjs` on its own passed 426/426. I then ran each
  node test file one at a time and checked the link after each. The link changed to
  `stylelint-declaration-strict-value@1.12.1…` right after `scripts/manifest-screen.test.mjs`, and
  `node_modules/.modules.yaml` was rewritten at that moment. That test spawns `scripts/check-manifest.mjs`, which runs
  `pnpm --filter … exec cem analyze` from the worktree root. Neither file has changed since the initial import
  (`485ba73`). Four other pnpm-invoking tests (`security-age-exception`, `supply-chain/workspace`,
  `gate-proof/locked-fetch`, `supply-chain/check-online`) and `story-test-exit` left node_modules unchanged.
- **The other three exit-2 files are main's too.** `landing-record.test.mjs` fails with ERR_MODULE_NOT_FOUND
  (`landing-record.mjs` was added on main in fcf060a). `profile-scorecard.test.mjs` fails because
  `route-implementer.mjs` has no export `GIT_LOCATIONS` (fcf060a). `sync-check.test.mjs` fails at line 621, where a
  child process imports `profileParts` (fcf060a). These failures do not come from fix-4's helper: the file uses a
  namespace import, and on `521664e` it gave a clean assertion red, exit 1. So even without the stylelint loss,
  the base run would stay exit 2 under the FR-018 rule (no scaffold).
- **Per-file comparison** of this base log with round 3's (`6205021`): every changed file is main's, or a list test
  that reads main's files. No phase-5 test file changed its outcome for a reason in phase 5's code.
- **Does it implicate 014's code?** Not phase 5's code. It does expose R5-02, a latent D3 gap in 014's earlier
  phases. That gap explains the stylelint part, but it is not the only reason the run is unusable.

## Contract fidelity

OP-01 asked to narrow main's rule so that a tracked `tooling/speckit/test/*.test.mjs` passes when it is named in
`test:scripts` or `test:story-flow`, with a test-first fix, a file in neither list still failing, an accurate name and
message, and `story-test-lists`' exactly-one rule kept.

- `tooling/speckit/bin/sync-check.mjs:105-112` adds `TEST_LISTS = ['test:scripts', 'test:story-flow']` and a pure
  `unlistedTests(files, scripts)` that matches exact whitespace-separated tokens. The repository check
  (`sync-check.test.mjs:178-186`) uses it, and the test name and message say "test:scripts or test:story-flow".
- I probed the boundary in a scratch call that I did not commit. A token that is a suffix-extended name (`x.test.mjs.bak`),
  a file only in `test:scripts:dormant`, a file only in an unrelated script, and `null` scripts each flag the file.
  A tab-separated `test:story-flow` entry is accepted. The rule fails closed. A directory token would not count as
  naming a file, which is stricter, not weaker.
- `story-test-lists.test.mjs` has not changed since round 4 (`git diff --quiet 0483a99 HEAD`), so the exactly-one
  rule stays.
- CI cost is unchanged: no job was added, and `test:story-flow` stays out of CI as docs/ci.md:96 documents, per the
  operator's choice (a).

## Test quality

- Red `521664e` changes only `tooling/speckit/test/sync-check.test.mjs`. In `red-fix-4.log`, exactly two tests fail,
  both on the assertion `sync-check.mjs exports unlistedTests` (lines 11502 and 11530): the right reason, missing
  behaviour. tdd-check re-ran it with exit 1.
- `git diff 521664e..HEAD -- tooling/speckit/test/` is empty, so nothing was weakened after the red commit.
- The fixture case asserts concrete outputs: `[c, d]` for a dormant-only file and a file in no list, `[]` when both
  are listed, `[b]` when `test:story-flow` is missing, and `[a]` for empty scripts. These are unconditional
  assertions with no skip or only.
- The old rule (`test:scripts` only) is loosened by the operator's explicit decision in round 4. This is not a
  weakening by the implementer, and the replacement still fails a file that never runs.

## Checks run

| Command | Candidate SHA | Result |
|---------|---------------|--------|
| `npm run -s test:scripts` | `7313f9c` (code = `dc8dd8d`) | pass: 1327 tests, 0 failed, exit 0 |
| `node tooling/speckit/bin/sync-check.mjs` | `7313f9c` | pass: in sync, exit 0 |
| `npm run -s hygiene` | `7313f9c` | pass: 0 findings, exit 0 |
| `tdd-check.sh 5` (automatic, `tdd-check.json`) | head `013500f` | **fail**: reds exit 1 and 1, HEAD 0, final tests on base raw 2, counted 2. See R5-01. I did not re-run it at `7313f9c`, because `013500f..7313f9c` adds only this check's own evidence files and a re-run would rewrite the committed evidence that this round rests on. |
| Base-failure reproduction (disposable worktree at `9ea1bf1`, D3 overlay from `013500f`) | `9ea1bf1` + overlay | `stylelint-exceptions` alone 426/426 pass; the node_modules reinstall is triggered by `manifest-screen.test.mjs` |
| `architecture-check.sh required` | `7313f9c` | `{"applicable":false}` |
| `cargo` checks | not run | Phase 5 changes no Rust. The tdd-check HEAD run includes the cargo suite, which passed (exit 0). |

## Lenses

- **security.** The rule change fails closed (boundary probes above). No workflow, permission or pin changed in
  phase 5's own commits. The store fetch is covered in R5-03 and the amend in R5-04. tdd-check still refuses an unusable
  base run instead of counting it as red, which is the intended fail-closed behaviour.
- **ci-perf.** CI time is unchanged and no gate was skipped or counted as success. R5-02 is a determinism gap in the
  local check, not in CI.
- **docs-hygiene.** `round-4-fixes.md`, the commit messages and the new comments contain no sandbox, home or
  temporary paths and no private references. A grep of every file changed since `0483a99` found none. The new comment
  at `sync-check.mjs:105-107` is accurate. The fix note leaves out the store fetch (R5-03).
- **rust-host, lit.** These lenses come only from main's merged files (`Cargo.toml`, `contract.rs`, mission-ui's
  `markdown-it` 15.0.2→15.0.3 pin), which main has already reviewed. Phase 5's commits touch no Rust host or Lit
  code. No findings.

## Earlier findings

- **OP-01 (round 4, blocking): resolved.** The red commit `521664e` is recorded as `fix-4` in `red-commits`, and
  tdd-check confirms exit 1. The fix is `dc8dd8d`. On HEAD, `test:scripts` passes, including both new tests. The
  rule now accepts `test:scripts` or `test:story-flow`, a file in neither list still fails, and the exactly-one rule
  is unchanged. Details are in "Contract fidelity" above.
