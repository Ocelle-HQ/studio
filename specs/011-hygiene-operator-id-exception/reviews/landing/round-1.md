---
scope: landing
round: 1
reviewer: reviewer-renata
verdict: approved
base: caac27648ceb9e1f8ad0872f3580da1d0d8de905
head: 7c89e8995fbb2b75ea349b991c18c6ca72e3d331
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene]
---

# Landing review, round 1

Change under review: the integrated diff `origin/main...HEAD`, with `origin/main` at caac276 and HEAD at 7c89e89. HEAD
merges caac276 into the branch. Class `governance-security`; lenses security, ci-perf and docs-hygiene. As in the spec,
"the id" is the string the `private-repo-ref` rule matches as the former private organisation. This review never
spells it out.

This is a fresh second opinion. It covers the correctness and fail-closed behaviour of the exception, the contract
compatibility of `scripts/check-hygiene.mjs` and `scripts/gate-proof/lib.mjs`, the three lenses, and test quality.

On `tdd_check: fail`: the committed `reviews/phase-1/tdd-check.json` records `status: fail` at 2f8edf3. The cause is
the environment: the red/green worktrees have no npm install, so the yaml-dependent suites are skipped or crash (phase 1
round 1, R1-01 and R1-02). Those two findings were the only blockers of that round, and the operator accepted the round
in writing (`reviews/phase-1/operator-accepted.md`, 2026-12-21). From 2f8edf3 to 7c89e89 no code, test or plant file
changed; only review evidence, flow records, the run summary and main's `.claude/settings.json` and
`docs/development-workflow.md` changed (`git diff --stat 2f8edf3 7c89e89`). I did not re-run `tdd-check.sh`, because its
output is phase evidence outside the landing scope and it would fail again for the same environmental reason. Instead I
reproduced red and green myself with dependencies present (see Checks run): all 11 expected tests fail on assertions at
the red commit and against the base code, and all pass at HEAD. So this approval rests on the operator's written
acceptance of the tooling gap plus that reproduction. It does not rest on a passing `tdd-check.sh`, which there is not.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| L1-01 | note | `scripts/hygiene/rules.mjs:207-230` (`BARE_BEFORE`, `BARE_AFTER`, `onlyBareOwner`) | The neighbour test looks only at the characters next to the match. So a reference form wrapped in an allowed bare neighbour passes in an allowed record. I probed these in a record with `operatorRecords: true`, and each gave no finding: `"<id>"/x`, `'<id>'/x`, `` `<id>`/x ``, `github.com/"<id>"`, `github.com/(<id>)` and `ghcr.io/(<id>)`. This matches FR-004 and the Edge Cases list as written, which judge only the immediate neighbour, so it breaks no requirement. But a shell line such as `gh repo clone "<id>"/name` names a real `org/name` once the quotes are removed. Every unwrapped form is still caught: `<id>/x`, `/<id>`, URLs, `git@…:<id>/x`, `<id>.host`, `<id>:x`, `org:<id>`, `%2F`, `\/`, `\<id>` and `pkg:github/<id>` are all findings. | None for this landing. Follow-up issue candidate: when the bare neighbour is a quote, backtick or paren, also treat the match as a reference form if a `/` sits directly beyond that neighbour, with tests for the six probes above. |
| L1-02 | note | `scripts/hygiene/rules.mjs:220` | This confirms the earlier R1-03 at HEAD. The `human:` test checks only the six characters before the match, so `xhuman:<id>`, a tab before `human:<id>`, and `github.com/human:<id>` all count as bare. None of these names the organisation as an owner. `HUMAN:<id>` and `Human:<id>` stay findings, so the test still fails closed on letter case. | None required. Optional: require a bare neighbour or the line start before `human:`. |
| L1-03 | note | `docs/hygiene.md` (operator-id exception paragraph, "or `.` or `:` not followed by a letter or digit") | The docs omit "ASCII". FR-004 and the code (`/^[A-Za-z0-9]$/`) mean ASCII letters and digits only, so `<id>.` followed by a non-ASCII letter is bare (earlier R1-04). The docs read as if any letter would make the match a reference form. | Optional wording fix: "not followed by an ASCII letter or digit". |
| L1-04 | note | `scripts/gate-proof/lib.mjs:260-270` (`runLeg`) | This is pre-existing and not introduced here. If `applyPlant` throws after some overlays have been written, `written` stays `[]`, so the `finally` does not restore those files. The new `created` list is filled before each overlay runs, and directories are removed only when empty. So the new code cannot delete such leftovers: it leaves them, as before. No hygiene plant has more than one overlay. | None for this change. |

There are no blocking findings.

## Contract fidelity

