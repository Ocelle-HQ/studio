---
scope: landing
round: 2
reviewer: reviewer-renata
verdict: approved
base: d123ac7595d23cbde7030fde62013d961269ecfd
head: 41c5809cd85ae2d419499aee0eeacf650e8e32a7
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Landing review, round 2

Change under review: the landing fold `df0a0ae..41c5809`. `origin/main` is still d123ac7, which is also the merge
base. Round 1 (bc0b12b) approved 5b4c0aa. After that came two documentation commits, the retrospective (472d9a0) and
the run summary (df0a0ae). Then came a fix for the SonarCloud quality gate that failed on df0a0ae: the red test
a8db2e3 and the fix 41c5809. Class `governance-security`; lenses security and docs-hygiene (`review-plan.mjs
current`). Architect Andy does not apply (`architecture-check.sh required` prints `{"applicable":false}`), so no
receipt is bound.

Under the landing stop rule (`/ocelle-land` step 6), this round checks only the fold. A new finding blocks only if it
breaks a requirement and comes with a reproduction. Round 1 had no blocking finding. I judged the three Sonar
reshapes for correctness and behaviour neutrality, and the one behaviour change for failing closed.

`tdd_check: fail` keeps round 1's value. The committed `tdd-check.json` of every phase is unchanged by the fold and
still records `fail`, for the environmental causes the operator accepted per phase. I did not rerun `tdd-check.sh`,
because it writes phase evidence outside the landing scope. For the fold's own behaviour change I checked red and
green by hand (see Test quality).

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| L2-01 | note | tooling/speckit/test/architecture-evidence.test.mjs:397 | The trailing-slash test arrives in the fix commit, not in a red commit. That fits a behaviour-neutral refactor: I ran it against the old regex code (df0a0ae's validator) and it passes, so it pins the old behaviour rather than claiming a change. | None. |

No blocking finding.

## Contract fidelity

- **S1751, history checks (`architecture-evidence.mjs:427-437`).** The old code was
  `for (const c of log('D', 'separate')) { noMerge(c, ...); throw ... }`, followed by the same loop for `'M'`. The new
  code destructures the first entry of each list.
  - `log()` returns a fully built array either way. Each loop body could only run once, because it always throws or
    `noMerge` refuses.
  - So the outcome matches the old code on every path:
    - the newest deletion is judged first, then the newest change;
    - a merge still gives the merge message ("... was deleted|changed by merge commit ..."), otherwise the
      append-only or never-edited refusal follows;
    - `log('M')` still runs only when there is no deletion;
    - the additions loop that follows is untouched.
  - The message templates are byte-identical.
  - Exit codes are unchanged: every one is a `Refusal` through `check`/`throw`, so exit 2 with nothing on stdout.
  - Differential check: I instrumented the suite's `refused()` helper to log exit code, stdout and stderr (with SHAs
    and temporary directory names masked). I then ran `architecture-evidence.test.mjs` once against the df0a0ae
    validator and once against the 41c5809 validator. Both runs refused 70 times, and the two logs are identical. 11
    of those refusals are deletion, change or merge-commit history refusals.
- **S8786, trailing-slash strip (`architecture-evidence.mjs:284-286`).** `String(x ?? '').replace(/\/+$/, '')` has no
  `g` or `m` flag, so it removes exactly the final run of `/`. In JavaScript, `$` without `m` matches only at the end
  of the input, never before a final newline. The loop `while (endsWith('/')) slice(0, -1)` removes the same run.
  - I compared the old and new expressions in a script on 597,885 inputs, with 0 differences. The inputs were:
    - every string of length 0 to 6 over `/`, `a`, `\n`, `\r`, space, `\`, `.` and U+2028;
    - `undefined` and `null`;
    - 100,000 slashes followed by `x`, and `x` followed by 100,000 slashes.
  - The cost is linear in the number of trailing slashes. `FEATURE_RE` then judges the same string, so a feature that
    is only slashes is still refused as `invalid architecture feature path ''`.
- **S9383, rejection handler (`extensions/squad/scripts/evidence.mjs:353-362`).**
  - The fulfilled path is unchanged (`process.exitCode = code`), so judged results keep 0, 1 or 2 as before.
  - The rejected path used to be an unhandled rejection: a stack trace and exit 1, which is indistinguishable from a
    judged "not ok". It now writes `evidence: <first line of the message>` to stderr and sets exit 2, with nothing on
    stdout. That is failing closed, and it matches `architecture-evidence.mjs`'s entry point.
  - Callers:
    - `status.sh`, `spec-status.sh` and `analysis-status.sh` pass the exit code through.
    - `accept.sh` ignores the code (`|| true`) and still refuses on empty stdout ("no squad round to accept").
    - `round.sh` uses `digest`, which only fails for a non-zero exit.
    - No caller tells exit 1 apart from exit 2, so no consumer changes meaning.
- **Installed copy.** `.specify/extensions/squad/scripts/evidence.mjs` is byte-identical to
  `tooling/speckit/extensions/squad/scripts/evidence.mjs` (both are blob 12e34bc in the diff), and `sync-check`
  reports them in sync, which is what `install.sh` renders.
- **Docs commits (472d9a0, df0a0ae).** These were not judged beyond docs hygiene: `npm run hygiene` reports 0 findings,
  and neither commit touches code.

## Test quality

- **Red at a8db2e3, for the right reason.** I ran the new test, "evidence.mjs exits 2 with a one-line error ...", on a
  snapshot of a8db2e3. It failed with `1 !== 2`, and its message shows the unhandled-rejection stack for
  `tooling/speckit/governance/bounds.json is missing`. The failure is the missing behaviour, not the setup.
- **Green at 41c5809.** The same test passes in the full suites below. It asserts the exact exit code, empty stdout
  and the exact one-line stderr.
- The trailing-slash test covers one slash, several slashes, a path of only slashes and a leading slash (L2-01).
- No `skip`, `only` or `todo` was added. No assertion line was removed (the diff of both test files adds lines only).

## Checks run

All on candidate 41c5809cd85ae2d419499aee0eeacf650e8e32a7, clean tree:

| Command | Result |
|---|---|
| `npm run test:scripts` | pass: 703 tests, 0 fail, 0 skipped |
| `node --test tooling/speckit/test/*.test.mjs` | pass: 182 tests, 0 fail |
| `node tooling/speckit/bin/sync-check.mjs` | pass: in sync |
| `npm run hygiene` | pass: exit 0, `hygiene: 0 finding(s)` |
| red test on a snapshot of a8db2e3 | fails as expected: exit 1 instead of 2, unhandled rejection |
| trailing-slash test against the df0a0ae validator | passes (the behaviour is unchanged) |
| refusal differential, df0a0ae vs 41c5809 validator, whole `architecture-evidence.test.mjs` | 70 refusals each, identical code, stdout and stderr |
| slash-strip equivalence script, 597,885 inputs | 0 differences |
| `tooling/speckit/bin/architecture-check.sh required` | `{"applicable":false}` (legacy, bootstrapping) |
| `.specify/extensions/story/scripts/tdd-check.sh` | not run: it writes phase evidence outside the landing scope |
| SonarCloud and CI | not run here: the orchestrator checks them on the pushed head |

## Earlier findings

Round 1 had no blocking finding. Its notes L1-01 to L1-05 are follow-ups, and the fold does not touch them.
