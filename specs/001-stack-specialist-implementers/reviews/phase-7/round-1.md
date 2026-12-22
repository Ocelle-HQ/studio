---
phase: 7
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 4ee5cd979057909b6f903e0f6b74ee06bde7a121
head: 852428ca9e8d4f67b96c020536972bbb7c129113
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 7 review, round 1

Scope: `git diff 4ee5cd9..852428c`. The candidate is `852428c`. Its code is the code of `2ccf125`; `852428c` only
adds the red/green evidence. Lenses come from `node tooling/speckit/bin/review-plan.mjs phase 7` (exit 0): class
`governance-security`, areas `security` and `docs-hygiene`, `stack_lenses: []`, `dropped_areas: []`. The phase
touches no stack path, so no stack lens applies.

Most of the phase is sound: landing records, the fold remap, the `squash` and `scorecard` scope roles, the
`--approvals` option, the review table columns, the categories and the read-only `refresh`. Four findings need a
change. One test will break on the scorecard's own gate branch (R1-01). The scorecard drops two things the spec
requires it to show (R1-02, R1-03). The new triage validator accepts values the landing record then refuses (R1-04).
R1-05 is the environmental TDD gap that the operator has already accepted; the implementer has nothing to change for
it. Plan decision I1 holds: there is no `docs/governance/` directory on the branch.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | test-quality | security | tooling/speckit/test/profile-scorecard.test.mjs:423-424 | The test asserts that this repository has no `docs/governance/profile-scorecard.md` and no `remote-signals.json`. Plan decision I1 and FR-030 say both files appear on the first scorecard gate branch and reach `main` through it. On that branch, and on `main` afterwards, this `test:scripts` case fails. I checked this in a disposable worktree at `852428c`: with an uncommitted `docs/governance/profile-scorecard.md` present, the suite gives `not ok 15 ... error: 'no scorecard in this repository'` (14 pass, 1 fail). So the gated scorecard PR can never pass CI. | Assert what US7 s12 and FR-024 actually mean: the test run never creates or changes these files in this repository. Compare their existence and content before and after the fixture run. Do not assert that the files are absent. |
| R1-02 | blocking | contract-fidelity | security | tooling/speckit/bin/profile-scorecard.mjs:384 | FR-020 requires the specialist and Ivan side by side "for each aggregate", with "insufficient data" below the minimum sample (SC-005: "every comparison"). The comparison table has only 5 of the 11 aggregates in the per-profile table. It leaves out accepted without approval, reverts, follow-ups, CI reruns and flaky checks. The test pins the reduced set (profile-scorecard.test.mjs:300-318). | Compare every per-profile aggregate, each with its n and the insufficient-data rule. Extend the test to cover the added rows. |
| R1-03 | blocking | contract-fidelity | security | tooling/speckit/bin/profile-scorecard.mjs:297, :332, :356 | FR-018 and US7 s13 say a revert of a squash SHA counts once against every phase of the PR "and is shown as feature-level". `measure` sets `signals.revert_scope`, but `render` never reads it, so the scorecard drops the distinction. In the fixture, one revert of the 001-a squash appears as `2 (n=2, unknown=0)` reverts for implementer-ivan (test :294), with no sign that it is a single feature-level event. | Show feature-level reverts as such on the scorecard. For example, give a separate feature-level count or a label in the Reverts cell, or list the feature-level reverts. Add a test assertion on the rendered text. |
| R1-04 | blocking | contract-fidelity | security | tooling/speckit/extensions/triage/scripts/status.sh:24-33; tooling/speckit/bin/landing-record.mjs:89-93 | The producer's check is weaker than the consumer's rule. `status.sh` reads the value through `triage_field`, which strips surrounding quotes, and it skips an empty value. `landing-record.mjs` reads the raw frontmatter line. I probed both in a scratch repository: `followed_up: "[001-a/phase-1]"` gives `status.sh` `"ok":true` with the list, then `landing-record write` exits 1 (`is not a list`). `followed_up:` with no value gives `"ok":true`, then `write` exits 1. A triage record that passes triage then stops `/ocelle-land`. | Make both read the same syntax. Either `landing-record.mjs` parses the value as `triage_field` does (quotes stripped; an empty value means no list), or `status.sh` rejects what `write` refuses. Add the quoted and empty cases to triage-status and landing-record tests. |
| R1-05 | blocking | red-first | security | specs/001-stack-specialist-implementers/reviews/phase-7/tdd-check.json | `tdd-check.sh 7` returns `fail` (`tests fail at HEAD (exit 1)`). The only failures at HEAD are the three hygiene tests (`cargo-pins` 9, `operator-id` 6, `rust-toolchain` 5). They need `yaml`, which the check worktree lacks, and they fail at base too. Every new phase-7 test passes at HEAD. The operator accepted this gap in writing for phases 2-8 (`approvals.md`, row `tdd-gap-phases-2-8 accept`). The skill still treats a `fail` as blocking, and `verdict.sh` rejects an approval with `tdd_check: fail`. | None for the implementer. The operator decides at the escalation gate, as for phases 2-5. |
| R1-06 | note | contract-fidelity | docs-hygiene | tooling/speckit/bin/profile-scorecard.mjs:56-73, :240; docs/development-workflow.md:225-226 | The docs say `generate` and `check` "read only committed records" (FR-030). The script reads the working tree, so untracked or modified records change the output. The flow itself makes `generate` read the fresh, not-yet-committed snapshot (`/ocelle-run` "Scorecard" step 4), so strict HEAD-only reading would break it. | Optional: state the actual rule (checked-out tree; only the snapshot and the scorecard may be uncommitted), or refuse other uncommitted inputs. |
| R1-07 | note | contract-fidelity | security | tooling/speckit/bin/profile-scorecard.mjs:171 | `rounds` can be `"unknown"` for a phase with no approved round and no `operator-accepted.md`, for example a phase in progress. Data-model "Phase measurement" allows only a round number or `"accepted"`. Such phases still count in `Phases (n)` and in the red-first and blocking denominators. | Optional: document the value or leave unfinished phases out. |
| R1-08 | note | contract-fidelity | security | tooling/speckit/bin/profile-scorecard.mjs:263 | A source marked `read: false` on a SHA that maps to no phase, such as a feature's merged `head`, is skipped. The Unattributed section then shows nothing for it, where "unknown" would be more faithful to FR-029 ("never dropped"). | Optional: list unread unattributable sources as `unknown`. |

