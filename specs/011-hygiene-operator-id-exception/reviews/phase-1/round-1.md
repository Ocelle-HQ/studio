---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: b1fb604ba2fa0f3a82ba906c267041945b9808fd
head: 2f8edf3b165d83157fd62dc25634a77a6dcbf190
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene]
---

# Phase 1 review, round 1

Change under review: `git diff b1fb604..2f8edf3` (red commit `d692355`, implementation `5ea6e25`, red/green check
evidence `2f8edf3`). As in the spec, "the id" is the string the `private-repo-ref` rule matches as the former private
organisation; this review never spells it out.

The committed `tdd-check.json` (2f8edf3) recorded `head` 5ea6e25, which is not HEAD, so I re-ran
`.specify/extensions/story/scripts/tdd-check.sh 1` at HEAD 2f8edf3. Its refreshed `tdd-check.json` and `check-*.log`
are committed with this review. The result is the same: `status: fail`, problem `tests fail at HEAD (exit 1)`.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | `reviews/phase-1/tdd-check.json`; `reviews/phase-1/check-head.log` | The red/green check fails at HEAD 2f8edf3 (`head_exit: 1`). The cause is the environment, not the phase code. `story_run_tests_at` runs in a fresh worktree with no npm install (`setup_command` only runs `cargo fetch`). So `scripts/hygiene/hygiene.test.mjs` and `scripts/gate-proof/gate-proof.test.mjs`, two of the three test files this phase changes, are `SKIPPED (needs npm install: yaml)`. Every test that starts `scripts/check-hygiene.mjs` gets empty stdout because the script's `await import('yaml')` (`scripts/check-hygiene.mjs:263`) fails: the new `operator-id.test.mjs` test 6 (end to end), and the existing `cargo-pins` test 9 and `rust-toolchain` test 5, which also fail at base. The cargo suite also had one timing failure (`kitty-core` `supervisor::tests::a_child_that_has_exited_beats_a_ready_future`), and the phase changes no Rust. My own runs with dependencies installed are green (see Checks run), but they are not the required check. Per the procedure, `fail` is blocking, and evidence that cannot be obtained is not a pass. | Produce a passing `tdd-check.sh 1` at the candidate. Either have the worktree run install the npm dependencies (for example a `setup_command` that runs the frozen, offline pnpm install) so the yaml-dependent suites run and are not skipped, or get the operator's written acceptance of this evidence gap. Then re-run the check. |
| R1-02 | blocking | `reviews/phase-1/red-phase.log`, `reviews/phase-1/check-red-phase.log` | The recorded red evidence does not show these tests failing for the right reason. (a) `operator-id.test.mjs` test 6 fails at red with `The input did not match ... Input: ''`: the child crashed on the missing `yaml` package, which is a setup error, not missing behaviour. (b) Both `T-RESTORE-DIRS` tests and the two edited `hygiene.test.mjs` tests (plant descriptor, `--list-allowed`) are `SKIPPED` at red. `story-test.sh` itself says a skipped red test is not red. In a disposable worktree at d692355 with dependencies linked, I saw all 11 expected tests fail on assertions for the right reasons: `created` was `[]` instead of the two directories, the descriptor lacked the three patterns, the listing had 1 line instead of 2, and the `--root` scan reported the record file. Scratch runs are not committed evidence, though. | Re-record the red evidence in the environment that fixes R1-01, so that the red logs show these tests running and failing on assertions. Use `red.sh` / `tdd-check.sh` as the procedure allows. Do not rewrite the red commit. |
| R1-03 | note | `scripts/hygiene/rules.mjs:220` | The `human:` test checks the six characters before the match, so any token that ends in `human:` counts as bare. Examples: `nothuman:<id>`, and `github.com/human:<id>` (I probed both: no finding in a record). This fits the spec's "exactly `human:`" (which is about letter case), and neither string names the organisation. Not blocking. | Optional: also require the character before `human:` to be a line start or a listed bare neighbour. |
| R1-04 | note | `scripts/hygiene/rules.mjs:208-223` | As the spec's Edge Cases require, `.` or `:` followed by a non-ASCII letter or by `/` is bare. Probed: `<id>:/x`, `<id>./x` and `<id>.` followed by an accented letter give no finding in a record. This is spec-conformant (FR-004 lists only ASCII letters or digits). It is recorded so the landing review can see the boundary. | None required. |
| R1-05 | note | `scripts/hygiene/rules.mjs:202` | `isOperatorRecord` accepts `..` segments through the third pattern's `(?:[^/]+/)*`. For example, `specs/011-x/reviews/../../README.md` matches. The CLI can never send it such a path: only the repository-scan call at `scripts/check-hygiene.mjs:261` sets `operatorRecords`, and its paths come from `git ls-files -z`. So this is not exploitable today. | None required. If another caller ever sets `operatorRecords`, it must pass git-listed paths only. |
| R1-06 | note | `scripts/contract/*.test.mjs`, `crates/kitty-stub/tests/openapi.rs` | When I ran `story-test.sh` in the main checkout as `root`, other failures appeared. The contract suites fail on the `os-username` rule (`root` in fixtures); they fail the same way at base (64 failures in a base worktree). The `kitty-stub` openapi tests failed once during the full workspace run and passed alone at HEAD and at base. The phase touches none of these files. | None for this phase. |

