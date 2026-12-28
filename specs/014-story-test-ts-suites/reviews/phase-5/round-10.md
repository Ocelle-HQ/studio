---
phase: 5
round: 10
reviewer: reviewer-renata
verdict: changes_requested
base: 9ea1bf18f11d98a36ea6a6a481248762b3fc66d0
head: 0361399b6076299f44f4c7503e9552d4283adccd
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene, rust-host, lit]
---

# Phase 5 review, round 10

This round reviews the fixes for the two operator rounds at landing: round 8 (OP-01, OP-02, OP-03; fix note
`round-8-fixes.md`) and round 9 (OP-04; fix note `round-9-fixes.md`). The change class is `governance-security`.
`review-plan.mjs phase 5` gives the lenses security, ci-perf, docs-hygiene, rust-host and lit. As in rounds 5 and 7,
the two stack lenses come only from main's files that the main merges brought into the phase range. None of the
round 8 or round 9 commits touches either stack. Architect Andy does not apply (`architecture-check.sh required`
prints `{"applicable":false}`), so there is no receipt to bind.

The commits since round 7 that are not on main are `fa960b3` (fix-8 red, tests only), `3ee6676` and `d84acff` (fixes),
`1e62c37` (fix note and `red-fix-8.log`), `b40748f` (round 9 operator record), `a247c7a` (fix-9 red, tests only),
`d85dcf1` (fix), `4c6e631` (fix note and `red-fix-9.log`) and `0361399` (tdd-check evidence). There are also the
operator records `7597c12` and `b40748f` and the main merge `a1dd3c7`. Outside `reviews/`, `git diff a1dd3c7 0361399`
changes only `tooling/speckit/bin/story-suites.mjs`, `tooling/speckit/test/story-suites.test.mjs` and
`tooling/speckit/test/story-test-exit.test.mjs`. No manifest, lockfile, Rust file or Lit file changed.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R10-01 | blocking | red-first | ci-perf | reviews/phase-5/tdd-check.json; check-final-tests-on-base.log | `tdd-check.json` (head `4c6e631`, committed in `0361399`) reports `fail`. HEAD exits 0. Each red commit exits 1: phase `86b6274`, fix-4 `521664e`, fix-6 `14b7d27`, fix-8 `fa960b3` and fix-9 `a247c7a`. The final tests on base exit 2 (counted 2), and the reason string is the same as in rounds 5 and 7, word for word. This is the main-merge base artifact of R5-01/R7-01 (see "Base failure" below). The rule behind the problem is binding, so this round cannot approve. `operator-accepted.md` records acceptances at round 5 (`96075f9`) and round 7 (`9b18837`). Each acceptance names its own round (`accepted_round: 7`), and round 7 said the acceptance does not carry over automatically. No written acceptance exists for round 10. | **Operator decision**, as at R5-01 and R7-01: accept phase 5 at this round through `accept.sh`, or direct a tooling change outside phase 5's scope. The round 8 and 9 fixes need no code change. |
| R10-02 | note | other | ci-perf | reviews/phase-5/tdd-check.json | `tdd-check.json` has `head` `4c6e631`, and HEAD is `0361399`. I did not run `tdd-check.sh` again. `git diff --stat 4c6e631 0361399` shows only the `check-*.log` files and `tdd-check.json` under `reviews/phase-5/`. `git rev-parse <c>:tooling/speckit` is `ec8b915…` at both commits. So the code and tests are identical, and the result holds for this candidate. A new run takes more than an hour (five red lanes, base and head) and could not change the verdict, which R10-01 already makes `changes_requested`. | None. |
| R10-03 | note | other | security | (CI, not in the repository) | The CI facts below come from the orchestrator session, and I could not check them here: on `1e62c37` eslint passed and SonarCloud failed on S4036; on `4c6e631` the SonarCloud gate and eslint passed, 23 of 26 checks were green, and `Gate: proof (hygiene)` was cancelled at its 10-minute timeout after it logged "hygiene proven" (tracked as #164). `4c6e631` and HEAD have the same code. Locally, `pnpm lint` and `npm run -s hygiene` pass on HEAD (see "Checks run"). I could not query the other two non-green checks. | None for this phase. The operator confirms the PR checks before merging. |

## Base failure

- **Same problem and reason.** Round 7's `tdd-check.json` (at `ed32ff0`) and this one have the same
  `final_tests_on_base_exit` (2), `final_tests_on_base_counted` (2), `final_tests_on_base_reason` and problem
  (`no scaffold.sha …; node: scripts/stylelint-exceptions.test.mjs: signals missing-package, not module-not-found alone`).
- **Same exit-2 files.** I sorted and diffed the `story-test: … exit N` lines of round 7's base log
  (`git show ed32ff0:…/check-final-tests-on-base.log`) against the current log. Each has 96 lines. The four exit-2 files
  have not changed: `stylelint-exceptions` (missing packages), `landing-record` (ERR_MODULE_NOT_FOUND),
  `profile-scorecard` and `sync-check` (SyntaxError).
- **Three files differ, all from main.** `scripts/hygiene/security-age-exception.test.mjs`,
  `scripts/supply-chain/workspace.test.mjs` and `tooling/speckit/test/review-plan.test.mjs` went from exit 0 to exit 1
  (assertion failures) on base. All three changed in the main merge `a1dd3c7` (`git diff --stat a1dd3c7^1 a1dd3c7`:
  +130, +471 and +10 lines, from main's `dee076e`, #162). The D3 overlay runs main's newer tests against the old base,
  so these failures are base artifacts, not phase 5 behaviour. They are exit 1, so they do not change the count.

## Contract fidelity

**OP-03** (`tooling/speckit/bin/story-suites.mjs:438-441`, `3ee6676`): the regex `/\/+$/` is replaced by an index that
walks back over trailing `/`, followed by one `slice`. I compared the two in a scratch script (nothing committed).
Over fixed cases (`undefined`, `''`, `'/'`, `'///'`, `'a//b//'`, `'/a'`, …) and 20000 random strings over `{a,/}`,
both give the same result, including `undefined` → `undefined` and `'///'` → `''`, which excludes nothing as before.
The new code trims 2,000,000 characters in 1 to 6 ms. The `keep` predicate (`:441`) is unchanged, so the
sibling-prefix rule (`p === feature || p.startsWith(feature + '/')`) holds.

**OP-04** (`story-suites.mjs:16-22,425-426,446-469`, `d85dcf1`):
- `GIT_LOCATIONS` is imported from `route-implementer.mjs:113`, the same source that `landing-record.mjs:22` and
  `profile-scorecard.mjs:34` use. `cli(argv, { gitBin = GIT_LOCATIONS.find(existsSync) ?? null })` passes it to
  `main`. `main` refuses with `git not found in /usr/bin, /usr/local/bin, /opt/homebrew/bin, /bin` and runs
  `execFileSync(gitBin, …)`. No `execFileSync('git', …)` is left in the script.
- The exit contract holds: `contracts/story-suites.md:4` says exit 0, or 2 on a git or usage error. A missing git is
  exit 2 with empty stdout.
- Importing `route-implementer.mjs` has no side effect. Its script guard (`:263`) compares `resolve(argv[1] ?? '')`
  and does not throw.
- The new `invoked()` guard catches a `realpathSync` error, so importing the module under `node -e` with arguments
  no longer throws. `tdd-check.sh:189-191` imports the module under `node -e` with no arguments, so it is not
  affected. The committed `tdd-check.json` at `4c6e631` shows the judge ran: `final_tests_on_base_counted` and
  `reason` come from `moduleRed`.
- Probes on HEAD with `PATH=/nonexistent`: `story-suites.mjs --from 4c6e631 --to 0361399` exits 0 and prints the
  selection. `--feature specs/014-story-test-ts-suites//` over `1e62c37..4c6e631` exits 0. A bad revision exits 2 with
  `story-suites: Command failed: /usr/bin/git rev-parse …`, which is the fixed-location git.
- The test file still builds its fixture repositories with `execFileSync('git', …)`. This is test code, and the fix
  note gives the reason.
- `story-suites.mjs` has no installed copy, and `sync-check.mjs` reports in sync.

**OP-01, OP-02** (`tooling/speckit/test/story-test-exit.test.mjs:393,1011`, `d84acff`): `let result;` and
`let cargo;` replace the `= null` initialisers. In both, the `try` assigns from `JSON.parse` and the `catch` assigns
`null` before any read, so behaviour is unchanged. `pnpm lint` (eslint 10, `@eslint/js` 10.0.1 installed) is clean
on HEAD.

## Test quality

- **fix-8 red `fa960b3`** (tests only, `story-suites.test.mjs` +43) adds three CLI cases:
  - trailing slashes select the same as the plain value;
  - the exclusion drops a deletion inside the feature directory and keeps the sibling `specs/001-xy`, in both
    directions;
  - a 120010-character value with an inner slash run must finish within 3 s and select the same as no `--feature`.

  In `red-fix-8.log` and `check-red-fix-8.log`, only `story-suites.test.mjs` fails (`exit 1 (assertion failures)`),
  and in it only `not ok 55` fails, the linear-time case: `ERR_ASSERTION`, `'SIGTERM' !== null` after 3067 ms. That is
  the missing behaviour. The two regression cases pass before and after, as the fix note says. On HEAD the
  linear-time case takes 162 ms against its 3 s limit, so a timing flake is unlikely.
- **fix-9 red `a247c7a`** (tests only, +51/-2, imports only on the `-` side) adds three cases. They are modelled on
  `landing-record.test.mjs`: a planted `git` that leaves a marker and exits 1.
  - `not ok 61` (a planted git first on PATH must not run) fails because the marker exists. That is the defect itself.
  - `not ok 62` and `not ok 63` fail with ENOENT from the old script guard's `realpathSync(argv[1])` under `node -e`.
    That is the second defect, which the `cli` export needed fixed, and the fix note explains it. Both are assertion
    failures in the parent test (`ERR_ASSERTION`), not a load failure of the test file.

  All assertions are unconditional and check exit code, stdout, the exact stderr and the marker file.
- **No weakening.** `git diff a247c7a..HEAD -- tooling/speckit/test/` is empty. Between `fa960b3` and `a247c7a`, the
  only test change is `d84acff`'s two initialisers, which removes no assertion. No skip, only or todo was added. On
  HEAD all six new cases pass (`ok 1048-1050`, `ok 1056-1058`) inside 1381/1381.
- OP-01 and OP-02 are lint-only and non-behavioural, so they have no red, which is correct.

## Checks run

All checks ran one after another on HEAD `0361399b6076299f44f4c7503e9552d4283adccd`, with a clean tree.

| Command | Candidate SHA | Result |
|---------|---------------|--------|
| `pnpm lint` (`eslint . --max-warnings 0`) | 0361399 | pass, exit 0. `@eslint/js` 10.0.1 installed. One pnpm engine warning (node 22.23.5 vs 22.22.2), which is not a lint finding |
| `npm run -s test:scripts` | 0361399 | pass, exit 0: 1381 tests, 1381 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo |
| `npm run -s hygiene` | 0361399 | pass, exit 0: "hygiene: 0 finding(s)" |
| `node tooling/speckit/bin/sync-check.mjs` | 0361399 | pass, exit 0: in sync |
| `.specify/extensions/story/scripts/tdd-check.sh 5` | 4c6e631 (code identical to 0361399) | fail (R10-01), taken from the committed `tdd-check.json`. I did not run it again (R10-02) |
| `architecture-check.sh required` | 0361399 | `{"applicable":false}` |
| Rust (`cargo fmt --check`, `clippy`, `cargo test`) | none | not run. No Rust file changed since round 7 outside main's merge |
| CI (SonarCloud, eslint gate, proof gates) | 1e62c37, 4c6e631 | not run by me. Reported by the orchestrator, not verified here (R10-03) |
| `.specify/extensions/story/scripts/verdict.sh 5` | none | not run on this round. The orchestrator asked for this file uncommitted, and `verdict.sh` judges committed files only |

## Earlier findings

- **OP-01** (round 8): resolved. `story-test-exit.test.mjs:393` is `let result;`, and the catch path assigns
  `null`. `pnpm lint` is clean. Lint-only, so no red, which is correct.
- **OP-02** (round 8): resolved. `story-test-exit.test.mjs:1011` is `let cargo;`, with the same pattern. Lint is
  clean.
- **OP-03** (round 8): resolved. `story-suites.mjs:438-440` uses an index trim, and the results match the regex for
  every value probed. The red is `fix-8 fa960b3` (exit 1, right reason), and it passes on HEAD. The orchestrator
  reports that the SonarCloud S8786 issue no longer drives the gate (R10-03).
- **OP-04** (round 9): resolved. Git runs from the first existing `GIT_LOCATIONS` entry, missing git is refused with
  exit 2, and `cli(argv, { gitBin })` can be injected. The red is `fix-9 a247c7a` (exit 1, three assertion failures
  for the stated reasons), and it passes on HEAD. The orchestrator reports the SonarCloud gate passing on `4c6e631`
  (R10-03).
- **R7-01 / R5-01** (base artifact): unchanged, carried as R10-01 for an operator decision.
