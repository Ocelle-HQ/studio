---
phase: 4
round: 1
reviewer: reviewer-renata
verdict: approved
base: 71e9fdb415895d2111040958e8d5c2685dde7ce2
head: 60996ea2c38ad319dc9cdf8073e6a5793378863f
tdd_check: pass
lenses: [security, contract, docs-hygiene]
---

# Phase 4 review, round 1

Change under review: `git diff 71e9fdb..60996ea`. It changes `scripts/contract/verify-remote.mjs`,
`scripts/contract/remote.mjs` (`remoteHead`), `scripts/contract/cli.test.mjs`, `README.md`, `docs/ci.md`, the
phase-4 evidence and the ticked tasks T031 to T037. HEAD 60996ea adds only the red/green evidence. Its code is the
same as bc58d83 (`story_same_code`), but because the committed `tdd-check.json` named bc58d83 and not HEAD, I re-ran
the check on HEAD (see Checks run). Lenses come from `review-plan.mjs phase 4`: security, contract and docs-hygiene.
The approved ci-perf area was dropped because no ci-perf path changed, and no stack lens applies. Architect Andy does
not apply (`architecture-check.sh required` printed `{"applicable":false}`).

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | note | contract-fidelity | contract | scripts/contract/verify-remote.mjs:77-78, scripts/contract/remote.mjs:166-171 | `remoteHead` throws when the core remote has no HEAD to report. The throw reaches the fail-closed handler, so a run that has already printed the success line exits 2 with `fail closed: the remote advertises no HEAD`, and any problems collected so far (byte or lane-weight mismatches) are never printed. I reproduced this in a disposable worktree with a stub core whose HEAD is a dangling symref (exit 2 after `lane weights compared at core <sha>`). FR-006 and contracts/pin-record.md step 4 cover only a core HEAD that *differs*, so this is not a breach. It is also not a regression: before this phase, `fetchRef('HEAD', { url: coreRepoUrl() })` failed the same way. | None required. A later phase could treat a HEAD that cannot be read as information too, or print the collected problems before exiting. |
| R1-02 | note | test-quality | contract | scripts/contract/cli.test.mjs:291-318 | No CLI test checks that verify-remote *fails* when the weights at `coreSha` differ from `PRODUCER_LANE_WEIGHTS`. Case (a) proves the weights are not read at core HEAD, but a version that skipped the core comparison entirely would still pass the phase tests. US2 scenario 1 asks only that the run passes on a match, so the tasks do not require this test. My probe (core X with mismatched weights, core HEAD with matching ones) exits 1 with the two lane-weight problems, so the behaviour is correct. | None required. Worth adding with a later contract change. |

No blocking findings.

## Contract fidelity

I checked each mechanism against research R5, contracts/pin-record.md (verify-remote order), FR-005, FR-006 and
FR-013:

- **Step 1, coreSha shape (FR-005, US2 scenario 3).** verify-remote.mjs:26-34 runs right after `readPin` and before
  `provenanceDecision`, on every provenance. It prints the exact R5 text and returns 1. A branch pin with a valid
  coreSha keeps the "not verifiable upstream" exit (0, or 1 with `--require-main`), as lines 35-39 show. I probed the
  validator boundary in a disposable worktree: a trailing newline, a leading space, a number and an array are each
  refused on main and branch pins. The tests already cover uppercase, 39, 41, 'g', empty and missing values.
- **Step 2, contract checks unchanged.** Lines 40-49 are untouched. My probe of a tag pin whose tag does not resolve,
  combined with a side-branch coreSha, exits 1 on the tag message without fetching core main and leaves no
  `contract-main-*` directory. The contract checks therefore still run before the core ancestry check.
- **Step 3, core main ancestry (FR-005, US2 scenarios 9 and 10).** Lines 50-55 call
  `ancestryOnMain(pin.coreSha, { url: coreRepoUrl(), name: 'Spec Kitty core' })` without catching it. A false result
  exits 1 with the exact message. A throw (`cannot fetch Spec Kitty core main`) reaches the handler at lines 96-100
  and exits 2. My probe of a well-formed sha unknown to core exits 1 with "not an ancestor", as the R4 contract of
  `ancestryOnMain` requires. `ancestryOnMain` removes its directory in every case (remote.mjs:147-160), and the tests
  assert this.
- **Step 4, weights read at coreSha.** Line 70 calls `fetchRef(pin.coreSha, { url: coreRepoUrl() })` in its own
  try/finally. Core HEAD is no longer read for the weights.