## Contract fidelity

- **Landing record (FR-032, contracts/landing-record.md, T047).** `write` implements the range rule. On the
  first-parent line, phase i is `(Bi, B(i+1)]`, the last phase is `(Bk, S]` and the landing bucket is `(S, HEAD]`.
  Merges are excluded (landing-record.mjs:110-125). `write` refuses a missing `base.sha` or `start.sha`, a `start.sha`
  that is not an ancestor of HEAD, a boundary that is off the first-parent line, and bases out of order. It keeps an
  already recorded `squash` and `head`. `squash` checks the 40-hex format, that the SHA is a commit, that it is an
  ancestor of `refs/remotes/origin/main` and has exactly one parent. For `<head>`, it requires that
  `git merge-tree --write-tree <sha>^ <head>` exits 0 and writes `<sha>^{tree}`. It refuses to replace a recorded
  SHA. Keys are sorted. The triage reference is pattern-checked, so it cannot traverse paths. The exit codes match
  the contract.
- **Fold (T048).** `fold-history.sh` keeps the `start.sha` commit, remaps the file, and adds it to the allowed
  evidence files in the final tree check.
- **record-gate `--approvals` (T049).** The path must match `^docs/governance/[a-z0-9]+(-[a-z0-9]+)*-approvals\.md$`.
  That rules out `..` and a feature's `approvals.md`. The header is written on first use, only that file is
  committed, and without the option the row still goes to the current feature.
- **scope-check (T050).** `*/reviews/landing.json` is denied to implement. The `squash` role resolves the feature
  the way `record-gate.sh` does and allows exactly its `reviews/landing.json` and `approvals.md`; it exits 2 with no
  feature. `scorecard` allows exactly the three governance files. Both new roles deny nothing extra, which is right
  for an allow-list role.
- **Triage `followed_up` (T051).** The format and the assess text match data-model, apart from R1-04.
- **Review table (T052) and governance (T053).** The `Category` and `Lens` columns and the "not inputs of this
  review" sentence are in the source command and in the rendered copies (sync-check in sync). `finding_categories`
  and `scorecard.{min_sample: 5, repository}` are added. `review-plan.mjs` does not read them.
