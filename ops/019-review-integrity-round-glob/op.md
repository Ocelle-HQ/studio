---
op: 019
triage: triage/036-review-integrity-round-glob.md
issues: [241]
class: bug-fix
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: none
status: started
---

# Op 019: story_review_integrity counts only review rounds, not round-N-fixes.md

## Intent

This op closes GitHub issue #241. `story_review_integrity` in the story extension's `common.sh` (source
`tooling/speckit/extensions/story/scripts/common.sh`, installed copy `.specify/extensions/story/scripts/common.sh`)
reports a phase's review history as tampered with when a committed review file is deleted, changed after its commit
or left with an uncommitted change. Its three pathspecs (`round-*.md` for delete and uncommitted, `round-[0-9]*.md`
for modify) also match the implementer's fix notes, `round-<digits>-fixes.md`, and any other `round-<digits>-*.md`
evidence. So a fix note updated after its commit turns a correctly approved phase `invalid` in `verdict.sh`,
`units.sh` and `accept.sh`, as seen on mission 018 (#126), phase 4.

The op narrows all three checks to review rounds, files named exactly `round-<digits>.md` under
`reviews/phase-<N>/` (the same set `story_latest_round` already counts), with one or more digits. The rule itself, its
`chore(landing): redact` exception, its messages and every other verdict, freshness and gate rule stay as they are.
The two copies of `common.sh` stay identical.

Scope decisions, all the operator's:
- All three patterns are in scope: delete, modify and uncommitted-change checks (triage 036, and the operator's note
  relayed at op setup).
- A separate op with its own branch and PR, to land before mission 018 (#126) merges main (operator decision of
  2027-01-01, recorded in #241).
- Class `bug-fix`, not `governance-security`, as triage 036 records under "Decision and class". The triage record
  states the tension with the class rule; the `security` lens covers it at phase review.

Out of scope: #232, #220, the rename (`R`) gap of the delete and modify checks (triage 036, "Risks"), review file
naming conventions, and mission 018's history.

No new public surface and no open design question: the op stays an op.

## Acceptance

Each check is a case in `tooling/speckit/test/verdict.test.mjs` that runs `verdict.sh 1` on a fixture repository.
Checks 1 to 3 fail on the base (red) and pass after the fix; checks 4 to 8 are controls that pass on both and pin
that the narrowing does not let a real review round escape.

1. **Edited fix note.** A phase whose `round-1-fixes.md` (and a second evidence file, `round-1-equivalence.md`) is
   committed after round 1 and then edited in a later commit stays `approved`, `ok: true`, with no problem.
2. **Deleted fix note.** A phase whose committed `round-1-fixes.md` is deleted in a later commit stays `approved`,
   `ok: true`.
3. **Uncommitted fix note.** A phase with an uncommitted change to a committed `round-1-fixes.md` and an untracked
   `round-2-fixes.md` stays `approved`, `ok: true`.
4. **Edited review round.** A later commit that edits `round-1.md` makes the verdict `invalid`, with a problem
   containing `changed a committed review file of phase 1`.
5. **Deleted review round.** A later commit that deletes `round-1.md` makes the verdict `invalid`, with a problem
   containing `deleted a review file of phase 1`.
6. **Uncommitted review round.** An uncommitted change to `round-1.md` makes the verdict `invalid`, with a problem
   containing `uncommitted change to a review file`.
7. **Two-digit round.** In a phase with rounds 1 to 10, a later commit that edits `round-10.md` is still reported
   (`changed a committed review file of phase 1`), so the narrowing covers rounds of more than one digit.
8. **Landing redaction.** A later commit with the subject `chore(landing): redact ...` that edits `round-1.md` leaves
   the verdict `approved`, `ok: true`.

Also, on the green commit: `node tooling/speckit/bin/sync-check.mjs` passes and the two `common.sh` copies are
byte-identical; `pnpm test:scripts` and `pnpm hygiene` pass.

## Constitution principles touched

- **VIII. Test-first, evidence-based acceptance.** The red commit holds only `tooling/speckit/test/verdict.test.mjs`
  (a test path in `story-config.yml`), and checks 1 to 3 fail on it for the reason named. No exemption is needed.
- **IX. Independent review; the operator decides.** The integrity check is how the scripts catch a review that was
  changed or deleted after its commit. The op narrows only which files count as reviews; the controls (checks 4 to
  8) and the `security` lens make sure no review round can now change or disappear unreported.
- **VII. Public-repository hygiene.** Fixtures are built in temporary directories that the test removes; no absolute
  path is written into the repository; evidence is redacted with `tooling/speckit/bin/redact-sandbox-paths.sh`.
- **X. Signed-off, conventional commits.** Every commit is `-s`; history is not rewritten.
- Quality gates: the governance tooling passes `sync-check.mjs` and its tests. No gate is removed or weakened.
- Not touched: I to VI.
