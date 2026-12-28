---
scope: landing
round: 2
reviewer: reviewer-renata
verdict: approved
base: 0052619c022a9f68ac15d561302934e4fb67cd9e
head: 40a1a41a10bb59437d1b7ff3f3a0eef6c69ccd80
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Landing review, round 2

Change under review: the integrated diff `origin/main...HEAD`, with `origin/main` at 0052619 and HEAD at 40a1a41.
The branch merged `origin/main` in b73181f, and 0052619 is an ancestor of HEAD (`git merge-base --is-ancestor`). The
class is `governance-security` and the lenses are `security` and `docs-hygiene` (`review-plan.mjs current`, which also
reports `landing_review: true`).

Stop rule: `bounds.json` sets `landing_rounds: 1`. This round only checks whether round 1's two blocking findings, L1-01
and L1-02, are resolved. Any new finding becomes a follow-up issue unless it breaks a requirement and I can reproduce
it. Round 1's notes (L1-03, L1-04, L1-05) went to follow-ups #138 and #148 or were folded into fixes, so I do not
re-judge them here. L1-03 is the exception: its regex fix is part of what L1-01 asked for, so I checked it under L1-01.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| L2-01 | resolved | security | security | L1-01; tooling/speckit/bin/sync-check.mjs:186-187; GitHub check runs on 40a1a41 | **L1-01 resolved.** The "SonarCloud Code Analysis" quality gate passes on the final candidate 40a1a41: "Quality Gate passed", 0 new issues, 0 accepted issues, 0 security hotspots. The "SonarCloud" code-scanning check also passes ("No new alerts in code changed by this pull request"). CI run 52197821828 on 40a1a41 finished `success`, and all 26 check runs completed `success` (Checks run). The gate also passed on 563891c, f7cb0eb and a5f03d7. f7cb0eb is the last commit that changed code: `git diff --name-only f7cb0eb HEAD` lists only files under `reviews/phase-1/` and `reviews/phase-5/`. The issues were cleared by code changes, not by an acceptance: d2b3f87 added explicit sorts, fixed-location `git`/`gh` and linear regexes, 9a7c107 and 054d542 fixed the remaining `git` call sites, and 6b0db4f made the router and profile-section regexes linear. The sync-check heading regex is now a linear form. On `'#' + ' '.repeat(n) + '\rX'` it took 1 ms for n=5,000 and 0 ms for n=20,000 and n=100,000. Round 1 measured 17,968 ms at n=5,000 and no finish within 120 s at n=20,000. | None. |
| L2-02 | resolved | contract-fidelity | security | L1-02; .specify/extensions/story/scripts/route.sh:15-25 (identical to tooling/speckit/extensions/story/scripts/route.sh); tooling/speckit/test/route-implementer.test.mjs ("phase 2 round 4 OP-01") | **L1-02 resolved.** `route.sh` now decides from HEAD, not from the working tree. `in_head()` runs `git cat-file -e HEAD:<record>`. When HEAD lacks the record, the script stages it and commits it alone with a pathspec (`git commit -q -s ... -- "$record"`), so anything else that is staged stays out of the commit. It then re-checks `in_head` and exits 1 if the record is still missing. The routing line is printed only after HEAD holds the record. contracts/route-cli.md § `route.sh` states the same HEAD rule. Red-then-green evidence: the OP-01 test, which re-runs after a commit refused by a pre-commit hook, **fails** at the red commit 449b32d ("the re-run commits the record HEAD lacks"; I ran it in a disposable worktree, since removed). It **passes** at HEAD together with the other four `route.sh` tests. Phase 2's committed `tdd-check.json` records 449b32d as red `fix-4` with exit 1. | None. |
| L2-03 | note | contract-fidelity | security | .specify/extensions/story/scripts/route.sh:21-25 | Found by reading, not reproduced. When HEAD already holds `route.json` but the working-tree copy differs from it and still names the same profile, `route.sh` commits nothing and exits 0. Round 1 suggested refusing unless HEAD holds the record "byte for byte". The router's check of an existing record (it must name the chosen implementer) still applies, so HEAD holds a record pinning the same profile. FR-027 is therefore met, and nothing here breaks a requirement. | Follow-up issue (optional): make `route.sh` refuse when the working-tree record differs from `HEAD:<record>`, with a test. |

## Contract fidelity

- **route.sh (contracts/route-cli.md, FR-027).** Covered in L2-02. The installed and canonical copies are identical
  (`diff`), and `sync-check` reports them in sync.
- **Code changed since round 1's candidate.** The code changes in d6925ee..HEAD are the round-1 fixes:
  - explicit comparators;
  - fixed-location `git`/`gh`, or `NOSONAR S4036` where `git` already comes from a fixed location;
  - linear regexes;
  - `route.sh`;
  - eslint `no-useless-assignment` clean-ups (`let x = null` changed to `let x`) in `architecture-evidence.mjs`,
    `review-plan.mjs` and `route-implementer.mjs`.

  Each of these clean-ups sits before a `try` that assigns the variable, and its `catch` either sets it to `null` or returns, so behaviour
  does not change. Beyond these, the main merge b73181f brought in only main's own changes. I did not re-review the
  router, landing record or scorecard contracts, because the stop rule limits this round.

