---
scope: landing
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 8b6969c38f9171c19f872ccd445d7f369eaa1ed6
head: d6925ee36d979fd18e0b200ca37630cf3aa0d0d8
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Landing review, round 1

Change under review: the integrated diff `origin/main...HEAD`, with `origin/main` at 8b6969c and HEAD at d6925ee.
The branch merged 8b6969c in 99d2371. Between 99d2371 and HEAD only `.specify/memory/constitution.md`, `tasks.md` and
review records changed (`git diff --name-only 99d2371 HEAD`). The class is `governance-security` and the lenses are
`security` and `docs-hygiene` (`review-plan.mjs current`). The feature is listed in `architecture_legacy`, so there is
no Architect Andy receipt to bind. This is a fresh second opinion on four things: correctness and fail-closed
behaviour, contract compatibility, the two lenses and test quality.

The substantive change has these parts:
- the router (`route-implementer.mjs`, `lib/phase-paths.mjs`, `lib/profile-section.mjs`, `routing.json`,
  `root-files.json`) and `route.sh`;
- the `rust-randy` profile and the shared-contract check (sync-check check 10);
- the stack lenses (`review-plan.mjs phase N`, `classes.json`);
- `landing-record.mjs`, the scorecard (`profile-scorecard.mjs`), and the `record-gate.sh`, `scope-check.sh`,
  `fold-history.sh` and triage `status.sh` changes;
- the flow docs and skills, and the constitution VI amendment.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| L1-01 | blocking | security | security | tooling/speckit/bin/lib/phase-paths.mjs:98; tooling/speckit/bin/review-plan.mjs:259; tooling/speckit/bin/landing-record.mjs:41; tooling/speckit/bin/sync-check.mjs:186 (and the other 13 issues listed under Checks run) | The candidate's "SonarCloud Code Analysis" quality gate failed: Security Rating B and Reliability Rating D on new code, with 17 open issues, all in files this PR adds or changes (GitHub Actions run 52164824071 on 99d2371, the last code-changing commit). Those issues are new in this PR's code, so this is a PR defect, not a red that was already on `main`. Nothing on the branch records an operator acceptance of the gate (constitution IX: quality and security standards are not relaxed without explicit operator approval). On the merits: the three S2871 issues (`.sort()` without a comparator) are not functional bugs, because the arrays hold strings and the default code-unit order is the same order `byCodeUnit`/`byText` give elsewhere. But they alone produce the Reliability D. The S8786 issue at sync-check.mjs:186 is a real super-linear regex (see L1-03). | Either clear the gate (pass an explicit comparator at the three S2871 sites, fix the sync-check.mjs:186 regex, and settle the S8786/S4036 issues by code change or a recorded Sonar review), or record the operator's written acceptance of the failed gate and its scope on the PR. Then show a CI run of the final candidate with the gate's state. |
| L1-02 | blocking | contract-fidelity | security | tooling/speckit/extensions/story/scripts/route.sh:15-16, 20-24 | `route.sh` decides whether to commit by checking whether `route.json` exists in the working tree (`[[ -e "$record" ]]`), not by checking whether HEAD holds it. If the commit fails after the router has written the record (a refusing pre-commit hook, a signing failure), the record is left staged. A re-run then treats it as existing, commits nothing, prints the routing line and exits 0. Reproduced in a disposable fixture repository: first run with a refusing pre-commit hook gave exit 1 with `route.json` staged; second run without the hook gave exit 0 with `A specs/001-x/reviews/phase-1/route.json` still uncommitted and HEAD unchanged. This breaks FR-027 and contracts/route-cli.md ("commits ... alone ... before the phase is implemented"): the workflow's `route` step and `/ocelle-run` go on to `implement` with no committed routing record. A plain `git commit` by the implementer would then sweep the staged anchor into its red commit. scope-check would catch that afterwards, but the router step itself reported success. The existing test covers only an already committed record (tooling/speckit/test/route-implementer.test.mjs:490). | Commit when the record is not in HEAD (for example `git cat-file -e HEAD:<record>`), and leave out only a record that HEAD already holds byte for byte. Otherwise refuse. Add a red test for the "written but not committed" re-run. |
| L1-03 | note | security | security | tooling/speckit/bin/sync-check.mjs:186 | The heading regex `/^(#{1,6})(?:[ \t]+(.*?))?[ \t]*$/` backtracks super-linearly on a heading line with a long run of blanks followed by a character that `.` does not match (for example `\r`). Measured: `'#' + ' '.repeat(5000) + '\rX'` took 17,968 ms, and the 20,000-character case did not finish within the 120 s limit. sync-check runs in the hygiene gate on `.claude/agents/<implementer>.md`, so a committed agent file can stall the gate until the job times out. That fails closed (no green result), so it is not a merge bypass. The other S8786 sites I measured (phase-paths.mjs:19, profile-section.mjs:11, profile-scorecard.mjs:92, route-implementer.mjs:128) ran in under 10 ms on 5,000 characters. | Use a linear form, for example match `^(#{1,6})(?:[ \t]+(.*))?$` and trim the captured text, or strip trailing blanks before matching. This also clears that Sonar issue (L1-01). |
| L1-04 | note | security | security | tooling/speckit/bin/landing-record.mjs:34,37; tooling/speckit/bin/profile-scorecard.mjs:197,201,215,511,583; tooling/speckit/bin/lib/phase-paths.mjs:110 | These are the S4036 issues: `git` and `gh` are run by name from `PATH`. The router deliberately resolves `git` from fixed locations (phase 2, R1-02), but `landing-record.mjs` and the scorecard do not. The scorecard's refresh test depends on a `gh` stub on `PATH` (contracts/scorecard-cli.md), and no requirement asks for fixed locations, so this is an inconsistency, not a bypass. These scripts run only in the orchestrator's own environment. | Optional: document the narrower guarantee in their headers, or mark the Sonar hotspots reviewed with that reason (part of settling L1-01). |
| L1-05 | note | contract-fidelity | security | tooling/speckit/bin/lib/phase-paths.mjs:80-84, 127-133 | Two phase-path cases route a pure-stack phase to `mixed` (that is, to `implementer-ivan`). (a) A directory written without a trailing slash, for example `apps/dashboard/server`, does not match `apps/dashboard/server/**`. My probe of a phase naming that directory plus `crates/a/src/lib.rs` gave `mixed`. (b) A backticked prose token with a slash counts as a path: phase 7's committed `route.json` holds `origin/main`, `<feature-dir>/phase-<N>` and `reviews/landing.json`. Both follow FR-003 and research R2 as written, and both fail safe to the default profile, so I am not blocking on them. | Follow-up issue: decide whether a bare directory equal to a pattern's prefix should match, and whether backticked tokens should need an existing top-level directory. |

