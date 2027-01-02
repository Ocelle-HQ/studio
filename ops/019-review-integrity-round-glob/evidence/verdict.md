# Evidence: op 019, verdict and sync checks

- Red commit: `e4e8d2bec8bd488e846481ed461130c89716f2bc` (`test(op-019): pin review integrity to review rounds, not
  fix notes`). `red.sh 1 phase`: `tests_only: true`, `red: true`, `recorded: true`, exit code 1. In
  `reviews/phase-1/red-phase.log`, s1, s2 and s3 fail with the fix-note problems (`changed a committed review file`,
  `deleted a review file`, `uncommitted change to a review file: ... round-1-fixes.md` and `?? ... round-2-fixes.md`);
  s4 to s8 and the two existing tests pass.
- Green commit: `0a9b25a6ab69320b3b8573bd1ea4473156628a74` (`fix(op-019): story_review_integrity checks only
  round-<digits>.md`); every run below is on that commit, from the repository root.

| Command | Result |
|---|---|
| `node --test tooling/speckit/test/verdict.test.mjs` | exit 0, 10 tests, 10 pass, 0 fail |
| `cmp tooling/speckit/extensions/story/scripts/common.sh .specify/extensions/story/scripts/common.sh` | exit 0, identical |
| `node tooling/speckit/bin/sync-check.mjs` | exit 0, in sync |
| `pnpm test:scripts` | exit 0, 1639 tests, 1639 pass, 0 fail |
| `pnpm hygiene` | exit 0, `hygiene: 0 finding(s)` |

## `node --test tooling/speckit/test/verdict.test.mjs` (test lines and summary)

```text
ok 1 - control: the same review by reviewer-renata is accepted
ok 2 - US4 s4: a review whose reviewer is an implementer profile is not accepted
ok 3 - op 019 s1: editing round-1-fixes.md and round-1-equivalence.md after their commit leaves the phase approved
ok 4 - op 019 s2: deleting round-1-fixes.md after its commit leaves the phase approved
ok 5 - op 019 s3: an uncommitted round-1-fixes.md and an untracked round-2-fixes.md leave the phase approved
ok 6 - op 019 s4: editing round-1.md after its commit makes the phase invalid
ok 7 - op 019 s5: deleting round-1.md after its commit makes the phase invalid
ok 8 - op 019 s6: an uncommitted change to round-1.md makes the phase invalid
ok 9 - op 019 s7: editing round-10.md after its commit is reported
ok 10 - op 019 s8: the landing redaction may edit round-1.md
# tests 10
# pass 10
# fail 0
```

## `node tooling/speckit/bin/sync-check.mjs`

```text
sync-check: tooling/speckit and the installed .specify/ and .claude/skills copies are in sync
```

## `pnpm hygiene` (tail)

```text
$ node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs
sync-check: tooling/speckit and the installed .specify/ and .claude/skills copies are in sync
hygiene: 0 finding(s)
```

## `pnpm test:scripts` (summary)

```text
# tests 1639
# pass 1639
# fail 0
```
