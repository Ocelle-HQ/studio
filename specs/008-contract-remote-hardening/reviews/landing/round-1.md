---
scope: landing
round: 1
reviewer: reviewer-renata
verdict: approved
base: fd58bb4702750180a011483a6d47224806d19d6d
head: 1f3de323c9d1ec2d4958cf7381a9c3dcf697a14d
tdd_check: pass
lenses: [security, contract, ci-perf, docs-hygiene]
---

# Landing review, round 1

Change under review: the integrated diff `origin/main...HEAD` for PR #72. `origin/main` is fd58bb4, which is also the
merge base. `git rev-list HEAD..origin/main` is empty, so the branch contains main. The branch merged main twice
(11a748c, 2a9dbff). The class is `governance-security`, with lenses security, contract, ci-perf and docs-hygiene
(`review-plan.mjs current`, `landing_review: true`). Architect Andy does not apply: `architecture-check.sh required`
prints `{"applicable":false}`. This is the single full landing round (stop rule).

The brief named head c355cb9. While this review ran, the orchestrator committed 1f3de32
(`docs(gate): fold-landing skip by the operator`). That commit adds one row to `approvals.md` and nothing else
(`git diff --stat c355cb9 1f3de32`). I re-ran every local check on 1f3de32, so the head above is the one the evidence
covers.