- **Scope of the relaxation (FR-001, FR-002, FR-005, FR-006).** `publicRepoLineFindings` (`rules.mjs:300-310`) relaxes
  only `PRIVATE_OWNER`, and only when three conditions all hold: `operatorRecords`, `isOperatorRecord(file)` and
  `onlyBareOwner(lineText)`. The repository-name matchers stay outside that clause, and every other rule in `scanText`
  is unchanged. I probed a record line holding a bare `human:<id>` plus a former repository name, a private host, a
  credential shape or a sandbox path: each still gives its finding, which the tests also pin.
- **Scan mode (FR-002).** `scanText` turns the option on only for `options.operatorRecords === true` (`rules.mjs:447`).
  The only caller that sets it is the git-listed repository scan (`check-hygiene.mjs:261`). The built-output scan, the
  storybook-static scan, `--scan-dir` and `--record` do not. That includes the gate-proof evidence check at
  `scripts/gate-proof/lib.mjs:534`, so gate-proof evidence is held to the full rule. The paths come from
  `git ls-files -co --exclude-standard -z`, so they are repository-relative, use forward slashes, are unquoted and
  never contain `..`. The `..` acceptance of the third pattern (earlier R1-05) cannot be reached.
- **Path patterns.** The four patterns are anchored and flagless (so case-sensitive), and their sources equal the FR-002
  text. My probes: `ops/123-a/reviews/x/y/z.md` and `docs/governance/0-approvals.md` are allowed, as the patterns say.
  `specs/011-x/contracts/a.md` and `README.md` are findings. The test list pins every near miss in the spec (case,
  extension, `./`, depth, `-approvals.md` with an empty stem, `.bak`).