## Contract fidelity

- **Router (contracts/route-cli.md, routing-config.md).** I read `route()` end to end and probed it on throwaway fixture
  repositories:
  - `stack:rust-randy` for `Cargo.lock`, for `rust-toolchain.toml` given after "in" outside backticks, for
    `crates/**/*.rs` and for `[X]` task lines;
  - `unmatched` for a phase with only `specs/` paths;
  - `mixed` for a crates path plus a nested `apps/foo/Cargo.toml`;
  - refusal for `./crates/a/x.rs` (not normalised) and `crates/a/..` (a `..` segment), each naming the token;
  - refusal for a phase path that two specialists both match, with no refusal when the phase does not touch the
    overlap (FR-006 is per phase);
  - refusal for a `__proto__` top-level key in `routing.json` (unknown key).

  The record is confined to the feature directory through `realpath` and written with `wx`. An existing record that
  names another profile is refused in both modes. Exit codes 0/1/2 match the contract. L1-02 is the one gap I found,
  and it is in `route.sh`, not in the router.
- **Landing record (contracts/landing-record.md).** In a disposable worktree at d6925ee (since removed),
  `landing-record.mjs write specs/001-stack-specialist-implementers --pr 96` gave exit 0. It produced buckets for
  phases 1-9 and a landing bucket holding only d6925ee, which is the commit after `start.sha` a799dc8. The merge
  99d2371 is in no bucket. `squash` checks a single parent, ancestry to the fetched `origin/main` and the merge-tree
  tree equality, and refuses to overwrite a different `squash` or `head`, all as the contract says.
  `followed_up` parsing agrees with triage `status.sh`, and a test pins that.
- **Scorecard (contracts/scorecard-cli.md).** `refresh` is the only network mode. It calls `gh api --method GET` with
  the slug from `classes.json` and no field flags, and checks every SHA against `^[0-9a-f]{40}$`. measure, generate
  and check read only HEAD's content and history. `guard-rails.test.mjs` scans review-plan, the router, sync-check,
  record-gate, scope-check, guard-commit, check-hygiene, every extension script (canonical and installed), the CI
  workflows and the `package.json` scripts they run. None of them imports or reads the scorecard or the snapshot
  (FR-024).
- **Existing callers.**
  - `review-plan.mjs current/lenses/areas` keep their output shape. The missing-area message changes only for any-of
    groups.
  - `suggestAreas` now uses the shared matcher with `!` exclusions, so `frontend` is no longer suggested for
    `packages/mission-ui/**` and `packages/mission-shell/**` (FR-012, intended).
  - Triage `status.sh` adds a `followed_up` key, an additive JSON change.
  - `record-gate.sh` keeps its old argument form. `--approvals` is validated against
    `docs/governance/<name>-approvals.md`.
  - `scope-check.sh` adds the `squash` and `scorecard` roles and denies `route.json` and `landing.json` to the
    implement role.
  - `fold-history.sh` keeps and remaps `start.sha`, and its final-tree check allows that file.
  - The `studio-story` workflow (1.1.0) adds the `route` step and passes `profile=` to `implement` and `fix`.
