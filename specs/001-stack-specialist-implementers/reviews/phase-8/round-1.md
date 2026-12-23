---
phase: 8
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: f07c75a86a08c60c1b75033f5c36ebdcf0fbf520
head: e25e8e54233272d6609680abc61d7eb6c396d026
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 8 review, round 1

Scope: `git diff f07c75a..e25e8e5`. The candidate is `e25e8e5`. Its code is the code of `9c344b0`; `e25e8e5` only
adds the red/green evidence. Lenses come from `node tooling/speckit/bin/review-plan.mjs phase 8` (exit 0): class
`governance-security`, areas `security` and `docs-hygiene`, `stack_lenses: []`, `dropped_areas: []`. The phase
touches no stack path, so no stack lens applies. The phase was routed to `implementer-ivan` (`route.json`).

The windows and candidates in `profile-scorecard.mjs` match US8, FR-022, FR-026, research R11 and
`contracts/scorecard-cli.md`. The procedure text (FR-023, FR-025) and the workflow doc (FR-015) are correct. The
installed copies are in sync. One defect blocks: the guard-rails test's single exception is wider than the rule it
implements (R1-01). The environmental TDD gap that the operator has already accepted also stays blocking under the
skill (R1-02).

Operator decisions applied: plan § Fork decisions I1 (this branch creates no `docs/governance/profile-scorecard.md`
or `remote-signals.json`; I confirmed neither exists at the candidate, and the scorecard is tested on fixtures only).
`approvals.md` row `tdd-gap-phases-2-8 accept` covers R1-02. This change is the scorecard generator, so I read the
generator as the subject of the review (FR-025). I read no scorecard, snapshot or measurement output. None exists on
this branch.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | security | security | tooling/speckit/test/guard-rails.test.mjs:80-88, :95 | The scope-check exception covers more than R12 allows. R12 and FR-024 let the `[scorecard]=` element *name* `docs/governance/profile-scorecard.md` and `docs/governance/remote-signals.json`. `withoutScorecardRole` removes the whole element line before the scan, so anything on that line goes unchecked. In a disposable worktree I changed line 31 of `scope-check.sh` to `[scorecard]='docs/governance/profile-scorecard.md docs/governance/remote-signals.json docs/governance/scorecard-approvals.md'"$(node tooling/speckit/bin/profile-scorecard.mjs check >/dev/null)"`. `bash -n` accepts it, and bash runs the substitution when it declares the array, so every `scope-check.sh` run would run the scorecard. `guard-rails.test.mjs` still passes 10/10. Test 3 does not catch it either: it checks only that the element starts with `'docs` and contains both names. The check is therefore weaker than the rule it claims to implement. | Narrow the exception to the decided rule. Require the element to be one single-quoted literal (for example `^\s*\[scorecard\]='[^'$\`]*'\s*$`). Remove only the exact path tokens of the scorecard and the snapshot from it, then scan what is left for the three names like any other line. Add plants that must fail: a command substitution or a `profile-scorecard.mjs` mention inside the element, and a double-quoted element. |
| R1-02 | blocking | red-first | security | specs/001-stack-specialist-implementers/reviews/phase-8/tdd-check.json | I re-ran `tdd-check.sh 8` at `e25e8e5` because the committed file had `head` `9c344b0`. It returns `fail` (`tests fail at HEAD (exit 1)`). At HEAD only three tests fail: `cargo-pins` 9, `operator-id` 6 and `rust-toolchain` 5. These are the hygiene tests that need `yaml`, which the check worktree lacks. The same three fail at base (`check-final-tests-on-base.log`), and they pass in the main checkout (`npm run test:scripts` 492/492). Every new phase-8 test passes at HEAD. The operator accepted this gap in writing for phases 2 to 8 (`approvals.md`, row `tdd-gap-phases-2-8 accept`). The skill still treats `fail` as blocking, and `verdict.sh` rejects an approval with `tdd_check: fail`. | None for the implementer. The operator decides at the escalation gate. |
| R1-03 | note | contract-fidelity | security | tooling/speckit/test/guard-rails.test.mjs:47-58 | The guarded set is exactly R12's list. It does not include the spec-kit engine workflows (`tooling/speckit/workflows/*/workflow.yml` and their installed copies under `.specify/workflows/`). `studio-story` holds the `type: gate` steps and the `run:` lines that call `tdd-check.sh`, `verdict.sh`, `accept.sh` and `units.sh`. It also does not include `tooling/speckit/bin/story-test.sh`, the `test_command` whose exit code `tdd-check.sh` turns into the TDD status. In a disposable worktree, a `run: "node tooling/speckit/bin/profile-scorecard.mjs check"` step appended to `studio-story/workflow.yml` passed the guard, and so did the same line appended to `story-test.sh`. FR-024 says "no script that decides a gate" and lists "gate scripts" among what the test checks. The approved R12 list leaves both out. Nothing in the repository violates the rule today. | Operator decision: whether FR-024's "gate scripts" includes the engine workflows and `story-test.sh`. If it does, add them to `guardedFiles` with a plant each. That is a plan change (R12), so this is not blocking here. |
| R1-04 | note | contract-fidelity | docs-hygiene | tooling/speckit/bin/profile-scorecard.mjs:197 | Research R11 names `git log --format=%H -- .claude/agents/<p>.md`. The implementation adds `--first-parent`, and both its header comment and `docs/development-workflow.md:236` say so. On `main`'s squash-merged history the two give the same windows. On a branch that merged `main`, first-parent is the safer reading because it never interleaves another line's section texts. The documented behaviour matches the code, so this is only a wording drift from R11. | Optional: mention first-parent in R11 or in `contracts/scorecard-cli.md` the next time either is edited. |

