---
scope: landing
round: 2
reviewer: reviewer-renata
verdict: approved
base: 85b82e7a1dd79f7d6c44b6e2609ed17954921c8f
head: 9b18837ed2e5c06964307b85e2a646d5d94acec4
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene]
---

# Landing review, round 2

Change under review: the integrated diff `origin/main...HEAD` for PR #150. `origin/main` is 85b82e7 (#156) and
`git rev-list HEAD..origin/main` is empty. The class is `governance-security` and the lenses are security, ci-perf and
docs-hygiene (`review-plan.mjs current`, `landing_review: true`).

The brief named a35999a as the candidate. While this round ran, the branch moved one commit to 9b18837
("docs(review): operator accepts phase 5 at round 7"). That commit changes only
`reviews/phase-5/operator-accepted.md` (`git diff --stat a35999a 9b18837`). Its code and tests are the same as
a35999a. Every check below ran on 9b18837, which is the head recorded here.

Stop rule: `landing_rounds` is 1, so this round only checks whether round 1's blocking finding L1-01 is resolved. A
new finding would count only if it broke a requirement and I could reproduce it. I found none. The brief also asked
me to confirm L1-04.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| L2-01 | note | other | ci-perf | `reviews/phase-5/operator-accepted.md` (9b18837) | Phase 5's latest review (round 7) is `changes_requested` because of R7-01, the main-merge base artifact (round 1 L1-02). The written acceptance for it is `accepted_round: 7`, `accepted_by: "human:MOES-Media"`. The orchestrator session committed it, and the commit body says it relays the operator's pre-approval. I record the acceptance as committed. I cannot confirm from here that the operator wrote it. | None from the reviewer. The operator confirms the relay if needed. |
| L2-02 | note | other | ci-perf | `triage/014-story-test-ts-suites.md` | Round 1 L1-03 (a note, not blocking) is still open: the triage record's frontmatter has no `followed_up` entry for the `CARGO_TARGET_DIR` stale-binary issue or the pnpm reinstall during D3 base runs. | As in round 1: record the follow-up issue numbers before `landing-record.mjs write`. |

## Contract fidelity

**L1-01, resolved.** Fixed in `tooling/speckit/bin/fold-history.sh` by 76f1901, through phase 5 round 6 (OP-01). I
checked the code against the producer:

- The producer `red.sh:47` writes `<label> <sha> tooling=<tree>`.
- Keep step, `fold-history.sh:78`: `while read -r _ s _`. The SHA is the second field, and later fields go into a
  throwaway variable. So `add_keep "$s"` and `add_keep "$s^"` now name real commits.
- Remap step, `fold-history.sh:186`: `while read -r l s rest` with `echo "$l $(remap "$s")${rest:+ $rest}"`. The SHA is
  remapped and the fields after it are written back. A two-field line stays two fields, with no trailing space.
- The header at `:17` states the rule.
- No other non-test reader of `red-commits` splits its fields (grep over `tooling/speckit` and `.specify`).
  `tdd-check.sh` already read `label sha rest`. `fold-history.sh` has no installed copy, and `sync-check` reports in
  sync.

**Round 1 scenario, repeated with the fix.** I built disposable repositories in the scratchpad and committed nothing.
Each one had a root, a spec commit, a `base.sha` commit, a red commit, a `red-commits` commit and an impl commit. I ran
`fold-history.sh <root> <feature> phase-1` with the script from 96075f9 (round 1) and the script from HEAD:

| Script | `red-commits` line | commits before → after | red commit's tree on folded history | `red-commits` after fold |
|---|---|---|---|---|
| 96075f9 | `phase <sha> tooling=<tree>` | 5 → 3 | no | old SHA, not remapped (the defect) |
| 96075f9 | `phase <sha>` | 5 → 5 | yes | new SHA |
| HEAD | `phase <sha> tooling=<tree>` | 5 → 5 | yes | new SHA, `tooling=<tree>` kept |
| HEAD | `phase <sha>` | 5 → 5 | yes | new SHA, two fields |
| HEAD | `phase <sha> tooling=<tree> extra=v` | 5 → 5 | yes | new SHA, both extra fields kept in order |