## Contract fidelity

- **FR-001 / FR-002 / D1 / D2**: `RULE_EXCEPTIONS` (`rules.mjs:183-199`) is frozen at every level and holds the four
  anchored, flagless patterns. Their `.source` equals the FR-002 text, capturing groups included (pinned by T-LIST).
  `ownerHit` (`rules.mjs:307`) relaxes only `PRIVATE_OWNER`, and only when `operatorRecords && isOperatorRecord(file)
  && onlyBareOwner(lineText)` all hold. The repository-name matchers stay outside that clause (FR-005). Every other
  rule in `scanText` is unchanged (FR-006).
- **Scan mode**: only the git-listed repository scan passes `operatorRecords: true` (`check-hygiene.mjs:261`).
  `DEFAULT_STATIC`, `--scan-dir` and `--record` do not. `scanText` turns the option on only for a strict `=== true`,
  so a truthy non-boolean does not enable it. In `--record` mode the repository scan still runs first, as D3 describes,
  and the end-to-end test pins exactly one record-pass line.
- **FR-004, fail closed**: `onlyBareOwner` (`rules.mjs:216-230`) uses a closed set of neighbours before and after the
  match, plus a token check for `://`. Its global matcher is built from `PRIVATE_OWNER.source` (no second copy of the
  id), and `matchAll` clones the regex, so there is no `lastIndex` state between calls. I challenged the boundary with
  my own cases in a scratch script that I did not commit. All of these are findings in a record: ZWSP before, NBSP
  after, a lone `\r` after, `#`, `?`, `<…>`, `ssh://…/<id>`, `<id>:<id>`, and the path `specs/011-x/reviews/.md`.
  Paths given with `./` or backslashes, and other near misses, fail closed. Bare in a record: `x|<id>|y`, `<id>'s`,
  `(<id>)/x` (the neighbour of the match is `)`), and the R1-03 / R1-04 cases. These follow the spec's neighbour
  table. `www.<id>` is not matched by `PRIVATE_OWNER` at all, as before this change (the look-behind excludes `.`).
- **FR-007 / SC-004**: a case-insensitive search of `git diff b1fb604..HEAD` for the id finds 0 occurrences. The
  plants and tests build it from fragments.
- **FR-008**: `--list-allowed` prints two lines: the unchanged path entry, then the rule exception in the D1 format.
  The output does not match the id.
- **FR-009 / D4**: the three plants are appended with the same `gate` and `ciCommand`. In `lib.mjs`,
  `recordMissingDirs` records only ancestors that did not exist before the overlay. Restore sorts a copy deepest first
  and runs `rmdirSync` only on empty directories. `runLeg` declares `created` per plant before `try`, so the directories
  are cleaned up when a generator fails too. Edit overlays record nothing.
- **FR-010 / FR-011 / D5**: `docs/hygiene.md` gives all four patterns, the repository-scan-only scope, the closed
  neighbour list, the reference forms, the rationale (VII and VIII), the sunset and the symlink gap. The `reason`
  string carries the rationale and the sunset. I rendered `docs/hygiene.md` with markdown-it 15.0.2: the
  `private-repo-ref` row has 3 cells and the redaction row has 2 (no raw pipe). The README bullet is updated.
