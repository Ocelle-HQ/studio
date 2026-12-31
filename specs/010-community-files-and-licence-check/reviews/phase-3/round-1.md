---
phase: 3
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 8a34fcb363f31278487caa8979b2243e4e917b9e
head: b68f70279d04cd001606f9565720b00785337a8a
tdd_check: fail
lenses: [security, docs-hygiene, ci-perf]
---

# Phase 3 review, round 1

Tested candidate: `2253ab0` (the phase implementation commit). HEAD `b68f702` differs from it only under
`specs/010-community-files-and-licence-check/`. `git diff --stat 2253ab0..b68f702` shows the phase-3 review logs,
`evidence.md`, `tdd-check.json` and `tasks.md`, so every check below that ran on HEAD ran on the candidate's code.
The committed `tdd-check.json` recorded head `8e1bab2`, not HEAD, so this review ran `tdd-check.sh 3` again at
`b68f702`. Its refreshed outputs are committed with this round.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | specs/010-community-files-and-licence-check/reviews/phase-3/tdd-check.json | `tdd-check.sh 3`, run again by this review at HEAD `b68f702`, reports `fail`: "tests fail at HEAD (exit 1)". The skill makes each listed problem blocking. I checked the cause. The only failures at HEAD are one test each in `scripts/hygiene/cargo-pins.test.mjs` (`not ok 9`), `operator-id.test.mjs` (`not ok 6`) and `rust-toolchain.test.mjs` (`not ok 5`) (`check-head.log`). Each one spawns `scripts/check-hygiene.mjs`, which cannot load `yaml` in the story worktree because that worktree has no npm packages (studio#63; mission 014 has not landed). The same tests fail on base (`final_tests_on_base_exit: 1`). With `yaml` installed in a scratch worktree at `b68f702`, all three files pass, 41 of 41. `story-test.sh` SKIPS this phase's two test files (`community-templates.test.mjs`, `hygiene.test.mjs`), so tdd-check sees neither their red nor their green. This review ran both by hand (Test quality). No failure is caused by this phase. | Land mission 014 (studio#63) and run `tdd-check.sh 3` again until it reports `pass`, or have the operator accept the studio#63 gap for this phase in writing at the phase gate. The implementer has no code to change. |
| R1-02 | note | scripts/check-hygiene.mjs:224 | Security lens, gate-text narrowing (T037). The gate-text list only decides whether a script on `GOVERNANCE_EVIDENCE_SCRIPTS` gets the changed-files-gate check (`rules.mjs:761-766`). Every other `.sh` file is checked whatever the pattern. I compared the old and the new pattern on ten paths. Still matched: `.github/workflows/*.yml` and `*.yaml`, and `.github/actions/**/action.yml` and `action.yaml`. No longer matched: `.github/ISSUE_TEMPLATE/*`, `.github/dependabot.yml` (neither can run a command), and any YAML elsewhere under `.github/`. The one real loss is a composite action outside `.github/actions/`, for example `.github/other/action.yml` called as `uses: ./.github/other`: it was a gate text before and is not now. The existing workflow and action rules already read only `.github/workflows/` and `.github/actions/` (`check-hygiene.mjs:136-142`; spec US4 Independent Test), so `action-pin` was already blind to such a file. No such file exists. The pattern is exactly the one the approved plan names (T037). No existing gate gets weaker for any file the workflow rules read: the hygiene plant set is still caught (gate-proof, Checks run). | None for this phase. If a local action is ever allowed outside `.github/actions/`, widen this pattern and `actionFiles` in the same change. |
| R1-03 | note | specs/010-community-files-and-licence-check/reviews/phase-3/evidence.md:13-15; tasks.md T029 | For the gate: T029 says to stop and ask the operator while `community-templates.test.mjs` or `hygiene.test.mjs` is SKIPPED, and both were. The implementer went on under an operator decision relayed for this phase and recorded it in `evidence.md`. I found no written record of that decision in `approvals.md`. The tasks approval there records "014-first". No test was moved, skipped or weakened (`git diff b069613..HEAD -- scripts/hygiene/*.test.mjs` is empty), and `story-config.yml` is unchanged. | The operator confirms the relayed decision at the phase gate. |
| R1-04 | note | scripts/hygiene/community-templates.mjs:123-127 | A PR prompt is found when any line looks like a Markdown heading whose text starts with the prompt. A heading inside a fenced code block counts too (probe: `## Gates run` inside a fence gave no problem), and so does `## Sign-off not needed`. Neither shape is in the committed template, and the plan asks for a heading-level prompt check only. | None. |
| R1-05 | note | scripts/hygiene/community-templates.mjs:29, :129 | Every mention of "code owner" or CODEOWNERS counts as a claim, a negated one included (probe: "There is no CODEOWNERS file yet." is flagged). This fails closed and matches the spec edge case (CODEOWNERS is studio#4). Accepted. | None. |
| R1-06 | note | scripts/hygiene/community-templates.mjs:1-43, :89; .github/ISSUE_TEMPLATE/config.yml:4 | The other design choices put to this review are accepted. (1) The input `{ forms, config, prTemplate }` takes parsed documents, with an Error for a file that does not parse and `undefined` for a missing one. This is the pure signature of research R4 and T026; reading and parsing stay in the test. (2) A problem is one line, `<path>: <what>`, with untrusted values JSON-escaped to printable ASCII and cut at 40 characters. My probes with ESC sequences, line breaks in an id and in a parse error, and a 100-character id all gave one printable line. (3) The security pointer allows a line break inside "private vulnerability reporting" (`\s+`). That is needed because the committed `bug.yml:10-11` wraps there. (4) `config.yml` uses `.../security/policy`, one of the three routes R4 allows. The route test is an exact set lookup. My probes with a trailing slash, a query, an upper-case host, a leading space and a lower-case owner were all refused, so it fails closed. | None. |

## Contract fidelity

- **FR-007 (T030-T034).** Three issue forms (`bug.yml`, `feature.yml`, `epic.yml`) and a `config.yml` with
  `blank_issues_enabled: false` and one contact link (`name`, `url`, `about`) to this repository's `/security/policy`.
  `bug.yml:6-11` opens with a markdown item that sends vulnerability reports to `SECURITY.md` and to private
  vulnerability reporting. Every form has the ids `problem`, `evidence`, `acceptance` and `related`, plus its own: bug
  `steps`, `expected`, `actual`; feature `proposal`; epic `goal`, `children`. The PR template has the six prompts as
  `##` headings and no code-owner claim. The templates contain no address and no bare `#N`: issues are asked for as
  full `https://github.com/Ocelle-HQ/studio/issues/NUMBER` URLs, as the contract's Format notes require.
- **FR-011, research R4, contracts/community-files.md (T035).** `templateProblems` implements every rule class R4
  lists:
  - top-level `name`, `description` and `body`, and only the allowed top-level keys (`:21`, `:96-100`);
  - the five known `type` values (`:22`, `:61`);
  - a string `attributes.label` on every non-markdown item (`:68-70`);
  - unique ids matching `^[A-Za-z0-9_-]+$` (`:23`, `:62-64`, `:73`), and unique labels (`:74`);
  - at least one input item (`:75`), and the required fields matched by id on non-markdown items only (`:77-78`);
  - the bug security pointer as the first item (`:79-90`);
  - the `config.yml` rules, with the security route as an exact match against the three allowed URLs (`:26`,
    `:104-119`);
  - the six PR prompts and the code-owner claim (`:121-131`).

  Producer and consumer agree: the test builds exactly the input shape the module documents. A missing or unparsable
  file stops the checks of that file with one problem; it is not silently dropped.
- **T036.** `index.js` imports `community-templates.test.mjs`, so `pnpm test:scripts` runs it (828 tests).
- **T037.** See R1-02. The pattern is exactly `^\.github\/(?:workflows|actions)\/.*\.ya?ml$`, and nothing else in
  `check-hygiene.mjs` changed.
- **SC-002.** All community-profile paths exist in the tree. The live profile is post-merge evidence for the operator.
- **SC-004.** The template test passes on the real files and fails on each variant (71 of 71 red at `b069613`, 71
  of 71 green at the candidate).
- **Analysis T3.** Fixed. `evidence.md:59-71` lists the `index.js` import failure as an expected red in both
  `entry-points.test.mjs` and `hygiene.test.mjs`. I saw it fail at the red commit (`not ok 69`) and pass at the
  candidate.
- **Tasks.** T025-T038 are all ticked and their work is present. Nothing outside the phase's Touches list changed,
  apart from the story's own review files.
- **Constitution and lenses.**
  - Security: no secrets or credentials; the security route stays inside this repository; the gate narrowing is
    analysed in R1-02.
  - Docs-hygiene: no sandbox paths, private hosts, addresses or bare legacy issue numbers in the new files; the
    hygiene run reports 0 findings.
  - CI-perf: there is no new CI job. The template test is in-process and adds about 70 fast cases to
    `test:scripts`. The narrowed pattern reads fewer files per hygiene run. Gate-proof shows every hygiene plant still
    fails, so a skipped or weakened gate is not counted as success.

## Test quality

- **Red for the right reason.** I ran both files by hand at the red commit `b069613`, in a scratch worktree with
  `pnpm install --frozen-lockfile --offline`:
  - `node --test scripts/hygiene/community-templates.test.mjs`: exit 1, 71 tests, 0 pass, 71 fail. All 71 failures
    are `ERR_ASSERTION`/`testCodeFailure`, with no `ERR_MODULE_NOT_FOUND` and no `SyntaxError`. The module is loaded
    so that its absence becomes an assertion failure (`:14-17`).
  - `node --test scripts/hygiene/hygiene.test.mjs`: exit 1, 88 tests, 86 pass, 2 fail. `not ok 69` is the `index.js`
    import (T3). `not ok 85` is the new gate-text case, which fails on missing behaviour.
- **Scaffold.** `bb29983` adds only `community-templates.mjs` with a `templateProblems` that returns `[]`, and no test
  file. The final tests fail against it (`final_tests_on_scaffold_exit: 1`), and my manual red run shows assertion
  failures against the same stub.
- **No weakening after red.** `git diff b069613..HEAD -- scripts/hygiene/community-templates.test.mjs
  scripts/hygiene/hygiene.test.mjs` is empty.
- **Assertions.** Every case asserts observable output, and none is conditional, skipped or `only`.
  - `expectProblem` first asserts that the unmutated set gives no problem. It then asserts that the mutation gives at
    least one problem, that every problem names the mutated file on one line, and that one problem matches the exact
    expected text.
  - The real-files case asserts that the files exist, parse and give `[]`.
  - The new `hygiene.test.mjs` case is end to end: an issue form and `config.yml` naming a listed evidence script
    produce no changed-files-gate finding, while the same script named in a workflow and in a composite action is
    flagged.
- **Coverage of the story.** US4 scenario 3 is covered in full: a form that does not parse, a form missing `name`,
  `description` or `body`, a form missing each scenario-1 field, a `config.yml` without the `SECURITY.md` link, and a
  PR template missing each prompt. Each R4 rule class has at least one case, with valid and invalid boundary cases for
  the security route.

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 3` (story worktree, no packages) | `b68f702` (code = `2253ab0`) | `fail`: tests fail at HEAD (exit 1), studio#63 only (R1-01); red commit exit 1; final tests on base exit 1, on scaffold exit 1 |
| `node --test scripts/hygiene/community-templates.test.mjs` (scratch worktree, `yaml` installed offline) | `b069613` (red) | exit 1, 71/71 fail, all assertion failures |
| `node --test scripts/hygiene/hygiene.test.mjs` (same) | `b069613` (red) | exit 1, 86 pass, 2 fail (T3 import, gate-text case) |
| `node --test scripts/hygiene/community-templates.test.mjs` (same) | `b68f702` (code = `2253ab0`) | exit 0, 71/71 pass |
| `node --test scripts/hygiene/hygiene.test.mjs` (same) | `b68f702` | exit 0, 88/88 pass |
| `node --test` on `cargo-pins`, `rust-toolchain`, `operator-id` test files (same) | `b68f702` | exit 0, 41/41 pass |
| `pnpm hygiene` | `b68f702` | exit 0, `hygiene: 0 finding(s)`, sync-check in sync |
| `pnpm test:scripts` | `b68f702` | exit 0, 828/828 pass |
| `pnpm test:terminology` | `b68f702` | exit 0, 13/13 pass |
| `node scripts/gate-proof.mjs local --only hygiene` | `b68f702` | exit 0, `coverage ok`, `hygiene ok (planted exit 1, 247307 ms)`, scratch worktree clean afterwards |
| Boundary probes of `templateProblems` and of the old vs new gate-text pattern (scratch script outside the repository, not committed) | `b68f702` | as recorded in R1-02, R1-04, R1-05, R1-06 |
| Rust checks (`cargo fmt`, `clippy`, `cargo test`) | n/a | not run separately: the phase changes no Rust code; `story-test.sh` inside tdd-check reports `cargo: pass` |

## Earlier findings

None: this is round 1.