## Contract fidelity

- **FR-026, R11, US8 s5 and s8** (`profile-scorecard.mjs:194-212`, `:341`). `amendmentWindows` walks the first-parent
  history of `.claude/agents/<p>.md` at HEAD, oldest first. It hashes each version with the router's `sectionHash`
  (`bin/lib/profile-section.mjs`, the same module `route-implementer.mjs` uses) and opens a window only when the hash
  changes. The first window is `before-first` with hash `null`. `windowOf` takes the latest window with the recorded
  hash, as R11 decides for a section that went back to earlier text. A phase with no recorded `profile_section`, or
  with one that matches no window, is `unknown`. `readPhase` (`:157-162`) refuses a `profile_section` that is neither
  `null` nor `sha256:<64 hex>`. Producer and consumer agree on the hash: the fixture hashes with the same module, and
  the router writes `profile_section` with it (phase 2). The windows table (`:451-469`) lists every window per
  profile, including empty ones, plus a "window unknown" row for each recorded hash. That matches
  `contracts/scorecard-cli.md:73-74`.
- **FR-022, US8 s1, s2, s6 and s7** (`:471-490`). The script counts only phases in `windows[pr].at(-1)`, so phases
  from before the latest amendment and phases in the unknown window never count. It skips `uncategorized` findings.
  It counts phases per category with a Set, so the same finding in several rounds of one phase counts once. It
  includes `implementer-ivan` (it is always in `profiles`). It quotes each finding with profile, category, feature,
  phase, ID, lens, severity and text, which covers what FR-022 requires (ID, phase, lens, text).
- **FR-030**. The only new inputs are the history of HEAD for the agent files, which FR-030 allows explicitly. There is
  no other ref and no network. Git is run without a shell, through `spawnSync` with an argument array. The output
  holds commit SHAs and section hashes, and no clock, host value or path.
- **US8 s4, FR-024**. `generate` writes only the scorecard, and `measure` and `check` write nothing (test 21).
  Nothing in the diff changes a gate, lens, bound or class. The guard-rails test enforces FR-024 within R12's list.
  The exception has the gap described in R1-01, and the list's coverage is raised in R1-03.