On `tdd_check: pass`: each phase's committed `reviews/phase-N/tdd-check.json` records `status: pass` with no
problems (phases 1 to 5, heads f5b31a8, 522bdf4, 2b1cc7d, 60996ea, 6914eb3). From 6914eb3 to HEAD nothing changed
outside `specs/` and `knowledge/` (`git diff --stat 6914eb3 HEAD -- . ':!specs' ':!knowledge'` is empty). So the
red/green records still describe the code of this candidate. I did not re-run `tdd-check.sh`: its output is phase
evidence, which is outside the landing scope.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| L1-01 | note | boundary-io | contract | scripts/contract/verify-remote.mjs:77-78 | The core-HEAD information line comes from `remoteHead` (`git ls-remote <core> HEAD`), which runs after every comparison has passed. If that call throws, the top-level handler turns the run into exit 2 (`fail closed`), although the comparison itself is done. FR-006 only says that a *differing* HEAD must not change the exit code, and core `main` was fetched moments earlier, so this is fail-closed and unlikely in practice. No test covers a failing `remoteHead`. | None required. Optionally, catch the error and print "core HEAD unavailable (information)" in a follow-up. |
| L1-02 | note | other | ci-perf | scripts/contract/*.test.mjs; gates/plants/contract/plant.json:141-172 | The contract suite now has 315 tests and took about 162 s locally on 1f3de32. The added stub-repository and spawned-CLI tests make up most of the growth. The proof leg gains two planted runs, and `gate-proof local --only contract` took about 366 s here. Both run in the contract gate and its proof leg. They are not new required checks, and nothing reaches the network. | None required. Keep an eye on the `Gate: contract` / `proof (contract)` wall time. |
| L1-03 | note | docs-hygiene | docs-hygiene | specs/008-contract-remote-hardening/reviews/phase-3/operator-accepted.md:8 | The acceptance text says "with the review of round 2 not approved", but `reviews/phase-3/round-2.md` records `verdict: approved` with no blocking finding. The commit subject (71e9fdb, "main-merge base-lane artifact") suggests the acceptance worked around a gate artifact, not a rejected round. The record is accurate about who accepted and when; only its wording is misleading. | None required for landing; review records are not edited. |
| L1-04 | note | contract-fidelity | contract | scripts/contract/common.mjs:43 | The release pattern accepts leading zeros (for example `service-v01.2.3`), which orders the same as `service-v1.2.3`. FR-009's `service-v<major>.<minor>.<patch>[-rc.<n>]` does not forbid this, and upstream does not tag that way. Every other probe case behaved as specified (see Contract fidelity). | None required. |

No blocking findings.

## Contract fidelity

- **US1 / FR-001, FR-002 (`fetchRef`, scripts/contract/remote.mjs).** Every git step after `mkdtempSync` (`init`,
  `fetch`, `rev-parse`, `show`) is inside one try block. On failure the directory is removed through the `rm` seam
  and the original error is rethrown, and a failing removal is swallowed so it cannot replace the error. The
  `contract-remote-` prefix, the returned shape and `exitCodeFor` are unchanged. The `run` seam routes the returned
  helpers' git calls too. `drift` still maps a failed fetch to exit 2 (`exitCodeFor` unchanged).
- **US2 / FR-003 to FR-006 (`coreSha`).** `buildPin` writes `coreSha` on every provenance. `update.mjs` reads the
  core handle, checks `--core-sha` against the fetched commit, asks `ancestryOnMain` on the network path only, and
  compares the lane weights through `differingLanes`. All of this happens before the first `rmSync` or `writeFileSync`
  of the vendored tree or the pin, so every refusal writes nothing. `ancestryOnMain` throws `cannot fetch <name>
  main` (no URL, path or git output) when main cannot be fetched, so an unreachable core is never reported as "not an
  ancestor". `isOnUpstreamMain` keeps its old any-failure-is-false behaviour for the contract repository.
  `parseUpdateArgs` refuses `--from-repo` without both `--core-*` options, and `--core-from-repo` without
  `--from-repo`. The CLI catch maps both refusals to exit 2 with `contract:update: fail closed:`.
  `readCoreFromRepo` reads objects only (`cat-file`) and its messages hold no path.
  `verify-remote.mjs` checks `coreSha` before `provenanceDecision`, which covers the branch pin's early exit
  (scenario 3). It checks core ancestry after the contract checks: exit 1 off main, exit 2 through the handler when
  core main cannot be fetched. It fetches lane weights at `pin.coreSha` instead of `HEAD`, and prints a differing core
  HEAD as information (see L1-01).
- **US3 / FR-007, FR-008 (exit 5).** `newerStableReleases` returns every stable tag above an rc pin, newest first,
  whether or not it is the newest tag. `drift` gives 5 only when `kind === 'in-sync'` and a stable release exists, so
  exits 1 and 4 take precedence. `brief` keeps the stable line on exits 2 and 3 after the tag list. Main and branch
  pins never list tags, so they never exit 5. The workflow has a `5)` arm with its own `::error` text and
  `exit "$code"`, so the job fails red. The exit table 0 to 5 matches across the `drift.mjs` header, the workflow
  header and arms, `docs/ci.md` and the README (each pinned by a `table:` test).
- **US4 / FR-009 to FR-011 (C8).** `provenanceProblems` rejects a non-release tag and a missing or malformed
  `coreSha` under `TOKENS.pinProvenance`, independent of `requireMain`. The pattern is defined once in `common.mjs`.
  `remote.mjs` re-exports `releaseOrder`, and `drift.mjs` imports from `common.mjs`. A test asserts that the import
  graph of `check.mjs` has no network module. My own probe (disposable script, not committed) gave these results:
  - accepted: `service-v0.1.0-rc.5`, `service-v1.2.3`;
  - rejected: `v1.0`, `service-v1`, `service-v1.0.0-beta`, a trailing newline, 5-digit numbers, `-rc.` with no
    number, uppercase, a leading space and a non-string tag;
  - `coreSha` rejected: uppercase, 39 and 41 characters, a trailing newline, `null`, a number and absent;
  - `newerStableReleases` ordered `service-v0.3.0` before `service-v0.1.0` above `rc.5`, ignored newer rcs and
    returned nothing for a stable pin.

  With the two new plant overlays applied by hand to a disposable worktree, `check.mjs` fails with exactly the
  expected messages.
- **Compatibility.** Only `scripts/contract/*`, the drift workflow and the plant read `PIN.json`; no Rust or frontend
  code does (`git grep -l PIN.json`). The PIN.json re-pin changes only `retrievedAt` and adds `coreSha`. The contract
  sha, the tag and the file hashes are unchanged, so the vendored contract, the generated types and the fixtures are
  unchanged (the `contract:check` stale-file checks pass).
- **Security.** The workflow keeps `contents: read`, `persist-credentials: false` and its pinned actions. No secret
  or new trigger is added. A `CONTRACT_CORE_URL` override now prints a stderr notice, as `CONTRACT_REMOTE_URL`
  already did. Tests set `GIT_ALLOW_PROTOCOL=file` and point the core URL at a non-existent path unless a stub is
  named, so no test reaches the network.
- **Docs.** The README and `docs/ci.md` describe `coreSha`, the update's comparison and refusals, the `--core-*`
  options, verify-remote's order and exit codes, and exit 5. All of it matches the code. `npm run hygiene` reports 0
  findings.

## Test quality

- New tests cover every acceptance scenario of US1 to US4 by name: the four failing git steps plus the removal
  failure (SC-001), verify-remote (a) to (d), update scenarios 2 and 5 to 8 and 11 in-process and spawned, the drift
  exit-5 matrix and its precedence over exits 1 to 4, the workflow arms and tables, and the C8 tables per provenance.
  Failures are produced through local stub repositories or injected seams, never the network.
- No test is skipped, focused or marked todo (no `.skip`, `.only`, `todo:` or `skip:` added). The removed lines of
  `update.test.mjs` are restructured: the `readTreeFromRepo` assertions are still present
  (`update.test.mjs:167-171`), and the earlier `--from-repo` cases now pass the newly required `--core-*` options.
  The old exact stable-line string in `drift.test.mjs` was replaced by the new wording, which tests assert under
  stricter conditions. The output-count assertion went from 12 to 24 because more cases were added.
- The red/green evidence of every phase is recorded as `pass` (see above). The phase reviews (phase 3 after a fix
  round) found no weakened test, and nothing has changed in the tests since.

## Checks run

| Command | Candidate SHA | Result |
|---------|---------------|--------|
| `node scripts/contract/check.mjs` (`pnpm contract:check`) | 1f3de32 (also c355cb9) | pass: `contract gate: ok (204 vendored files, ...)` |
| `node --test scripts/contract/*.test.mjs` (`pnpm test:contract`) | 1f3de32 (also c355cb9) | pass: 315 tests, 315 pass, 0 fail, 0 skipped, 0 todo |
| `npm run hygiene` | 1f3de32 (also c355cb9) | pass: sync-check in sync, `hygiene: 0 finding(s)` |
| `node scripts/gate-proof.mjs local --only contract` (throwaway worktree, offline install) | 1f3de32 | pass: `coverage ok`, `contract ok (planted exit 1, 365525 ms)` |
| `node scripts/gate-proof.mjs leg --gate contract` in a disposable worktree with a symlinked `node_modules` | c355cb9 | not run to completion: pnpm aborted its dependency check without a TTY (`ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY`), an environment fault. The `local` run above replaces it. |
| Manual plants: tag `service-v` to `v`; `coreSha` prefixed with `X`; `coreSha` removed; `check.mjs` on each (disposable worktree) | c355cb9 | each fails under `pin provenance` with the expected message |
| Boundary probe of `isReleaseTag`, `provenanceProblems`, `newerStableReleases` (disposable script) | c355cb9 (same code as 1f3de32) | as specified; see L1-04 |
| `cargo` checks, stylelint, eslint | — | not run: the diff touches no Rust, CSS or linted frontend source |
| `contract:drift`, `contract:verify-remote`, `contract:update` against the real upstream | — | not run: they need the network and are not gates; the stub-repository tests cover them |

CI on bf2e725, as reported in the brief and not re-checked by me, was green for SonarCloud and most gates, with
`Gate: contract`, `hygiene` and several proof legs still in progress. This review does not count that run. The local
checks above are the evidence.

## Earlier findings

This is the first landing round. Each phase's blocking findings were resolved in its own rounds: phase 3 round 1
R1-01 was resolved in round 2. Phase 3 also has an operator acceptance on record (L1-03).
