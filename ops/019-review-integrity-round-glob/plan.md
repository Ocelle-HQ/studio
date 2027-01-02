# Plan: story_review_integrity counts only review rounds, not round-N-fixes.md

**Op**: [op.md](op.md) | **Spec**: [spec.md](spec.md) | **Class**: bug-fix | **Semver**: none |
**Areas**: security, ci-perf

## Summary

Add verdict cases for fix notes and review rounds to `tooling/speckit/test/verdict.test.mjs` and commit them alone
(red: the three fix-note cases fail). Then restrict the delete, modify and uncommitted-change checks of
`story_review_integrity` to `round-<digits>.md` in both copies of `common.sh` (green).

## Files to change

| Path | Change |
|---|---|
| `tooling/speckit/test/verdict.test.mjs` | Red commit: a fixture helper for later history and the cases of spec scenarios 1 to 8. The two existing tests are unchanged. |
| `tooling/speckit/extensions/story/scripts/common.sh` | Green commit: `story_review_integrity` only. |
| `.specify/extensions/story/scripts/common.sh` | Green commit: the same change, byte-identical to the source copy. |
| `ops/019-review-integrity-round-glob/evidence/verdict.md` | New: the green-commit runs (redacted). |

Not changed: `verdict.sh`, `units.sh`, `accept.sh`, `story_latest_round`, `story_same_code`, `scope-check.sh`, any
other rule or test. Phase evidence the story scripts write under `ops/019-review-integrity-round-glob/reviews/phase-1/`
is added by those scripts.

## Approach

### The tests (`tooling/speckit/test/verdict.test.mjs`)

Keep the file's style and its `fixture(reviewer)` helper. Extend the header comment by one sentence naming op 019 and
#241. Add:

- A helper `commitAll(d, message)` (`git add -A` then `git commit -q -m message`) and small helpers to edit
  (`write` with new text) and delete (`rmSync`) a file under `PHASE_DIR`.
- A helper that adds review rounds 2 to `n` to a fixture (needed for scenario 7), each a copy of round 1 with its
  `round` field set, and a `head` that is still the reviewed commit, committed as `docs(review): phase 1 rounds 2-n`.
  Only the latest round is parsed by `verdict.sh`; the gap check needs only that each file exists. The scenario 7
  assertion is on the integrity problem, not on `ok`.
- One `test(...)` per spec scenario, each on a fresh `fixture('reviewer-renata')`, named after the scenario (for
  example `op 019 s1: editing round-1-fixes.md after its commit leaves the phase approved`):
  - s1: commit `round-1-fixes.md` and `round-1-equivalence.md`, then edit both in a second commit. Expect exit 0,
    `ok: true`, `verdict: approved`, `problems` empty.
  - s2: commit `round-1-fixes.md`, then delete it in a second commit. Same expectation.
  - s3: commit `round-1-fixes.md`, then edit it without committing and write an untracked `round-2-fixes.md`. Same
    expectation.
  - s4, s5, s6: edit (committed), delete (committed) and edit (uncommitted) `round-1.md`. Expect exit 1, `ok: false`,
    `verdict: invalid`, and a problem containing the message of spec scenarios 4 to 6.
  - s7: rounds 1 to 10, then a commit that edits `round-10.md`. Expect a problem containing
    `changed a committed review file of phase 1`.
  - s8: a commit with subject `chore(landing): redact sandbox paths` that edits `round-1.md`. Expect exit 0,
    `ok: true`, `verdict: approved`.
  Each assertion message includes `JSON.stringify(r.out?.problems)` and `r.stderr`, as the existing control does.

Fixture git identity stays as the existing helper sets it (inside the temporary fixture repository only). No absolute
path is written to the repository.

### The fix (`story_review_integrity`, both copies)

Keep the function's structure, messages and the `chore(landing): redact` exception. Change only which files count:
a path counts when its base name matches `^round-[0-9]+\.md$`, under `$dir`.

Git pathspec globs cannot say "one or more digits", so either:
- (recommended) keep the wide pathspecs to select candidate commits and lines, and filter by the regex: for the delete
  and modify paths, `git log --format=... --name-only --diff-filter=D|M -- ":(glob)$dir/round-*.md"` and report a
  commit only when one of its listed names matches; for the uncommitted path, report a `git status --porcelain` line
  only when its path matches; or
- list digit-width pathspecs as `scope-check.sh` does, provided the widths cover at least rounds 1 to 99 and the
  comment says so.

Update the function's comment to say that review files are `round-<digits>.md` and that fix notes and other
`round-<digits>-*` evidence are not checked. Then copy the source file over the installed copy (or apply the identical
edit) so the two are byte-identical.

## Test approach (red first)

1. **Red (T001, T002).** Commit `tooling/speckit/test/verdict.test.mjs` alone:
   `test(op-019): pin review integrity to review rounds, not fix notes`, signed off. Run
   `.specify/extensions/story/scripts/red.sh 1 phase`; expected `tests_only: true`, `red: true`, `recorded: true`.
   `red-phase.log` must show the s1, s2 and s3 cases failing (each with a problem naming `round-1-fixes.md`'s commit
   or the uncommitted line) and s4 to s8 and the two existing tests passing. If any control fails, the test is wrong:
   fix it and amend the red commit.
2. **Green (T003).** Commit the two `common.sh` changes together:
   `fix(op-019): story_review_integrity checks only round-<digits>.md`, signed off.
3. **Evidence (T004).** On the green commit, run and record (redacted, with the red and green SHAs):
   `node --test tooling/speckit/test/verdict.test.mjs`; `cmp` of the two `common.sh` copies;
   `node tooling/speckit/bin/sync-check.mjs`; `pnpm test:scripts`; `pnpm hygiene`. A failing run is recorded as
   failing and reported to the orchestrator; no test, timeout or other rule is changed to make it pass.

## Constitution Check

| Principle | Check |
|---|---|
| I to VI | Not touched: no app, host, contract, UI, design-system or naming change. |
| VII. Public-repository hygiene | Fixtures live in temporary directories removed by the test; evidence is redacted with `tooling/speckit/bin/redact-sandbox-paths.sh`; `pnpm hygiene` passes. |
| VIII. Test-first, evidence-based acceptance | The red commit is the test file alone (a `tooling/speckit/test/**` test path) and fails for the named reason; the green follows; results recorded on named commits. |
| IX. Independent review | Phase review by reviewer-renata with lenses security and ci-perf. The integrity rule still reports every change, deletion and uncommitted change of a review round (controls s4 to s8). |
| X. Signed-off, conventional commits | `test(op-019): ...`, `fix(op-019): ...`, `docs(op-019): ...`, each with `-s`; no history rewrite beyond amending the unpushed red commit as `red.sh` allows. |
| Quality gates | `sync-check.mjs` and the governance tests pass; no gate removed or weakened. |

No new public surface and no open design decision: the op stays an op.
