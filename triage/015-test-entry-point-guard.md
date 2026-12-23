---
triage: 015
issues: [97]
decision: op
class: bounded-op
areas: [security, ci-perf]
target: "-"
in_scope: [97]
out_of_scope: [63, 90, 94]
semver: none
spec_prompt: "Make pnpm test:scripts run every *.test.mjs in its directory entry points: import operator-id.test.mjs and gitattributes.test.mjs from scripts/hygiene/index.js, and add a guard test that fails when a *.test.mjs in any directory entry point named in test:scripts (scripts/hygiene, scripts/gate-proof, scripts/vendor) is not imported by that directory's index.js, test-first, as one op of class bounded-op (#97; directory scope widened and class set to bounded-op by the operator, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck; triage 015)"
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-21T23:47:05Z
---
# Triage 015: Directory test entry points must import every test file

## Issues read

**#97** (open, no labels, no comments, no sub-issues or linked pull requests). `pnpm test:scripts` runs
`node --test scripts/hygiene scripts/gate-proof scripts/vendor ...`. On Node 22 a directory argument loads the
directory's `index.js`, so only the test files that `index.js` imports run. On main, `scripts/hygiene/index.js` does
not import `operator-id.test.mjs` (added by #93, op 011) or `gitattributes.test.mjs` (in the tree since the import of
the code base). Neither runs in `test:scripts`, and so neither runs in CI (`.github/workflows/ci.yml` runs
`pnpm hygiene && pnpm test:scripts && pnpm test:terminology`). Found by the review of #66, round 5. The issue asks for
the two imports, a guard test against the same gap recurring, and a check of the other directory entry points.

**Operator scope note**, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck: the same entry-point check also
covers the other directory entry points in `test:scripts`, `scripts/gate-proof` and `scripts/vendor`. This turns the
issue's third bullet ("check whether") into scope: the guard covers all three directories.

Checked on this branch (base `ed2db7f`):

- `scripts/hygiene/`: 7 test files, `index.js` imports 5. Missing: `operator-id.test.mjs`, `gitattributes.test.mjs`.
  `node --test scripts/hygiene` reports 149 tests; `node --test scripts/hygiene/*.test.mjs` reports 165.
- `scripts/gate-proof/`: 2 test files (`gate-proof.test.mjs`, `locked-fetch.test.mjs`), both imported. No gap today.
  This `index.js` imports without `void`, unlike the other two; harmless, but a guard that parses imports must accept
  both forms.
- `scripts/vendor/`: 2 test files (`integrity.test.mjs`, `ocelle.test.mjs`), both imported. No gap today.
- Run directly, both orphaned files pass on main (`operator-id.test.mjs` 14 of 14, `gitattributes.test.mjs` 2 of 2),
  so wiring them in should not turn CI red. See the flakiness risk below.

