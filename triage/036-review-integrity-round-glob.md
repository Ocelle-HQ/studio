---
triage: 036
issues: [241]
decision: op
class: bug-fix
areas: [security, ci-perf]
target: "-"
in_scope: [241]
out_of_scope: [232, 220]
semver: none
spec_prompt: "Op per triage 036 for #241: narrow story_review_integrity (tooling/speckit/extensions/story/scripts/common.sh and its installed copy .specify/extensions/story/scripts/common.sh, kept in sync) so its delete, modify and uncommitted-change checks cover review rounds only, files named exactly round-<digits>.md under reviews/phase-<N>/, and no longer report round-<digits>-fixes.md or other round-<digits>-* evidence; test-first in tooling/speckit/test/verdict.test.mjs: a red fixture where round-1-fixes.md is edited after its commit and the phase stays valid, plus fixtures where an edit, a deletion and an uncommitted change of round-1.md still make it invalid and the landing-redaction exception still holds; no other verdict, freshness or gate rule changes; separate op with its own branch and PR per the operator's decision of 2027-01-01, to land before mission 018 (#126) merges main."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2027-01-01T18:11:04Z
---
# Triage 036: story_review_integrity treats round-N-fixes.md as a review file

## Issues read

- **#241** "story_review_integrity treats round-N-fixes.md as a review file (false 'invalid' verdict)". Open, no
  labels, no comments, no parent, sub-issues or linked pull requests. What it reports:
  - `story_review_integrity` in the story extension's `common.sh` treats any later change to a file matching
    `:(glob)$dir/round-[0-9]*.md`, and any deletion matching `round-*.md`, as tampering with a committed review.
    Those globs also match the implementer's fix notes (`round-N-fixes.md`) and other round-prefixed evidence such
    as 029's `round-3-equivalence-*.tsv` naming.
  - Seen on mission 018 (#126), phase 4: the fix note `reviews/phase-4/round-1-fixes.md` was committed in `ba1fe98`
    and updated in `3c6b638` after an operator decision; no review file was touched. Round 2 approved the phase, but
    `verdict.sh 4` returns `invalid` and `units.sh --require-phase 4` fails. `accept.sh` runs the same check, and
    history may not be rewritten.
  - The rule itself is right (the 029 landing hit it for a real edit of a review round); only its pattern is too wide.
  - Wanted: the check covers `round-<digits>.md` exactly for the modify and delete paths; fix notes and other
    `round-<digits>-*` evidence are excluded; red test first in `tooling/speckit/test/verdict.test.mjs` (or the units
    test) with the two cases above; source and installed copies stay in sync.
  - Operator decision recorded in the issue (2027-01-01), repeated by the orchestrator for this record: fix it as a
    separate small op with its own branch and PR; mission 018 merges main after this lands.
- Also read: `.specify/memory/constitution.md`; `tooling/speckit/governance/classes.json`; earlier triage records,
  in particular 015, 023, 026 and 033; `tooling/speckit/extensions/story/scripts/common.sh` (`story_latest_round`,
  `story_review_integrity`, lines 34-44 and 352-375) and its installed copy, which is identical today;
  `tooling/speckit/bin/scope-check.sh` (its verdict pattern, line 14); the file list of
  `specs/029-shell-settings-tools/reviews/`; issues #126, #220 and #232; the list of recent open and closed issues.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| `common.sh` `story_review_integrity` (both copies) | code | fix site | Line 364 (delete path) uses `round-*.md`, line 367 (modify path) uses `round-[0-9]*.md`, line 370 (uncommitted path) uses `round-*.md`. All three match `round-1-fixes.md`. The issue names the first two; the third has the same defect (an uncommitted fix note would be reported as an uncommitted review change), so it belongs in the same fix. |
| `common.sh` `story_latest_round` | code | already correct | It filters names with `^[0-9]+$` after stripping `round-` and `.md`, so `round-1-fixes.md` is not counted as a round. The fix can reuse that filter. |
| `scope-check.sh:14` | code | precedent | It already names review rounds exactly as `round-[0-9].md` and `round-[0-9][0-9].md`. Git pathspec globs cannot say "digits only", so the fix either lists such patterns or filters `git log --name-only` output by regex. The choice is the implementer's. |
| `specs/029-shell-settings-tools/reviews/` | evidence | affected naming | Holds `*-fixes.md` notes next to review files (execution and landing reviews); the phase review directories use the same `round-N-fixes.md` convention. |
| #126 (mission 018) | open PR, mission in progress | blocked by | Phase 4 cannot pass `verdict.sh` or `units.sh --require-phase 4` until this lands; the operator chose a separate op over folding the fix into 018. Not a fold. |
| 026-gate-row-review-freshness (triage 026, `specs/026-…`) | landed mission | precedent | Narrowed another rule in the same `common.sh` (`story_same_code`) and was routed as a `governance-security` mission. See Decision and class. |
| #232 | open issue | out of scope | Design-artifact edits making approved phases stale: a freshness rule (`story_same_code`), not the integrity rule. Different fix, different design question. |
| #220 | open issue | out of scope | `tdd-check` final-test selection after a merge of main. A different script and rule. |

## Decision and class

**Decision: `op`, class `bug-fix`, areas `[security, ci-perf]`, semver `none`.**

- **The defect is clear, and so is the expected behaviour.** A fix note is not a review, yet changing one makes a
  correctly approved phase `invalid`. Expected: only `round-<digits>.md` files count, for delete, modify and
  uncommitted changes. A fixture that edits `round-1-fixes.md` after its commit fails today and passes after the fix,
  which is what `bug-fix` requires (a red test before the fix).
- **No open design question and no new surface.** The rule, its landing-redaction exception and its messages stay.
  Only the file-name set shrinks, to the set `story_latest_round` and `scope-check.sh` already use.
- **No architectural impact (FR-018).** No responsibility moves across the screen, shell, host or core boundary, no
  dependency direction between Studio's units changes, and no contract changes.
- **Class tension, stated plainly.** By the letter of the class rule this change is `governance-security`: it touches
  `tooling/speckit` and `.specify`, and the integrity check decides what may merge. The closest precedent, triage 026,
  narrowed a sibling rule in the same file and was routed as a `governance-security` mission. This record follows the
  operator's explicit decision of 2027-01-01 (a separate small op) and classes it `bug-fix`, as the operator did for
  the governance-adjacent ops in triage 015 and 023. It does not decide the class question for the operator: if the
  operator wants the rule applied as written, reject this record and re-triage #241 as a `governance-security`
  mission. The `security` area is included so the phase review checks that the narrowing cannot let a real review
  round be edited, deleted or left uncommitted without being reported; `ci-perf` because the change is in the flow
  tooling that the story gates run.

## Scope

In scope (#241):
- `tooling/speckit/extensions/story/scripts/common.sh` and `.specify/extensions/story/scripts/common.sh`:
  `story_review_integrity` delete, modify and uncommitted-change checks restricted to `round-<digits>.md`; the two
  copies identical afterwards (sync check green).
- `tooling/speckit/test/verdict.test.mjs` (or the units test): red first, a phase whose `round-1-fixes.md` is edited
  after its commit stays valid; controls showing that an edit, a deletion and an uncommitted change of `round-1.md`
  still make it invalid, that a `chore(landing): redact` commit is still allowed, and, if cheap, that a deleted or
  edited `round-1-fixes.md` is not reported.

Out of scope:
- #232 (design-artifact freshness) and #220 (tdd-check after merges).
- Any other rule in `verdict.sh`, `units.sh`, `accept.sh` or `story_same_code`; review file naming conventions.
- Editing mission 018's history or evidence; 018 merges main after this lands.

## Risks and open questions

- **Over-narrowing.** A pattern such as `round-[0-9].md` alone would miss rounds 10 and up; `scope-check.sh` covers
  one and two digits. The test should include a two-digit round or the fix should filter by `^round-[0-9]+\.md$`.
- **Rename paths.** `--diff-filter=D` and `M` do not see renames (`R`) of a review file. That gap exists today and is
  not widened by this op; the reviewer may note it as a follow-up rather than fold it here.
- **Class.** See Decision and class: the operator may prefer to route this as a `governance-security` mission.