- **FR-013**: no flow script (`decide.sh`, `op-new.sh`, `record-gate.sh`, `accept.sh`) is changed. The only record
  paths touched are this feature's own `tasks.md` and `reviews/phase-1/`.
- **FR-014**: T-LINK pins the `symlink` finding at three record paths. The scanner's file reading is unchanged.
- **Tasks**: T001 to T013 are all ticked, and the work for each is present in d692355 and 5ea6e25.

Lenses:

- **security**: the relaxation is limited by path, by scan mode and by neighbour, with fail-closed defaults. CI scans
  committed files, so the untracked-link gap is local only, as documented. No secret, pin or workflow changes.
- **ci-perf**: three more plants in the hygiene leg. Each one stops at the first failing `pnpm hygiene` in its
  `ciCommand`, so the cost is a few seconds each; the whole local hygiene leg took 89 s. The required check is
  unchanged. The one CI-signal defect is R1-01: suites that need npm packages are skipped in the red/green worktree, so
  this phase's own gate tests never counted there.
- **docs-hygiene**: the docs, README, tests, plants and this review name no private reference, sandbox path or personal
  data. The wording is plain and matches the code.

## Test quality

- No test changed after the red commit: `git diff d692355..5ea6e25 -- '*.test.mjs'` is empty. The plants file changed
  after the red commit, which is the implementation the tests expect.
- The edited existing tests are stricter, not looser. The `--list-allowed` test now expects two lines and checks the
  sources, the scope and the reason. The descriptor test appends three patterns and asserts one `writeFileSync` per
  generator and the `mkdirSync` of its directory. `ALLOW_LIST.length === 1` is unchanged (SC-005).
- Every new test asserts observable rule output (findings, stdout lines, directory state, `git status`) and can fail. I
  found no conditional assertion, skip, only, or swallowed error. Each fixture asserts that it actually carries the id
  (`operator-id.test.mjs:74`). T-PLANT-CONTROL is tied to the committed descriptor, not to hand-written text.
- Coverage: US1 sc. 1-5 (T-ALLOW, multi-row, CRLF, three cases), US2 sc. 1-6 (T-PATH, T-MODE unit and end to end),
  US3 sc. 1-5 (T-REF, governance row, T-OTHER), and US4 sc. 1-3 (T-LIST, listing, plant control). US4 sc. 4 is docs,
  checked above.
- Red reasons: see R1-02. With dependencies present, all 11 expected tests fail on assertions at d692355. The recorded
  logs do not show this for 5 of them.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (fresh worktrees, no npm install) | 2f8edf3 | **fail**: `head_exit 1`, `final_tests_on_base_exit 1`, red exit 1; hygiene and gate-proof tests skipped (R1-01, R1-02) |
| `node --test scripts/hygiene/operator-id.test.mjs scripts/hygiene/hygiene.test.mjs scripts/gate-proof/gate-proof.test.mjs` (main checkout, dependencies installed) | 2f8edf3 | pass, 142/142 |
| `pnpm test:scripts` | 2f8edf3 | pass, 297/297, exit 0 |
| `npm run hygiene` (sync-check and `check-hygiene.mjs`) | 2f8edf3 | pass, `hygiene: 0 finding(s)` |
| `node scripts/check-hygiene.mjs --list-allowed` | 2f8edf3 | 2 lines, no match for the id |
| `node scripts/gate-proof.mjs local --only hygiene` | 2f8edf3 | pass, `hygiene ok (planted exit 1)`, 89 s |
| `bash tooling/speckit/bin/story-test.sh` (main checkout) | 2f8edf3 | exit 1, unrelated to the phase (R1-06): contract suites fail on `os-username` here and at base; one flaky `kitty-stub` run. Phase test files all pass |
| `cargo test -p kitty-stub --test openapi` | 2f8edf3 and b1fb604 | pass, 9/9 on both |
| Red reproduction: the three test files at d692355 with dependencies linked, in a disposable worktree | d692355 | 11 fail on assertions, 131 pass, as plan D3 "Red state" predicts |
| markdown-it render of the `docs/hygiene.md` tables | 2f8edf3 | `private-repo-ref` row 3 cells, redaction row 2 cells |
| `cargo fmt --check`, `cargo clippy` | — | not run: the phase changes no Rust |

## Earlier findings

None. This is round 1.
