---
name: speckit-story-fix
description: Fix every blocking finding of the latest review of one phase, test-first, and record how each was resolved
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Ocelle-HQ
  source: story:commands/speckit.story.fix.md
  version: 2.5.0
user-invocable: true
disable-model-invocation: false
---

# Fix One Phase After Review, Test-First

Resolve the blocking findings of the latest review round of **one** phase. Change only what the findings require.
The constitution's Test-First principle applies to fixes too.

## User Input

```text
$ARGUMENTS
```

The input names the phase: `phase=<N>` or a bare number. If it names none, stop with an error.

It may also name the routed profile: `profile=<p>` (the `studio-story` workflow passes the `profile` of its `route`
step). When it does, read `FEATURE_DIR/reviews/phase-<N>/route.json` first: if that file is missing or its `profile`
is not `<p>`, stop with an error and change nothing (refuse the run; never re-route or pick a profile yourself).
Otherwise read `.claude/agents/<p>.md` and follow its stack section (`implementer-ivan`: its general notes section,
when it has one) together with its shared contract, which states the same test-first rules as the steps below.

## Steps

1. Run `.specify/extensions/story/scripts/verdict.sh <N>` and read `round`, `verdict` and `file`. If it fails, stop
   and report its problems. If the verdict is not `changes_requested`, report that and stop without a change.
2. Read the review file, `tdd-check.json`, `spec.md`, `plan.md`, `tasks.md` and `.specify/memory/constitution.md`.
   Blocking `ARCH-NNN` rows are Architect Andy's findings, copied from the receipt the round binds
   (`architecture_receipt`); read the receipt for their evidence and remedy. They are fixed like any other blocking
   finding, test-first under step 3 when they are behaviour defects. Only findings the operator sent to remediation
   or that Andy routed to `remediate` reach you: an operator-routed finding without a decision record stops the flow
   for the operator first, and you never decide or overrule one yourself. After your fix, Andy writes a new receipt
   for the new candidate (the next number in the phase's series) before the next review round.
3. **Red for behaviour defects.** For each blocking finding that the code behaves wrongly (a missing scenario, a
   wrong event, a broken keyboard path, a wrong host response), first write tests that fail because of the defect.
   Commit them alone (`test(<feature>): phase <N> review round <k> red`, signed off), then run
   `.specify/extensions/story/scripts/red.sh <N> fix-<k>`; it must report `"recorded": true`, failing for the right
   reason. Rust red tests go in the crate's `tests/` directory. For findings that a **test** is vacuous, weak or
   weakened, strengthen the test in the fix commit instead: the automatic check proves it by running the final
   tests against the code from before the phase. Skip red only for non-behavioural findings (naming, docs), and say
   so in the fix note.
4. Make the changes the findings require. A missing assertion or an untested branch is fixed with a test, not with
   an exception. If you disagree with a finding, leave the code as it is and give the reason, so the next review
   round can decide. Never weaken a test to make a finding go away.
5. Commit the fixes, then run the project's fast checks that exist on that commit and record its SHA as the tested
   candidate; all tests must pass.
6. Write `FEATURE_DIR/reviews/phase-<N>/round-<k>-fixes.md` with one row per finding:
   `| ID | Resolution | Red test | Where |`, where Resolution is `fixed`, `disputed: <reason>` or
   `deferred: <reason>` (notes only; a blocking finding is never deferred).
7. Commit the note and the new evidence under `FEATURE_DIR/reviews/phase-<N>/` (red logs, `red-commits`):
   `fix(<feature>): phase <N> review round <k>`, signed off. Do not push. Do not edit the review file and do not
   write a verdict: the next review round decides.

## Report

Each finding with its resolution and red test, the tested candidate SHA, the checks run, and the commit ids.