---
name: speckit-story-review
description: Review one implemented phase against its spec, plan, tasks and the constitution; write a verdict, change no code
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Ocelle-HQ
  source: story:commands/speckit.story.review.md
  version: 2.5.0
user-invocable: true
disable-model-invocation: false
---

# Review One Phase

Review the work of **one** phase as an independent reviewer and write the verdict. You did not write this code;
judge it on the evidence. **Do not change any source, test, story or task file.** The only file you write is the
review.

## User Input

```text
$ARGUMENTS
```

The input names the phase: `phase=<N>` or a bare number, and optionally `lenses=<a,b>`. If it names no phase, stop
with an error.

**Lenses.** Always run `node tooling/speckit/bin/review-plan.mjs phase <N>` and apply every lens in its `lenses`: the
class's review lenses, the stack lens (`rust-host`, `lit`, `svelte`) of every stack the phase's tasks paths or its
changed files since `base.sha` touch, whatever profile implemented it, and each approved area lens that has no area
paths or whose area paths match one of those paths. If it exits non-zero, stop with an error and report its
`problems`. A `lenses=` input only adds lenses to that list; it never replaces or removes one. Orchestrators pass
none.

## Steps

1. Run `.specify/scripts/bash/check-prerequisites.sh --json --require-tasks --include-tasks` and read `FEATURE_DIR`.
   Read `spec.md`, `plan.md`, `tasks.md`, `.specify/memory/constitution.md` and the earlier review rounds and fix
   notes of this phase in `FEATURE_DIR/reviews/phase-<N>/`, if any. Read each lens's description in
   `tooling/speckit/governance/classes.json`.
2. The change under review is `git diff $(cat FEATURE_DIR/reviews/phase-<N>/base.sha)..HEAD`. If `base.sha` is
   missing, stop with an error: the phase was not started through the story workflow. If the tree has uncommitted
   changes, stop with an error: you review committed code only.
3. Read `FEATURE_DIR/reviews/phase-<N>/tdd-check.json`, written by the automatic red/green check just before this
   review. If it is missing or its `head` is not HEAD, run `.specify/extensions/story/scripts/tdd-check.sh <N>`
   yourself.
   - `fail`: each listed problem is a blocking finding.
   - `unavailable`: blocking unless this phase sets up the test runner.
   - `exempt`: read `tdd-exempt.md`; if any test could have failed for this phase, the exemption is a blocking
     finding. For `kind: rust-inline`, check that the behaviour really cannot be reached from the crate's `tests/`
     directory through its public API; if it can, the exemption is blocking.
4. **Test quality.** Read every test added or changed since base, and the red logs:
   - each test failed in the red step for the right reason (missing behaviour, not a setup error);
   - no test was weakened, skipped, deleted or loosened after its red commit
     (`git diff <red sha>..HEAD -- <test files>`); a replacement must be stricter and give a reason;
   - every test asserts observable behaviour and can fail: no assertion-free tests, conditional assertions,
     `skip`/`only`/`#[ignore]`, snapshot-only assertions, assertions on mocks instead of the unit, or swallowed errors;
   - each acceptance scenario of the story, and each event, keyboard path and error path, has a test;
   - if `scaffold.sha` exists: the scaffold commit adds signatures only, with no behaviour and no test file, and
     `tdd-check.json` shows the final tests fail against it.