Every run printed `"ok":true`. Before the fix that output hid the drop. With the fix, a three-field line behaves the
same as the two-field control.

**L1-04, resolved.** 92dd8c7 changed comments only. In `tooling/speckit/bin/story-setup.sh`, header step 2 at `:10` now
lists `--ignore-pnpmfile`, in the same order as the command at `:104-105`. `:16` says what the flag skips ("no pnpmfile
of the run commit (.pnpmfile.mjs or another) runs"). The command itself is unchanged.

## Test quality

- **Red commit `14b7d27`** (`red-commits`: `fix-6 14b7d27… tooling=0a63769…`). It adds two cases to
  `tooling/speckit/test/fold-history.test.mjs`: a three-field line and a two-field control. They run the real script on
  a real git repository and assert all of the following without conditions:
  - exit 0 and `ok:true`;
  - the red commit's tree and the parent's tree are on the folded history;
  - the kept red commit sits on the kept parent;
  - `red-commits` is exactly the remapped line, with the third field kept;
  - `history-map.txt` maps old to new.
- **The red failed for the right reason.** In `reviews/phase-5/red-fix-6.log`, the three-field case is `not ok`, the
  file exits 1 (assertion failures) and the two-field control passes.
- **Not weakened since red.** `git diff 14b7d27..HEAD -- tooling/speckit/test/` is empty.
- **Green on HEAD.** Both cases pass in this round's run: `ok 661` and `ok 662`. `red.sh`'s `tooling=<tree>` case is
  `ok 1296`.

## Checks run

The checks ran one after another on candidate 9b18837ed2e5c06964307b85e2a646d5d94acec4. Its code and tests are the
same as a35999a. `git status --porcelain` was empty before and after.

| Command | Result |
|---|---|
| `npm run -s test:scripts` | pass, exit 0: 1329 tests, 1329 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo (115 s) |
| `npm run -s hygiene` | pass, exit 0: "hygiene: 0 finding(s)", sync-check in sync |
| `node tooling/speckit/bin/sync-check.mjs` | pass, exit 0: "tooling/speckit and the installed .specify/ and .claude/skills copies are in sync" |
| `fold-history.sh` reproduction (disposable repositories in the scratchpad, five cases above) | the old script drops the three-field red commit; the fixed script keeps and remaps every case |
| `.specify/extensions/story/scripts/verdict.sh 1`…`5` | `ok:true` for all five. Phase 5 is round 7 `changes_requested`, with a written acceptance at round 7 (L2-01). |
| `npm run -s test:story-flow` | not run. Nothing it covers changed since round 1: only `fold-history.sh`, a comment and `fold-history.test.mjs` (in `test:scripts`) changed |
| `.specify/extensions/story/scripts/tdd-check.sh` for phases 1 to 5 | not run. A base re-run on a candidate that contains main cannot be clean (round 1 L1-02). `tdd_check` reflects the committed records |
| CI, SonarCloud | not run here. They are read separately |

About `tdd_check: fail`. The committed `tdd-check.json` is `fail` for phases 1, 4 and 5 and `pass` for phases 2 and 3.
Each failing phase, and phase 2 (whose latest review is `changes_requested`), has a written acceptance that covers its
latest review round:

| Phase | Latest round | Acceptance |
|---|---|---|
| 1 | round 2 | round 2 |
| 2 | round 2 | round 2 |
| 4 | round 2 | round 2 |
| 5 | round 7 | round 7 (L2-01) |

The failures are the main-merge base artifact described in round 1 L1-02, and the operator accepted that gap in
writing. With no blocking finding and every check that ran passing, the verdict is `approved`. This follows the earlier
landing rounds of specs 001, 012 and 026.

## Earlier findings

- **L1-01 (blocking): resolved.** The fix is at `fold-history.sh:78` and `:186`. It has a red test (`fix-6`, exit 1
  for the right reason) and is green on HEAD. I repeated round 1's reproduction with the fix and the defect is gone.
- **L1-02 (note):** unchanged. Phase 5 round 7 R7-01 is the same artifact, and it was accepted at round 7.
- **L1-03 (note):** still open (L2-02).
- **L1-04 (note): resolved** (92dd8c7).
- **L1-05 (note):** no change, and none was required.