## Test quality

- The new `route.sh` test is red at 449b32d and green at HEAD (L2-02). It asserts on HEAD's content, not on the working
  tree.
- `tdd_check: fail` describes the recorded evidence, as in round 1. The committed `tdd-check.json` of phases 1, 2, 3, 4,
  5, 7 and 8 records `status: fail`. Phase 2, for example, records "final tests on base: unusable red evidence (exit 2)"
  and "tests fail at HEAD (exit 1)", the red/green worktree gap tracked in #63. Phases 6 and 9 record `exempt`. The
  operator accepted this gap in writing, in each affected phase's `operator-accepted.md`, and this round's evidence
  includes the operator acceptances of phase 1 at round 6, phase 2 at round 6, phase 5 at round 5 and phase 8 at round
  5. In the installed checkout, all 921 `test:scripts` tests pass at 40a1a41. I did not re-run `tdd-check.sh` for any
  phase.

## Lenses

- **security.** L1-01 and L1-02 are resolved (L2-01, L2-02). Since round 1, no CI workflow or permission changed: the
  diff from d6925ee touches nothing under `.github/`. The Sonar issues were cleared by code changes, so there is no gate
  relaxation that would need operator approval under constitution IX.
- **docs-hygiene.** `npm run hygiene` reports 0 findings at 40a1a41. This record contains no home, user or temporary
  paths.

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `node tooling/speckit/bin/review-plan.mjs current` | 40a1a41 | ok, class governance-security, lenses security and docs-hygiene, `landing_review: true` |
| `node tooling/speckit/bin/sync-check.mjs` | 40a1a41 | exit 0, in sync |
| `npm run hygiene` | 40a1a41 | exit 0, 0 findings |
| `npm run test:scripts` | 40a1a41 | exit 0, 921 pass, 0 fail, 0 skipped, 0 cancelled |
| `node --test --test-name-pattern="route.sh\|OP-01" tooling/speckit/test/route-implementer.test.mjs` | 40a1a41 | 5 pass, 0 fail |
| Same OP-01 test in a disposable worktree (removed) | 449b32d (red) | 1 fail: "the re-run commits the record HEAD lacks" |
| Linear-time probe of the sync-check.mjs:187 heading regex (`node -e`, not committed) | 40a1a41 | n=5,000: 1 ms; n=20,000: 0 ms; n=100,000: 0 ms |
| `gh api repos/Ocelle-HQ/studio/commits/<sha>/check-runs` (GET), first read | 40a1a41 | 22 runs listed, no SonarCloud runs yet. `in_progress`: Gate: contract, eslint, hygiene, rust, proof (contract), proof (eslint), proof (hygiene), proof (mission-shell), proof (rust), proof (stylelint), proof (vendor). `success`: Gate: data-driven, manifest, mission-shell, no-io, stylelint, supply-chain, vendor, proof (data-driven), proof (manifest), proof (no-io), proof (supply-chain). Commit status: `pending`. |
| Same, final read after CI finished (CI run 52197821828 `completed`/`success`) | 40a1a41 | 26 runs, all `completed`/`success`: Gate: all, contract, data-driven, eslint, hygiene, manifest, mission-shell, no-io, proof, rust, stylelint, supply-chain, vendor; Gate: proof (contract, data-driven, eslint, hygiene, manifest, mission-shell, no-io, rust, stylelint, supply-chain, vendor); SonarCloud ("No new alerts in code changed by this pull request"); SonarCloud Code Analysis ("Quality Gate passed", 0 new issues, 0 accepted issues, 0 security hotspots). Nothing queued or pending. |
| Same (GET) | 563891c | SonarCloud Code Analysis "Quality Gate passed", 0 new issues. The CI workflow run 52188417302 on this SHA was `cancelled`. |
| Same (GET) | f7cb0eb (last code change) | 26 runs, all `success`, including the quality gate. CI run 52194963719 `success`. |
| Same (GET) | a5f03d7 | quality gate passed. The CI run was superseded: Gate: all `failure`, 10 jobs `cancelled`. HEAD differs from it only in two `operator-accepted.md` files. |
| `tdd-check.sh N` | - | not run; the committed records are summarised under Test quality |
| Rust, frontend gates | - | not run locally; they ran in CI on 40a1a41 and succeeded (Gate: rust, mission-shell, stylelint, eslint) |
| `verdict.sh` | - | not applicable: it judges phase reviews only, and this is a landing round |

## Earlier findings

| ID | Round 1 severity | Status | Evidence |
|----|------------------|--------|----------|
| L1-01 | blocking | resolved | L2-01 |
| L1-02 | blocking | resolved | L2-02 |
| L1-03 | note | folded (regex made linear, checked under L2-01) | sync-check.mjs:186-187 |
| L1-04 | note | followed up or folded, per the orchestrator (#138, #148); not re-judged | - |
| L1-05 | note | followed up or folded, per the orchestrator (#138, #148); not re-judged | - |