- **Fail closed (FR-004).** `onlyBareOwner` works from closed sets. Any neighbour not in the sets (tab, `*`, `[`, `@`,
  `=`, `\`, `%`, a lone `\r`, NBSP, `#`) makes the match a reference form. A `://` anywhere in the token makes it a
  reference form too. `OWNER_ALL` is built from `PRIVATE_OWNER.source`, so the id has no second copy (FR-007), and
  `matchAll` clones the regex, so no `lastIndex` state carries over between calls. `PRIVATE_OWNER` keeps its
  look-behind `(?<![@\w.-])`, so the `@scope/` npm form stays unmatched, as before.
- **`check-hygiene.mjs` CLI.** The change is additive. `--list-allowed` now prints a second line,
  `rule  patterns  scope  (reason)`, after the unchanged path-entry line. Its layout differs from the path-entry line.
  Nothing in the repository parses this output except the two tests, and the README sentence that said it "prints
  nothing" is updated. Exit codes, the other flags and the finding format are unchanged. The listing does not contain
  the id (checked).
- **`gate-proof/lib.mjs`.** `applyPlant(cwd, plantRoot, plant, created = [])` and
  `restorePlant(cwd, targets, created = [])` gain optional trailing parameters with neutral defaults, so existing calls
  behave as before. `runLeg` is the only caller. `recordMissingDirs` records only ancestors that did not exist, stopping
  at the first one that does, and only for `source` or `generator` overlays. Restore sorts a copy of the list deepest
  first and runs `rmdirSync` only on empty directories, so it cannot remove content it did not create. The
  `git checkout HEAD` path for tracked targets is untouched.
- **FR-008 to FR-011.** The three plants (descriptor indices 18 to 20) share the one `ciCommand` and build the id from
  fragments at run time. `docs/hygiene.md` gives the four patterns, the scan-mode limit, the closed neighbour list, the
  reference forms, the rationale (VII and VIII), the sunset and the untracked-link gap. The `reason` string carries the
  rationale and the sunset.
- **FR-013 / SC-004.** No flow script changed. Using a case-insensitive search of every file the integrated diff
  touches, the id appears only in `approvals.md`, `reviews/phase-1/operator-accepted.md` and
  `triage/011-hygiene-operator-id-exception.md`, which are allowed record paths (`isOperatorRecord` true for each), and
  in `README.md`. In the README it appears only in the existing `@scope/` package names, which are on lines the diff does
  not touch: the README hunk has 0 matches.
- **Integration with main.** The merge brings `.claude/settings.json` and `docs/development-workflow.md` from caac276.
  Neither touches the hygiene rules, the plants or the gate-proof library, and the merged tree passes every check below.

## Lenses

- **security.** The relaxation is limited three ways: by path (four anchored, case-sensitive patterns, markdown only),
  by scan mode (git-listed repository scan only), and by neighbour (a closed list that fails closed). A committed
  symlink at a record path still fails through the `symlink` rule, which a test pins. CI scans committed files, so the
  untracked-link gap is local only, as documented. No workflow, permission, secret, pin or dependency changes. L1-01 is
  the one residual way to write a reference form that passes. It needs deliberate wrapping and is spec-conformant, so it
  is a follow-up, not a landing blocker.
- **ci-perf.** The required checks and their names are unchanged. The hygiene gate-proof leg gains three plants, each
  stopping at the first failing `pnpm hygiene`. The whole local hygiene leg took 88 s at 7c89e89 (earlier round: 89 s).
  The new unit tests add well under a second to `pnpm test:scripts` (2.6 s total). The leg asserts that each plant's
  output contains its expected pattern, so a plant that fails for another reason does not count as success. The skipped
  suites in the red/green worktree are the accepted tooling gap described above. They hide no failure at this
  candidate, because the suites run and pass in full here.
- **docs-hygiene.** The README, `docs/hygiene.md`, the plants, the tests and this review name no private reference,
  sandbox path or personal data, and `pnpm hygiene` reports 0 findings on the merged tree. The wording is plain and
  matches the code, apart from the ASCII nuance in L1-03.

## Test quality

- No test changed after the red commit d692355: `git diff d692355..HEAD -- '*.test.mjs'` is empty.
- Red for the right reason: in a disposable worktree at d692355 with dependencies linked, the three changed test files
  give 11 failures, all `ERR_ASSERTION` / `testCodeFailure`, none a load or setup error. HEAD's test files against the
  base code b1fb604 give the same 11 assertion failures. At 7c89e89 all 142 pass.
- The edited existing tests are stricter. `--list-allowed` now expects exactly two lines and checks the patterns, the
  scope and the reason. The descriptor test appends the three patterns and checks one `writeFileSync` per generator and
  the `mkdirSync` of each plant's directory. `ALLOW_LIST.length === 1` is still asserted.
- Every new test asserts observable output: findings, stdout lines, directory state and `git status --porcelain`. None
  has a conditional assertion, `skip`, `only` or a swallowed error. Each allowed fixture asserts that it really carries
  the id (`operator-id.test.mjs:74`). The plant-control test is tied to the committed descriptor, and it proves the
  path of plant (b) is allowed with only the bare id (US4 sc. 3).
- Coverage: US1 sc. 1-5, US2 sc. 1-6 (including the `--record` end to end), US3 sc. 1-5, US4 sc. 1-3 and FR-014 all have
  tests. US4 sc. 4 is documentation, checked above. The reference-form list covers every form named in FR-004 and the
  Edge Cases. It does not cover the wrapped forms of L1-01, which the spec does not require.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `pnpm test:scripts` | 7c89e89 | pass, 297/297, 0 skipped |
| `node --test tooling/speckit/test/*.test.mjs` | 7c89e89 | pass, 34/34 |
| `npm run hygiene` (sync-check and `check-hygiene.mjs`) | 7c89e89 | pass: sync-check in sync, `hygiene: 0 finding(s)` |
| `node scripts/check-hygiene.mjs --list-allowed` | 7c89e89 | 2 lines, 0 matches for the id |
| `node scripts/gate-proof.mjs local --only hygiene` | 7c89e89 | pass, `hygiene ok (planted exit 1, 87694 ms)`; the working tree was clean afterwards and no `ops/999-*` was left |
| The three changed test files, run in disposable worktrees with dependencies linked | d692355 (red) | 11 fail (all assertion failures), 131 pass, 0 skipped |
| The same, HEAD's test files against the base code | b1fb604 + tests from 7c89e89 | 11 fail (the same tests, all assertion failures), 131 pass |
| The same | 7c89e89 | 142/142 pass |
| A boundary probe of `scanText` with `operatorRecords: true` (48 cases, scratch script, not committed) | 7c89e89 | as described in Findings and Contract fidelity |
| A case-insensitive search for the id in the files of `origin/main...HEAD` | 7c89e89 | only allowed record paths, plus unchanged `@scope/` lines in `README.md` |
| `.specify/extensions/story/scripts/tdd-check.sh 1` | — | not run at 7c89e89: it writes phase evidence outside the landing scope, and it fails in this environment for the accepted reason. The recorded result is `fail` at 2f8edf3, and no code changed since then. |
| CI | — | not run: no CI run exists for this candidate (the PR is not open) |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | — | not run: the change touches no Rust |

## Earlier findings

This is landing round 1. The phase-1 round-1 blockers R1-01 and R1-02 (the red/green worktree has no npm install, so
the yaml-dependent suites are skipped and the red logs are not assertion red) are not fixed in the tooling. The
operator accepted them in writing (`reviews/phase-1/operator-accepted.md`). My reproduction above gives the assertion-red
evidence those logs lack. The phase-1 notes R1-03, R1-04 and R1-05 still hold at HEAD (see L1-02 and L1-03, and
Contract fidelity on `..`).
