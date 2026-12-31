---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 8c02a1ca3d601c54efc22de62617345ed5899fb2
head: 48188e66ffc6111609f8102936ff78bc1893f400
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene]
---

# Phase 1 review, round 1

Candidate code: `b445fff99d1114d3bf08745980d1b5e65901be7a`. HEAD `48188e6` adds only the red/green check outputs under
`reviews/phase-1/` (`git diff --stat b445fff..48188e6` lists only `tdd-check.json` and the four `check-*.log`), so it is
the same code, and `tdd-check.json` (head `b445fff`) is current for it. I did not rerun `tdd-check.sh`.

Summary: the phase's implementation is sound under all three lenses. Every blocking row below comes from a check
that fails or could not run, not from a defect in this phase's code: two problems reported by the automatic TDD
check, one pre-existing dependency (triage 011) and one check I could not run here. Each needs either an outside
change or the operator's written acceptance. None needs a change to the code under review.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | reviews/phase-1/tdd-check.json; .specify/extensions/story/scripts/tdd-check.sh:91-93 | TDD-check problem "final tests on base: unusable red evidence (exit 2, expected assertion exit 1)". At base, five final test files fail to import the new modules (`check-final-tests-on-base.log`:1197-1369, "unusable (syntax or module error)" for exceptions, patched, plant-entry, semver and workspace tests). This is inherent to a phase that creates new modules. The scaffold lane, which is the real evidence, is good: against scaffold `2bdb3db` (signatures that throw "not implemented", no test file) every final test file fails by assertion, exit 1 (`check-final-tests-on-scaffold.log`: 34/15/9/14/18 failures in exceptions/patched/plant-entry/semver/workspace, 8 in locked-fetch; the failures are "<fn> not implemented" or a missing fixture or plant). `tdd-check.sh` checks base unconditionally and does not take a scaffold into account. | No change to this phase's code. Either the operator accepts this gap in writing (base exit 2 together with scaffold-lane exit 1), or `tdd-check.sh` is changed in a separate lane to accept that combination. Then rerun the check. |
| R1-02 | blocking | reviews/phase-1/tdd-check.json; check-head.log:453, 849, 2181-2204 | TDD-check problem "tests fail at HEAD (exit 1)". Three failures, none in files this phase changed: (a) `scripts/hygiene/cargo-pins.test.mjs:104` and (b) `scripts/hygiene/rust-toolchain.test.mjs:54` get no findings from `check-hygiene.mjs`, because the clean worktree has no `yaml` installed. They fail the same way at base (`check-final-tests-on-base.log`:616, 1012) and pass here with the workspace install (`pnpm test:scripts` 396/396). (c) Rust `supervisor::tests::a_child_that_has_exited_beats_a_ready_future` (`crates/kitty-core/src/supervisor/mod.rs:705`, "the ready future beat the exit") fails under full-suite load. It passed 5/5 when run alone here, failed in my full `cargo test` here, also failed in the base lane, and passed in the red and scaffold lanes. No Rust file changed since base. A side effect of the missing install: in every lane the runner SKIPPED 19 of 46 files, including this phase's own `scripts/hygiene/security-age-exception.test.mjs` and the `hygiene.test.mjs` additions. I proved those red and green myself (see Test quality). | No change to this phase's code. Either the TDD runner gets `yaml` in its clean worktree and the supervisor flake is fixed (separate lanes), or the operator accepts these pre-existing failures in writing. Then rerun the check. |
| R1-03 | blocking | specs/003-security-age-exceptions/tasks.md:70 (T019); approvals.md:7-9; reviews/spec/check-1-fixes.md:3; triage/003-security-age-exceptions.md:13 | T019 is not ticked, and `pnpm hygiene` exits 1 at the candidate on exactly 5 `private-repo-ref` findings (the recorded operator id in flow records). The new rule reports nothing on the clean tree. plan.md:68 (Constitution Check VII) documents this as blocked on triage 011, which is on neither this branch nor `main`. A phase with an open task and a failing hygiene gate cannot be approved. | Land triage 011 on `main`, merge `main` into this branch, rerun `pnpm hygiene` and the T019 checks, then tick T019. Nothing to change in this phase's files. |
| R1-04 | blocking | gates/plants/hygiene/plant.json:242-268; T019 | Not run: the hygiene proof leg (`node scripts/gate-proof.mjs leg --gate hygiene`). In a disposable worktree its clean run stops at pnpm's deps-status check (`ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY`) before any gate output, and on this branch the clean run would fail on R1-03 anyway. Substitute evidence, which is not a pass: I applied both new plants by hand in a disposable worktree and ran `node scripts/check-hygiene.mjs`. The age-override edit printed `[security-age-exception] package.json: age override: ... (scripts.storybook)`. The generator with `--advisory GHSA-bad` printed `[security-age-exception] .github/security-age-exceptions.json: npm:semver@7.8.5: advisory: "GHSA-bad" is not a ...`. Both contain their literal `expectFailPattern`. | Run the hygiene proof leg in CI or in an environment with a full install once R1-03 is resolved, and record the run. |
| R1-05 | note | scripts/supply-chain/exceptions.mjs:405 | `e.ecosystem in OSV_ECOSYSTEM` follows the prototype chain, so `"constructor"`, `"toString"` and `"__proto__"` pass the shape check. Such an entry is reported as `not affected` and `unused entry` instead of `malformed` (data-model `Entry.ecosystem`). It is never granted: probed, `valid` stays empty and the locked fetch only uses `ecosystem === 'npm'`. | Optional: use `Object.hasOwn(OSV_ECOSYSTEM, e.ecosystem)` and add a test case. |
| R1-06 | note | reviews/phase-1/red-commits | The phase has two red commits: `f99ae16` (T001-T006) and `8b5c2fc` (T007 and the plant wiring after Q8). `red.sh` keeps one `phase` line, so `b445fff` replaced `f99ae16` with `8b5c2fc`, and the automatic check verifies only the second. I checked the first myself: at `f99ae16` the T006 tests fail by assertion (4 of 87 in `security-age-exception.test.mjs` and `hygiene.test.mjs`, "evaluated to a falsy value" on missing rule output). The T001-T005 tests are shown red by the scaffold lane (R1-01). | None for this phase. Worth knowing for the tooling: a second `phase` red commit hides the first from `tdd-check.sh`. |
| R1-07 | note | scripts/hygiene/hygiene.test.mjs:774-791; gates/plants/hygiene/plant.json | Files under `test_pathspec` were changed in green commits. `a8235cb` extended the plant-list pin with the age-override plant (`plants[18]`) together with the plant itself, and `plant.json` (in `gates/plants/**`) changed in `a8235cb` and `b445fff`. Additions only: nothing was removed or loosened (`git diff f99ae16..HEAD` on test files is +166/-1, and the -1 is an import line). The `plants[18]` pin was never red on its own. | None required. |
| R1-08 | note | specs/003-security-age-exceptions/tasks.md:66 (T018); package.json:35 | T018 says `test:scripts` "already runs `scripts/supply-chain`, so it needs no change". In fact this phase added it (`a8235cb`). The end state is correct; the wording is misleading for anyone reading the diff. | Optional wording fix in Phase 2's docs pass. |
| R1-09 | note | .github/scripts/locked-fetch.mjs:163-181 | As R-07 decides, the locked fetch trusts the entry's self-declared `published` and `evidence` offline. It does not compare `published` with the packument time it already holds (the "expired entry" test relies on the two differing). An entry with a false `published` is caught only by the phase 2 online gate, so the security of US1 depends on Phase 2 landing before any real entry is merged. | None for Phase 1. In Phase 2, make sure the online check refuses a `published` that differs from the registry's. |