- **Constitution (FR-031).** Only principle VI gains the screen-by-screen permission. The Version line changes
  1.0.0 to 1.1.0 and Last Amended changes to 2026-12-27. Nothing else changes.

## Test quality

- I scanned every added test file for `skip`/`only`/`todo`, swallowed errors and conditional assertions. The one
  conditional is in `landing-record.test.mjs:198`. It follows an unconditional assertion that producer and consumer
  agree, so it can still fail. The plants (drifted profile fixture, guard-rails plants, symlinked record) assert
  refusals by their messages.
- Gap: no test covers a `route.sh` re-run after a record was written but not committed (L1-02).
- `tdd_check: fail` describes the recorded evidence. The committed `tdd-check.json` of phases 1, 2, 3, 4, 5, 7 and 8
  records `status: fail` ("tests fail at HEAD"). Phases 6 and 9 record `exempt`, with the latest rounds approved. In
  the phase 8 `check-head.log`, the failing test is the hygiene suite's "exact-pin rule only when a root Cargo.toml
  exists", which needs `yaml`, missing from the red/green worktree (#63). The operator accepted this gap in writing:
  the `approvals.md` rows `tdd-gap-phase-1 accept` and `tdd-gap-phases-2-8 accept`, and each of those phases'
  `operator-accepted.md`, whose latest rounds are `changes_requested`. In the installed checkout all 901
  `test:scripts` tests pass at d6925ee (Checks run). I did not re-run `tdd-check.sh` for any phase.

## Lenses

- **security.** I found no secrets or tokens in the diff. No CI workflow or permission changed. The only file under
  `.github/` is untouched, and `package.json` changes only the `test:scripts` list.
  - What may merge changes through `scope-check.sh` (new roles, new anchors), `record-gate.sh --approvals` and the
    router, which is now the only place an implementer is picked. I checked each of these above. The router refuses
    every non-implementer, so `reviewer-renata` cannot be routed. `verdict.test.mjs` pins the rejection of a review
    whose `reviewer` is an implementer (FR-014).
  - Findings: L1-01 (failed Sonar gate), L1-02 (route.sh reports success with no committed record), L1-03 and L1-04.
- **docs-hygiene.**
  - `npm run hygiene` reports 0 findings at d6925ee.
  - The added prose has no home, user or temporary paths and no email addresses. Issue references (#52, #63, #6,
    #9 to #14, #47) are this repository's current tracker.
  - The operator id appears only in operator records, which is by design.
  - `approvals.md` notes name the relaying orchestrator session, the same identifier the flow's commit trailers
    carry.
  - The "Implementer routing" and "Landing record and scorecard" sections of `docs/development-workflow.md` match the
    code as I read it.

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `node tooling/speckit/bin/sync-check.mjs` | d6925ee | exit 0, in sync |
| `npm run hygiene` | d6925ee | exit 0, 0 findings |
| `node --test tooling/speckit/test/*.test.mjs` | d6925ee | exit 0, 380 pass, 0 fail, 0 skipped |
| `npm run test:scripts` | d6925ee | exit 0, 901 pass, 0 fail, 0 skipped |
| `node tooling/speckit/bin/review-plan.mjs current` | d6925ee | ok, class governance-security, lenses security and docs-hygiene, `landing_review: true` |
| `landing-record.mjs write ... --pr 96` (disposable worktree, discarded) | d6925ee | exit 0 |
| Router, route.sh and regex probes (throwaway fixtures, not committed) | d6925ee code | see L1-02, L1-03, L1-05 and Contract fidelity |
| CI gate jobs, run 52164824071 (reported by the orchestrator) | 99d2371 | all 24 gate jobs succeeded; "SonarCloud" check succeeded |
| "SonarCloud Code Analysis" quality gate, same run (reported) | 99d2371 | **failed**: Security B, Reliability D on new code. Issues: phase-paths.mjs 98 S2871, 19 S8786, 110 S4036; route-implementer.mjs 115 S7727, 128 S8786; profile-section.mjs 11 S8786; sync-check.mjs 186 S8786; review-plan.mjs 259 S2871; landing-record.mjs 41 S2871, 34 and 37 S4036; profile-scorecard.mjs 92 S8786, 197/201/215/511/583 S4036 |
| `tdd-check.sh N` | - | not run; the committed records are summarised under Test quality |
| Rust, frontend gates | - | not run locally: the diff touches no Rust or frontend source, and CI ran them on 99d2371 |
| `verdict.sh` | - | not applicable: it judges phase reviews only, and this is a landing round |

I did not check the required-check status of the SonarCloud gate on `main`. L1-01 rests on the red result reported for
the candidate.

## Earlier findings

None: this is the first landing round.