- **Step 5, success line.** Line 76 ends with `lane weights compared at core <coreSha>`.
- **Step 6, information line (FR-006, US2 scenario 4).** Lines 77-78 run `remoteHead` (`git ls-remote <url> HEAD`
  in the module's runner, with no temporary directory) and print the exact information line. The exit code does not
  change. The failure path of `remoteHead` is note R1-01.
- **Docs (FR-013 part).** README.md:660-662 and docs/ci.md:482-487 match the implementation: weights read at coreSha
  and not at core HEAD, coreSha refused on every provenance, ancestry checked for main and tag pins only, exit 1 and
  exit 2 kept apart, core HEAD printed as information. No other prose still claims that verify-remote reads core HEAD.
  README.md:599 is about `contract:update`, which still records core HEAD by default.

**Security lens.** The change adds no new network target. Core remains `coreRepoUrl()`, which keeps its override
notice. A failed core-main fetch exits 2 and is never reported as "not an ancestor". The `cannot fetch` message holds
no URL, path or git output, since the cause is kept separately. Every test child runs with
`GIT_ALLOW_PROTOCOL=file`, a private TMPDIR and a stub or non-existent core, so no test reaches the network.

**Docs-hygiene lens.** The changed prose and the evidence file hold no private references, sandbox paths or personal
data. The committed logs are redacted (`<tmp>`, `<repo>`), and a grep of the phase-4 evidence for home or temp paths
finds nothing.

**Constitution.** VII (public-repository hygiene): met, as above. VIII (test-first): the red commit 68362fa holds
tests only, and the final tests fail on base. IX: this independent review. X: all five phase commits are signed off
and follow the conventional-commit format. Principles I to VI do not apply to this tooling-only change.

**Tasks.** T031 to T037 are ticked and their work is present: base.sha, the red commit and red-commits, `remoteHead`,
verify-remote steps 1 to 6, both docs, and evidence.md with the checks, the offline unreachable-core run, the real
networked run and the hygiene result. Nothing outside the phase's Touches list changed, apart from the phase's own
evidence and tasks.md.

## Test quality

- Six new tests in cli.test.mjs:219-386 cover cases (a) to (d) of T032. Together they cover US2 scenarios 1, 3, 4, 9
  and 10 for main and tag pins, and branch pins where the scenario names them.
- `git diff 68362fa..HEAD -- scripts/contract/cli.test.mjs` is empty, so no test was changed after the red commit.
- The red log (red-phase.log, cli.test.mjs at lines 922-1120) shows 6 failures, all assertion failures from missing
  behaviour:
  - (a): exit 1 with weights read at core HEAD, and a success line without `at core`.
  - (b) and (c): exit 0 because the coreSha and ancestry checks did not exist.
  - (d): exit 2 with the old raw git error text instead of `cannot fetch Spec Kitty core main`.
- No test fails because of a load or setup error. 15 of 15 files ran.
- Every assertion checks the spawned CLI's exit code and exact output lines. None is conditional or assertion-free,
  none is skipped or marked `only`, and no assertion targets a mock. Case (d) checks both an unreachable core and a
  core without `main`, and asserts that no `contract-main-*` entries are left in the private TMPDIR.
- There is no scaffold commit.
- The gap of a weights-mismatch-at-coreSha test is note R1-02.

## Checks run

| Command | Candidate SHA | Result |
|---------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 4` (re-run because the committed `tdd-check.json` named bc58d83, not HEAD) | 60996ea2c38ad319dc9cdf8073e6a5793378863f | pass: red commit 68362fa exit 1, final tests on base exit 1 (counted), HEAD exit 0, no problems |
| `pnpm contract:check` | 60996ea2c38ad319dc9cdf8073e6a5793378863f | exit 0, `contract gate: ok (204 vendored files, ...)` |
| `pnpm test:contract` (`node --test scripts/contract/*.test.mjs`) | 60996ea2c38ad319dc9cdf8073e6a5793378863f | exit 0, 292 tests, 292 pass, 0 fail, 0 skipped |
| `npm run hygiene` (sync-check and `check-hygiene.mjs`) | 60996ea2c38ad319dc9cdf8073e6a5793378863f | exit 0, in sync, `hygiene: 0 finding(s)` |
| `npx eslint --max-warnings 0` on the three changed scripts | 60996ea2c38ad319dc9cdf8073e6a5793378863f | exit 0 |
| Reviewer boundary probes (8 throwaway tests appended to cli.test.mjs in a disposable worktree, never committed; worktree removed) | 60996ea2c38ad319dc9cdf8073e6a5793378863f | 8 of 8 behaved as described in Contract fidelity and R1-01 |
| Real networked `pnpm contract:verify-remote` | — | not run by the reviewer (network-dependent, not a gate). The implementer's run is recorded in evidence.md. |

Rust checks (`cargo fmt`, `clippy`, `test`) do not apply because no Rust changed.

## Earlier findings

None. This is the first round of phase 4.