## Contract fidelity

- **Library split and built-ins only (contracts/cli.md § Library, T009-T012).** `scripts/supply-chain/exceptions.mjs`
  and `workspace.mjs` import nothing but each other. `yaml` is parsed only in `scripts/check-hygiene.mjs` and passed
  in (`securityAgeExceptionFindings`).
- **validateEntries (data-model § Defects marked V).** Every V code is implemented: `malformed`, `advisory`,
  `version`, `duplicate` (both copies refused), `not affected`, `advisory mismatch`, `withdrawn`, `unsupported range`,
  `not a fix`, `fixes mismatch`, `expiry` (exactly published + 14 x 24 h), `added date` (R-11 bounds, including the
  parent), `expired` (now >= effective expiry, R-14), `no parent`, `not in closure` (npm snapshots and Cargo.lock),
  and `unused entry`. A file-level defect returns an empty `valid`. A linked entry is granted only with a granted
  parent (lines 580-586). I checked the boundary in a disposable script with valid and invalid cases of my own,
  including junk entries, a non-semver `fixes`, events of the wrong type, an empty `ranges`, pre-release fixes, build
  metadata, a future `published`, an offset time zone and the exact expiry instant. No input threw, and every
  defective entry was refused. The one inaccuracy is R1-05, which still fails closed.
- **Locked fetch (R-07, T015).** It reads `<--root>/.github/security-age-exceptions.json` and grants the exact
  `name@version` of valid npm entries only. The integrity check still comes first and the tarball-host check still
  runs, and exit codes are unchanged. A bad file or entry never refuses an old-enough version (tested). A refusal
  names the entry's problem, and the success line names the exceptions used. The header comment is updated.