- **FR-023** (`.claude/skills/ocelle-run/SKILL.md:197-212`). The text says a candidate leads to an issue and then
  triage. The change amends only the stack section, or Ivan's general notes, and never the shared contract. The
  operator approves it, never the orchestrator. Nothing changes automatically. The anchor `#scorecard-on-demand`
  resolves to the heading `## Scorecard (on demand)`.
- **FR-025**. The canonical `speckit.story.review.md` and its installed copy both say that the scorecard, the
  snapshot and the measurement output are not inputs of a review. They also name the one exception (a review of the
  scorecard change itself). `/ocelle-run` says the same.
- **FR-015** (`docs/development-workflow.md:235-257`). The doc describes the windows, the unknown window, the
  candidate rule, report-only status, the amendment scope and the guard rails, and matches the code.
- **T064**. `extension.yml` is at 2.4.0, the installed `.specify/extensions/story/**`, `.registry` and
  `.claude/skills/speckit-story-review/SKILL.md` were re-rendered, and sync-check reports them in sync.

## Test quality

- The red commit `f3b3c2f` changes only `guard-rails.test.mjs` and `profile-scorecard.test.mjs`.
  `git diff f3b3c2f..e25e8e5 -- tooling/speckit/test` is empty, so no test was weakened, skipped or changed after
  red.
- Red reasons (`check-red-phase.log`). Scorecard tests 17-22 fail on their assertions about missing behaviour:
  windows are `unknown`, the windows and candidates tables are absent, the fixture has no candidates, and the bad
  hash is accepted. Guard-rails test 4 fails because `test:scripts` did not list the file yet. These are assertion
  failures, not setup errors. Guard-rails tests 1-3 and 5-10 pass at base by design: the code already complied, and
  each plant proves the guard can fail.
- Coverage of the acceptance scenarios: s1, s2, s6 and s7 in test 19; s5 and s8 in tests 17 and 18 (feature `002-b`
  forks before the amendment and is squash-merged after it); s7's same-hash revert in test 20; s4 in tests 21 and 5-10
  of the guard rails; the invalid hash in test 22. s3 (sync-check rejects a one-sided shared-contract change) belongs
  to US3 and is tested there. The tests assert exact table rows and exit codes, with no conditional or snapshot-only
  assertions.
- Gap: no plant exercises the inside of the excepted `[scorecard]=` element (R1-01).

## Checks run

| Command | Candidate SHA | Result |
|---------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 8` (re-run: the committed `tdd-check.json` had `head` `9c344b0`, not HEAD) | e25e8e5 | fail: head exit 1, only from the three yaml-dependent hygiene tests (R1-02); red and base exits 1 as required |
| `npm run -s test:scripts` (includes `guard-rails.test.mjs` and `profile-scorecard.test.mjs`) | e25e8e5 | pass, 492/492 |
| `npm run -s hygiene` (sync-check, then `check-hygiene.mjs`) | e25e8e5 | pass: in sync, 0 findings |
| `bash tooling/speckit/bin/story-test.sh` (full suite, main checkout) | e25e8e5 | exit 1, outside this phase's paths. In `scripts/contract/check.test.mjs`, `cli.test.mjs` and `update.test.mjs`, 61/2/1 tests fail on this host's account username found in a fixture. They fail with the same counts at base `f07c75a` (checked in a disposable worktree). In `cargo test -p kitty-stub --test openapi`, 3 tests fail on a missing `mission-status.routes.json`. The phase touches no `scripts/contract/`, `crates/`, `packages/` or Cargo file. I did not run cargo at base. These suites are not checks for what changed. |
| Guard-rails boundary plants (disposable worktree, not committed) | e25e8e5 | the plant inside the excepted element is not caught (R1-01). The engine-workflow and `story-test.sh` plants are not caught (R1-03). The control plant in `review-plan.mjs` is caught. |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | - | not run as phase checks: no Rust file changed |

## Earlier findings

None: this is round 1 of phase 8.