- **Scorecard (T054, FR-016..FR-021, FR-029, FR-030).**
  - **Inputs and determinism.** `measure`, `generate` and `check` use only `git log HEAD` for reverts, plus files.
    They use no other ref, no clock and no network. Keys are sorted and means use two decimals.
  - **Unknown and unattributed values.** Commits and signals are `unknown` without a landing record. Reverts are
    `unknown` without a squash SHA. Remote signals are `unknown` without a snapshot or with any unread head of the
    phase. Phases without `route.json`, reverts of unknown SHAs, unknown follow-ups, and CI events on the landing
    bucket, the merged head or unmapped SHAs go to Unattributed. Pre-fold heads map through `history-map.txt`.
  - **Red-first and findings.** A round with `tdd_check` `fail` or `unavailable` marks red-first. A missing `Lens`
    column gives lens `unattributed`. A missing `Category` column gives `uncategorized`. An unknown category value is
    also `uncategorized` and is listed with its finding ID.
  - **refresh.** It validates every SHA before any call. Each call is
    `gh api --method GET repos/<slug>/commits/<sha>/check-runs?filter=all&per_page=100&page=N` through `execFileSync`
    with an argument array. The slug comes only from `classes.json`. A failed page gives `read: false`.
  - **Windows and candidates.** These are phase 8 (T062). `window: "unknown"` and the placeholder sections are the
    documented interim state.
  - **Gaps.** R1-02 and R1-03 above.
- **Docs and skills (T055-T057).** The `/ocelle-land` start, write and § 5 squash steps match the contract: the gate
  row comes first, then `squash`, then `scope-check.sh squash`. The `/ocelle-run` scorecard steps match FR-030 and
  PLAN-FRESH-2-002: a short branch from `origin/main`, the `--approvals` row first, then `refresh` and `generate`,
  then role `scorecard`. They say not to pass the scorecard to reviewers and that check mode is not a gate.
  `docs/development-workflow.md` describes the same steps, apart from R1-06.
- **Tasks.** T040-T058 are ticked and their work is present. Nothing outside the phase's paths and the feature's
  records changed.

**Security lens.** No secrets, permissions, hooks or workflows changed. `refresh` cannot write to GitHub: the method
is fixed to GET, there are no field flags, and `GH_REPO` and the local remote are ignored (tested). The paths
accepted by `record-gate.sh --approvals`, `landing-record.mjs` and the `squash` role are anchored regexes. No gate,
CI job or `package.json` script runs the scorecard; only its fixture tests are in `test:scripts`.

**Docs-hygiene lens.** The added lines and the committed logs contain no home, temporary or sandbox path (logs use
`<tmp>` and `<repo>`) and no personal data. `npm run hygiene` reports 0 findings.

## Test quality

- **Red step.** Every new suite failed in red commit `a54b6ba` for missing behaviour:
  - `landing-record.mjs` and `profile-scorecard.mjs` were absent (an existence assert, not a module error);
  - `record-gate.sh` exited 2 on the unknown option;
  - `scope-check.sh` lacked the roles and the denial;
  - `status.sh` printed no `followed_up`;
  - `fold-history.sh` left `start.sha` unremapped (check-red-phase.log).
- **After the red commit.** Two tests changed (`git diff a54b6ba..2ccf125 -- tooling/speckit/test`). Both are fixture
  setup fixes, with the reason given in the feat commit. A commit was added before `checkout main` in "refuses to
  replace", and `--allow-empty` replaced `add -A` in "other refs". No assertion was loosened.
- **Assertions.** The tests assert observable output: exact JSON, exact table rows, exit codes, the exact `gh` argv,
  and file contents. None is conditional, skipped or snapshot-only.
- **Coverage.** The fixtures cover US7 s1-s10 and s12-s18 (s11 through `write` copying `followed_up`), the edge
  cases (accepted without approval, unknown category), SC-004 with other refs, and every field of the data-model
  records.
- **Gaps.** R1-01 is a defective assertion. R1-02, R1-03 and R1-04 lack the cases named above.
- No `scaffold.sha` in this phase.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 7` (re-run: the committed `tdd-check.json` had `head` `2ccf125`, not HEAD) | 852428c | fail: head exit 1, only from the three yaml-dependent hygiene tests (accepted gap, R1-05); red and base exits 1 as required |
| `node --test tooling/speckit/test/*.test.mjs` | 852428c | pass (210/210) |
| `npm run test:scripts` (main checkout, npm deps installed) | 852428c | pass (473/473) |
| `npm run hygiene` (sync-check + check-hygiene) | 852428c | pass (sync-check in sync, 0 findings) |
| Probe: `profile-scorecard.test.mjs` with a scorecard file present (disposable worktree, not committed) | 852428c + uncommitted probe | fails (`not ok 15`), see R1-01 |
| Probe: quoted and empty `followed_up` through `status.sh` and `landing-record write` (scratch repository) | 852428c scripts | status ok, write exit 1, see R1-04 |
| Rust `cargo fmt/clippy/test`, frontend gates | - | not run here: no Rust or frontend file changed. `cargo test` passed inside tdd-check (check-head.log) |

## Earlier findings

None. This is the first round of phase 7.