- **Hygiene rule (T014, contracts/cli.md § check-hygiene).** The order is as written: `validateEntries` with the
  clock read once, then the workspace agreement on parsed YAML, then age overrides in workflows, actions,
  `package.json` scripts and `.npmrc` (R-13). Comment stripping errs toward reporting, never toward hiding.
- **Plant generator (T016, Q8).** It lives at `scripts/supply-chain/plant-entry.mjs` with its evidence under
  `scripts/supply-chain/fixtures/`, and nothing was added under `gates/plants/supply-chain/`, as the operator's Q8
  decision requires. Run-time timestamps (published = clock - 1 day) keep the entry valid at any run date. Tests
  cover the real date, 15 days ahead and 400 days ahead.
- **Plants (T017).** Two entries with literal `expectFailPattern` substrings, both shown to match (R1-04).
- **Tasks.** T001-T018 are ticked and their work is present. T019 is open (R1-03). Nothing outside Phase 1 changed
  except the Q8 docs commit `91a6b68` (plan, research, quickstart and tasks), which the operator decided.

Lenses:
- **security:** the module fails closed throughout, matches exact versions only, and never lets a bad entry widen
  what is accepted. Age overrides are scanned. Notes R1-05 and R1-09.
- **ci-perf:** the new test files take about 1.7 s wall (`scripts/supply-chain` plus
  `security-age-exception.test.mjs`), plus about 1.1 s summed for the seven new locked-fetch tests, against R-10's
  3 s ceiling. That is within budget with a thin margin. The tests open no socket (the fetch stub is preloaded) and
  never wait in real time. The rule adds one JSON parse and lockfile reads to `pnpm hygiene`.
- **docs-hygiene:** the new files contain no absolute paths, user names or private references (the hygiene run shows
  no finding in them). Plan, research and quickstart are consistent with Q8. Note R1-08.

## Test quality

- I read every added or changed test file: `semver`, `patched`, `exceptions`, `workspace` and `plant-entry` tests
  under `scripts/supply-chain/`, `scripts/gate-proof/locked-fetch.test.mjs`,
  `scripts/hygiene/security-age-exception.test.mjs` and the pin additions in `scripts/hygiene/hygiene.test.mjs`.
  None uses skip, only or todo, none has an assertion-free test or swallowed errors, and none asserts on mocks. The
  two `if`s (security-age-exception.test.mjs:60, locked-fetch.test.mjs:263) are fixture setup, not conditional
  assertions. The locked-fetch tests run the real script against a fixture registry.
- Red for the right reason: on the scaffold, every library test fails with "<fn> not implemented" (R1-01). At
  `8b5c2fc`, plant-entry fails 10/10 on the missing generator, fixture or plant (`check-red-phase.log`:1333-1596). At
  `f99ae16` and `8b5c2fc`, I ran the yaml-dependent wiring tests myself, which the runner had skipped: 4 and 2 failures
  respectively, all assertions on missing behaviour (R1-06).
- No weakening after a red commit (R1-07).
- Acceptance coverage: US1 scenarios 1-3 and 5 (the locked fetch and the hygiene pass with a valid entry). US1
  scenario 4 for the parts in this phase (the empty file passes; online parts are Phase 2). US2 scenarios 1-10, 14
  and 15 each have a test, and error paths (missing file, bad file, usage errors) are covered.

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `node --test scripts/supply-chain scripts/gate-proof/locked-fetch.test.mjs scripts/hygiene` (phase independent test) | 48188e6 (code = b445fff) | pass, 259/259, about 5 s |
| `pnpm test:scripts` | 48188e6 | pass, 396/396 |
| `pnpm test:terminology` | 48188e6 | pass, 13/13 |
| `pnpm hygiene` | 48188e6 | **fail**, exit 1: 5 known `private-repo-ref` findings (R1-03); no `security-age-exception` finding |
| `npx eslint --max-warnings 0` on the changed scripts and tests | 48188e6 | pass |
| `cargo test` (workspace; no Rust changed) | 48188e6 | **fail**, exit 101: only the supervisor flake (R1-02c); 5/5 pass when run alone |
| Hygiene plants applied by hand plus `node scripts/check-hygiene.mjs` | 48188e6 | both literal patterns printed (substitute evidence, R1-04) |
| `node scripts/gate-proof.mjs leg --gate hygiene` | 48188e6 | **not run**: pnpm deps-status abort in a disposable worktree (R1-04) |
| `validateEntries` boundary probe (my own cases, disposable, not committed) | 48188e6 | no throw; all defective entries refused; R1-05 |
| Red proof of the yaml-dependent tests at `f99ae16` and `8b5c2fc` | f99ae16, 8b5c2fc | red by assertion (R1-06) |
| `tdd-check.sh` (automatic, before this review) | b445fff | **fail**: R1-01, R1-02 |

## Earlier findings

None: this is round 1.