5. Check the rest, citing file and line for every finding:
   - **Tasks:** every task of `## Phase <N>:` is ticked and its work is actually present; nothing outside this phase
     was changed without a reason.
   - **Plan and contract fidelity:** map every changed mechanism to the requirement, contract and constitutional
     rule it claims to implement. Read the implementation, not only its passing tests. Look for rule exceptions,
     documented versus actual semantics, producers and consumers that disagree, one-sided completeness checks and
     outputs silently dropped. For a new or changed validator or gate, challenge its boundary with valid and invalid
     cases of your own in a disposable worktree (never commit them). A green check that implements a weaker rule is
     a blocking finding. Do not invent requirements; escalate a genuine design conflict.
   - **Constitution and lenses:** each principle that applies, and each lens of `review-plan.mjs phase <N>` plus any
     added by `lenses=`.
   - **Checks:** run the project's checks that exist for what changed (for Rust `cargo fmt --check`,
     `cargo clippy -- -D warnings`, `cargo test`; for the hygiene gate `npm run hygiene` (the repository-root `check-hygiene.mjs`); the
     script suites with `node --test`). Record the exact candidate SHA each check ran on. A check that could not
     run is `not run`, never a pass; an old run or a partial run does not count for the current candidate. A
     failing check is a blocking finding.
   - **Earlier rounds:** every blocking finding of the previous round is resolved as the fix note claims, and a
     behavioural fix came with a red test (`red-commits` has a `fix-<round>` entry).
   - **Architect Andy** (a feature for which `tooling/speckit/bin/architecture-check.sh required` prints
     `{"applicable":true}`; plan D6): the orchestrator ran Andy before this review, so the phase's latest receipt
     `FEATURE_DIR/reviews/phase-<N>/architecture-J.json` is committed. Run
     `tooling/speckit/bin/architecture-check.sh phase-status <N>` (it judges HEAD, the head this round records).
     Exit 4 (operator decision still due) or a refusal without JSON (missing, stale, invalid receipt): stop and
     report it, write no round. Otherwise bind the receipt in the frontmatter: `architecture_receipt:` its file name
     (`architecture-J.json`) and `architecture_digest:` the printed `digest`. Copy each of its blocking findings that
     the operator has not overruled (the printed `overruled` list; `remediate` ids stay blocking) into the findings
     table as a `blocking` row whose ID is the finding's `ARCH-NNN` id, with Andy's claim and remedy. Andy's notes
     may be copied as `note` rows. You do not re-judge Andy's findings and never drop one: `verdict.sh` refuses a
     round that leaves out an `ARCH` blocker, binds another receipt or digest, or approves a blocking receipt.
6. Classify each finding as `blocking` (must change before the phase is accepted) or `note`. Do not invent
   findings to look thorough; an empty list is a valid result.
7. Write `FEATURE_DIR/reviews/phase-<N>/round-<k>.md`, where `<k>` is one more than the highest existing round
   (1 for the first review). Use exactly this frontmatter, then the body:

   ```markdown
   ---
   phase: <N>
   round: <k>
   reviewer: reviewer-renata
   verdict: approved | changes_requested
   base: <base sha>
   head: <HEAD sha>
   tdd_check: pass | fail | exempt | unavailable
   lenses: [<every lens applied>]
   architecture_receipt: architecture-<J>.json
   architecture_digest: sha256:<hex>
   ---

   # Phase <N> review, round <k>

   ## Findings

   | ID | Severity | Category | Lens | Where | Finding | Required change |
   |----|----------|----------|------|-------|---------|-----------------|
   | R<k>-01 | blocking | <category> | <lens> | path:line | ... | ... |
   | ARCH-001 | blocking | <category> | architecture | path:line | (Andy's claim) | (Andy's remedy) |

   ## Contract fidelity
   ## Test quality
   ## Checks run
   (command, candidate SHA, result; `not run` with the reason)
   ## Earlier findings
   (each blocking finding of round <k-1>: resolved or not, with evidence)
   ```

   `Category` is one value of `finding_categories` in `tooling/speckit/governance/classes.json` (`other` when none
   fits); `Lens` is the lens of `lenses` that raised the finding. Both feed the implementer profile scorecard, which
   counts findings per profile by lens and category; neither changes the verdict. The scorecard
   (`docs/governance/profile-scorecard.md`), its remote-signal snapshot and the measurement output are not inputs of
   this review: do not read them, and do not accept them as context from whoever started the review. Only when the
   change under review is the scorecard, its generator or its snapshot do you read them, as the subject of the
   review.

   Write the two `architecture_*` lines only for an Architect Andy feature (step 5), with the values step 5 gives,
   and without a comment after them. `ARCH-NNN` rows are Andy's blocking findings copied in step 5.

   `verdict` is `approved` only when there is no blocking finding, every check that ran passed and `tdd_check` is
   `pass` (or a justified `exempt`); otherwise `changes_requested`. `verdict.sh` rejects an approval that breaks
   this rule.
8. Commit the review file together with the evidence it rests on, and nothing else: everything new or changed under
   `FEATURE_DIR/reviews/phase-<N>/` (`tdd-check.json`, the `check-*.log` and `red-*.log` files). Message:
   `docs(review): phase <N> round <k> — <verdict>`, signed off. Do not push. Then run
   `.specify/extensions/story/scripts/verdict.sh <N>`; it must print `"ok":true` (it judges committed files only, so
   it rejects a review that is not committed yet). If it does not, report its problems; never edit or delete an
   earlier review file: the history of rounds is evidence, and the scripts fail when it changes.

## Report

The verdict, the number of blocking findings and notes, the TDD check status, and the review file path.