Read while triaging: `package.json` (`test:scripts`, `test:contract`, `test:scripts:dormant`), the three `index.js`
files, `.github/workflows/ci.yml` (the hygiene job step), `tooling/speckit/bin/story-test.sh` (runs every tracked
`*.test.mjs` one file at a time, so tdd-check does see the orphaned files), `tooling/speckit/governance/classes.json`,
`specs/011-hygiene-operator-id-exception/`, `triage/011-hygiene-operator-id-exception.md`,
`.specify/memory/constitution.md` (VII, VIII, IX, X, Quality gates).

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #93 | merged PR | origin | Op 011 added `scripts/hygiene/operator-id.test.mjs` without wiring it into `index.js`; its evidence ran the file directly. |
| #66 | open PR | origin | Its review, round 5, found the gap. Not otherwise related. |
| #42 | merged PR | origin | Added the directory entry points and the hygiene suite layout. |
| `specs/011-hygiene-operator-id-exception` | mission | not a fold target | Landed (#93). Its acceptance claimed the tests run; this record does not reopen it, it makes the tests run. |
| #94 | open issue | related, out of scope | Adds more reference-form tests to `operator-id.test.mjs`; those only gate merges once this lands. Separate work. |
| #63 | open issue | related, out of scope | tdd-check worktrees skip Node tests and fail two hygiene tests on an unchanged base. Same suite, different runner (`story-test.sh`); not folded. |
| #90 | open issue | unrelated | Narrows `node --test` permission allows; touches `.claude/settings.json`, not the entry points. |
| `test:contract` | script | out of scope | Uses a shell glob (`scripts/contract/*.test.mjs`), not a directory entry point, so it has no `index.js` gap. |
| `test:scripts:dormant`, top-level `scripts/*.test.mjs`, `tooling/speckit/test/*.test.mjs` | scripts | out of scope | Named file by file in `package.json`, not through a directory entry point. Whether every top-level test file is listed is a separate question (op-setup question 3). |
| `triage/`, `specs/`, `ops/` | records | none | No spec, op or earlier triage covers this, so there is nothing to fold into. |

## Decision and class

**op, class `bounded-op`.** Operator decision, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, at the
triage gate. The first proposal of this record was a `governance-security` mission, because the change touches
`scripts/hygiene/**` and changes which tests the hygiene CI job runs. The operator chose the lighter reading: one
bounded change to test wiring and CI coverage, no product behaviour change, no new public surface, and no change to
any hygiene rule, so `bounded-op` fits, and the design questions below are small enough to settle at op setup. The branch
name `op-015-...` already matches this route.

Routing (`review-plan.mjs plan bounded-op --areas security,ci-perf`): triage, operator gate, op setup by planner-pim,
operator gate on the op, one implement phase by implementer-ivan, `tdd-check.sh`, phase review by reviewer-renata with
the lenses security and ci-perf, operator gate on the feature. No spec, spec-check, squad or analyze step, and no
landing review. TDD is required (`required-or-justified-exemption`); this op needs no exemption, the guard test is the
red commit.

Areas: `security` (`scripts/hygiene/**`), `ci-perf` (`scripts/gate-proof/**`, and the signal of the hygiene CI job:
a test that never ran must not count as a pass). `scripts/vendor/**` maps to no area. Add `docs-hygiene` only if op
setup decides to document the entry-point rule in `docs/`.

Semver `none`: test wiring and a guard test only, no product or published surface.

The constitution does not change. Its VIII ("a check that did not run is reported as not run, never as a pass") is the
principle this restores.

## Scope

In scope, one pull request to main, test first:

1. **Guard test (red commit).** A test that, for every directory entry point named in `test:scripts`
   (`scripts/hygiene`, `scripts/gate-proof`, `scripts/vendor`), lists the `*.test.mjs` files in that directory and
   fails, naming each missing file, when one is not imported by the directory's `index.js`. On this base it is red for
   exactly `scripts/hygiene/operator-id.test.mjs` and `scripts/hygiene/gitattributes.test.mjs`. It must accept the
   `void import('./x')` and bare `import('./x')` forms, and must itself run from `test:scripts` (so it is imported by
   an entry point or named there). It must also fail on an import of a file that does not exist, so a rename cannot
   leave a dead import.
2. **Fix (green commit).** Import `operator-id.test.mjs` and `gitattributes.test.mjs` from `scripts/hygiene/index.js`.
3. **Evidence.** `pnpm test:scripts` on the green commit, showing the two files' tests in the run and a test count that
   matches running the directories' `*.test.mjs` files directly.

Out of scope: rewriting the entry points to discover tests automatically, unless op setup picks question 1(b);
changes to `test:contract`, `test:scripts:dormant` or file-by-file entries; #94, #63, #90; any change to hygiene rules.

## Risks and open questions

Questions for op setup (planner-pim), to be settled in the op and approved at the op gate; recommendations are
marked, not decided here. If op setup finds that (b) or (c) of question 1 is needed, the change widens beyond one
bounded op and comes back to the operator before it is planned.

1. **Mechanism.**
   - (a) *Recommended:* keep explicit imports in each `index.js` and add the guard test. Smallest change; the explicit
     list stays reviewable, and the guard makes a missing entry loud.
   - (b) Make each `index.js` import every `*.test.mjs` in its directory at load time (`readdirSync`). Removes the gap
     by construction, with no guard needed for completeness; but a stray or work-in-progress file runs silently, and a
     loader bug could load nothing and pass (the guard would then need to check a non-zero count).
   - (c) Replace the directory arguments in `test:scripts` with explicit files or globs and delete the `index.js` files.
     Changes `package.json` and CI wiring more widely.
2. **Where the directory list comes from.**
   - (a) *Recommended:* the guard parses the directory arguments of `test:scripts` in `package.json`, so a new
     directory entry point is covered without editing the guard.
   - (b) A fixed list of the three directories in the guard. Simpler, but a fourth entry point would be missed.
3. **Top-level and tooling test files.** Should the guard also check that every `scripts/*.test.mjs` and
   `tooling/speckit/test/*.test.mjs` is named in `test:scripts` or `test:scripts:dormant`? Today all are, but nothing
   enforces it. *Recommended:* no, keep #97 to directory entry points and open a separate issue if wanted.

Risks:

- *Wired-in tests may be flaky in CI.* While triaging, running several suites at once in this sandbox gave transient
  failures in tests that spawn `check-hygiene.mjs` on a temporary repository (one in `operator-id.test.mjs`, two in
  `hygiene.test.mjs`) and a file-level failure of `scripts/gate-proof`; all passed on rerun, run alone and run
  together. Two of them already run in CI today. The implementer should run `pnpm test:scripts` several times on the
  green commit, and the ci-perf lens should check whether these spawn tests need a longer timeout or less parallelism.
  This may share a cause with #63.
- *The guard parses source text.* A regex over `index.js` can be fooled by comments or other import spellings. The
  op should fix the accepted forms and test the guard against a commented-out import.
- *Merge order with #94.* Whichever lands second runs the other's tests; #94's new tests start gating merges only
  after this lands.
