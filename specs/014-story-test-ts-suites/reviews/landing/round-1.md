---
scope: landing
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 85b82e7a1dd79f7d6c44b6e2609ed17954921c8f
head: 96075f9938a380bfcf320db8e0c84f303e7bd761
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene]
---

# Landing review, round 1

Change under review: the integrated diff `origin/main...HEAD` for PR #150. `origin/main` is at 85b82e7 (#156), which
is also the merge base. HEAD is 96075f9 and `git rev-list HEAD..origin/main` is empty. The branch merged main three
times (b4bbdba, 1c365c7, 1eb1b49), so the candidate carries #52's work (fcf060a: routing, scope-check, verdict,
fold-history, landing records) and #156's work (85b82e7: gate rows, `story_same_code`). The class is
`governance-security`, and the lenses are security, ci-perf and docs-hygiene (`review-plan.mjs current`, which also
reports `landing_review: true`). Architect Andy is not part of this round. This is the single full landing round
(stop rule).

The references were spec.md, plan.md, `contracts/exit-mapping.md`, `contracts/story-suites.md` and data-model.md. I
read the implementation of `story-test.sh`, `story-setup.sh`, `story-suites.mjs`, `story-missing-hook.mjs`,
`story-vitest-reporter.mjs`, the `sync-check.mjs` change and the story extension's `common.sh`, `red.sh` and
`tdd-check.sh`, not only their tests. I then checked every consumer on main of the evidence files these scripts now
write differently (`red-commits`, `tdd-check.json`, `story-config.yml`).

About `tdd_check: fail`. The committed records are: phase 1 `fail` (#62 at HEAD), phase 2 `pass`, phase 3 `pass`,
phase 4 `fail` and phase 5 `fail`. Phases 4 and 5 fail because the base run gave exit 2 and was counted as 2, with no
scaffold. The operator accepted phases 1, 2, 4 and 5 in writing (`reviews/phase-N/operator-accepted.md`). I did
**not** re-run `tdd-check.sh` on 96075f9 (recorded under Checks run). This field reflects the committed records, not a
run of mine.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| L1-01 | blocking | contract-fidelity | security | `tooling/speckit/extensions/story/scripts/red.sh:47` (writes); `tooling/speckit/bin/fold-history.sh:77`, `:184` (reads) | This PR makes `red.sh` write `red-commits` lines with a third field: `<label> <sha> tooling=<tree>`. Plan D1 says old two-field lines "stay valid" because `tdd-check.sh` reads `label sha rest`. But `fold-history.sh`, which runs in `/ocelle-run` step 4 for each phase and in `/ocelle-land`, still reads `while read -r _ s` (line 77) and `while read -r l s` (line 184). So `s` becomes `"<sha> tooling=<tree>"`. `add_keep` fails `rev-parse` and returns 0 without a word. The red commit and its parent are not kept, and the fold squashes them into the next kept commit. `remap` then fails `rev-parse` too and writes the old SHA back unchanged. The fold still prints `"ok":true`, because its self-check only covers commits in `keep`. I reproduced this in a disposable repository (scratchpad only, nothing committed). Base, base.sha commit, red commit, red-commits commit, impl: with a three-field line the result was `commits_after 2`, the red commit was **not** an ancestor of the folded HEAD, and `red-commits` still named the pre-fold SHA. The two-field control kept the red commit and remapped it (`commits_after 4`). `/ocelle-run` step 4.4's `tdd-check.sh N` does not catch this: the old SHA still resolves locally through `refs/studio/prefold/…`. So every future feature's phase fold silently drops its red-first evidence from the branch. Every line this feature recorded since phase 1 fix-1 has the third field. | Make `fold-history.sh` accept the optional third field. Keep the red commit with `read -r _ s _`, and remap with `read -r l s rest` plus `echo "$l $(remap "$s")${rest:+ $rest}"`, so the field survives. Add a `fold-history.test.mjs` case with a `tooling=<tree>` line that asserts the red commit and its parent stay in the folded history and that the line is remapped with its third field kept. Red first: that case fails on 96075f9. Sync the installed copies if they are affected (`sync-check.mjs`). |
| L1-02 | note | red-first | ci-perf | `reviews/phase-{1,4,5}/tdd-check.json` | Three of five phases have a committed `fail`, all operator-accepted. Phase 5 round 5 (R5-01) shows that the base run on the merged history overlays main's suites (`landing-record`, `profile-scorecard`, `sync-check`), which cannot load on the pre-merge base. That gives exit 2 there, so a `tdd-check.sh` re-run on any candidate containing main cannot be clean for these phases. This matches spec 026's landing L1-01. | None for this PR. Do not treat an exit-2 base re-run on the merged candidate as a regression. The fix for L1-01 is a `fold-history.sh` change outside the phases and should have its own red/green evidence as a landing fix. |
| L1-03 | note | other | ci-perf | `triage/014-story-test-ts-suites.md` (frontmatter); `reviews/phase-1/operator-accepted.md` (R2-03); `reviews/phase-5/round-5.md` (R5-02) | Two deferred items are described as follow-ups: the shared `CARGO_TARGET_DIR` stale-binary issue (phase 1 R2-03, "tracked as a separate issue") and pnpm's reinstall before `pnpm exec` during D3 base runs, which makes a base run nondeterministic when the range changes dependency versions (R5-02). The triage record has no `followed_up` entry, and `landing-record.mjs write` copies `followed_up` from there. | At landing, record the issue numbers of these follow-ups in the triage record's `followed_up`, so `landing.json` carries them. |
| L1-04 | note | docs-hygiene | docs-hygiene | `tooling/speckit/bin/story-setup.sh:10` vs `:102-103` | The header's step 2 lists the install command without `--ignore-pnpmfile`. The code (line 103) and `contracts/exit-mapping.md` (Setup, R1-05) pass it. The comment under-describes a security-relevant flag. | Add `--ignore-pnpmfile` to the header's command line. |
| L1-05 | note | contract-fidelity | ci-perf | `tooling/speckit/bin/story-test.sh:283` | The node and contract mapping makes a failing file exit 2 when its output contains `SyntaxError` anywhere, also in an assertion message. Example: a red test that expects `JSON.parse` to throw a `SyntaxError` prints "Missing expected exception (SyntaxError)" while the behaviour is still missing. That red commit then reads as unusable rather than red. This fails closed (never a false pass or a false red) and matches the contract's text-based node row. The repository's own tests work around it by defanging quoted output (`story-test-worktree.test.mjs:54`). | None required. Consider a follow-up that matches only a load-time `SyntaxError` (an uncaught error before any test ran), or document the defang convention for test authors in `docs/development-workflow.md`. |

## Contract fidelity

- **Exit contract (0/1/2).** `story-test.sh` takes the worst suite (`bump`). Every mapping clamps a value other than 0
  or 1 to 2 (lines 346, 534, 847). A mapping that writes no result file is 2. A result file that cannot be written is
  2 (line 861). Before any suite: unknown suite names, `STORY_TEST_NODE_FILES` with a flow variable or without
  `STORY_TEST_ONLY`, a non-empty `UNCOVERED`, an empty flow selection, `STORY_TEST_ONLY` dropping a required suite and
  an empty run set all exit 2 (lines 98-153). An absent root is 2 per suite (lines 519, 828), and so are zero files
  (NODE_MAP `ran === 0`). This matches `exit-mapping.md`.
- **Node and contract.** A hook record with `in_node_modules:false` is always 2. A `true` record is 2 only on a
  non-zero exit (R1-02). The registerHooks-missing marker is 2. A skipped probe is 2. ESM `module_errors` are
  worktree-relative, or null outside the worktree. The hook rethrows every resolution error, so program behaviour is
  unchanged.
- **cargo.** A build error records `build_errors[]` with code, files and targets. Codeless errors without a
  `CARGO_BIN_EXE` match count in `unattributed`. A failed build with no compiler message is `unattributed = 1`. A
  non-zero test run with no `test result: FAILED` is 2. Orphan overlaid tests are 2. If metadata fails while an
  overlay exists, the suite is 2. This matches D12 and amendment 5.
- **mission-shell.** svelte-check: an unresolved-set code, a diagnostic outside `test/**`, no COMPLETED line, a tool
  exit outside {0, 1}, exit 1 with no diagnostic, a count mismatch or an unparsed line is 2. vitest: no report, zero
  tests, a file-level error, a resolution error in a file message or an assertion message, a reporter record that is
  missing or not empty, or a non-zero exit nothing explains is 2. This matches the R1-01, R1-02 and R2-01 operator
  decisions.
- **Flow.** `story_run_tests_at` clears every `STORY_TEST_*` except `STORY_TEST_SUITES`, and clears
  `STORY_MISSING_LOG`, `STORY_MODULE_LOG`, `NODE_OPTIONS` and `NODE_PATH`. It sets `STORY_TOOLING` and
  `STORY_PNPM_VERSION`. The worktree lives on the checkout's device with no `node_modules` ancestor; otherwise the
  result is exit 2. `red.sh` and `tdd-check.sh` refuse a dirty tooling tree (FR-017) and record `tooling_tree`.
  `tdd-check` selects once (base..HEAD), checks that the base result has an entry for every required suite, and applies
  `compileRed`, `moduleRed` and `countBase` only to the raw-2 base run. Any parse failure in the judge counts as 2.
  `story_use_selection` fails closed on a malformed selection.
- **Compatibility with #52 and #156.** `tdd-check.json` keeps `status` and `head`, which `units.sh:78-82` reads with
  `story_same_code` (#156). The new fields carry no `"status"` key, so the greedy `sed` in `units.sh:78` still finds
  the right one. `scope-check.sh`'s anchors, `verdict.sh`, `summary.sh` (line count), `scaffold.sh` (non-empty check)
  and `landing-record.mjs` (`base.sha` and `start.sha` only) do not parse `red-commits` fields.
  `story_config`'s new quote rule leaves the existing quoted values (`test_pathspec`, `knowledge_dir`) unchanged and
  keeps the trailing quote of the new unquoted `test_command` and `setup_command`. The installed copies under
  `.specify/extensions/story/` are byte-identical to the canonical ones (`cmp`), and `sync-check.mjs` agrees. The one
  producer/consumer disagreement is `fold-history.sh` (L1-01).

## Test quality

The new suites (`story-suites.test.mjs`, `story-test-exit.test.mjs`, `story-test-lists.test.mjs` in `test:scripts`;
`story-test-fixtures.test.mjs` and `story-test-worktree.test.mjs` in `test:story-flow`) and the extended
`tdd-check.test.mjs` and `sync-check.test.mjs` contain no `skip`, `only` or `todo` and no conditional early-return
assertions. The helpers' early returns are fixture caching and cleanup only. The fixtures run the real svelte-check,
vitest, cargo and pnpm. `sync-check.test.mjs` now requires every tracked `tooling/speckit/test/*.test.mjs` to be in
`test:scripts` or `test:story-flow`, and `story-test-lists.test.mjs` requires exactly one of them. Gap: no test
exercises `fold-history.sh` with the three-field `red-commits` lines this PR introduces (L1-01). The phase rounds
already reviewed per-phase red evidence, and I did not re-judge it.

Lenses. **Security:** the setup install stays `--offline --frozen-lockfile --ignore-scripts --ignore-pnpmfile`, and
`--trust-lockfile` is the operator-accepted relaxation (exit-mapping R1-01) with CI's age gate before merge. The
setup-overlay paths are checked for absolute and `..` segments. The judge loads only committed tooling. No absolute
home, user or temporary path appears in the changed files (grep over the diff). The contract checker's username rule
now goes through `forbiddenNames` (FR-012): a shared `root` account gives no name, and other names are still flagged,
with tests. Evidence integrity is weakened by L1-01. **ci-perf:** CI's `pnpm hygiene && pnpm test:scripts` gains three
fast suites (`test:scripts` took 90 s here in total). The real-tool suites are kept out of CI in `test:story-flow`
(470 s), as `docs/ci.md` states. No gate counts a skipped run as success. **docs-hygiene:** `docs/development-workflow.md`
and `docs/ci.md` describe the selection, D3 and the FR-016/FR-018 rules accurately. `hygiene` reports 0 findings, so
the 12 private-repo-ref findings that phase 1 R2-02 deferred to landing are resolved. One stale header line (L1-04).

## Checks run

All checks ran on candidate 96075f9938a380bfcf320db8e0c84f303e7bd761 with a clean tree before and after (`git status
--porcelain` empty), one after another:

| Command | Result |
|---|---|
| `npm run -s test:scripts` | pass, exit 0: 1327 tests, 1327 pass, 0 fail, 0 skipped, 0 todo (90 s) |
| `npm run -s test:story-flow` | pass, exit 0: 63 tests, 63 pass, 0 fail, 0 skipped, 0 todo (470 s) |
| `npm run -s hygiene` | pass, exit 0: "hygiene: 0 finding(s)", sync-check in sync |
| `node tooling/speckit/bin/sync-check.mjs` | pass, exit 0: "in sync" |
| `fold-history.sh` reproduction (disposable repository in the scratchpad, two cases) | three-field `red-commits`: red commit dropped from the folded history and SHA not remapped (L1-01); two-field control: kept and remapped |
| `.specify/extensions/story/scripts/tdd-check.sh` for phases 1 to 5 | not run: the merged candidate's base runs cannot be clean (L1-02); `tdd_check` reflects the committed records |
| CI, SonarCloud | not run here; they are read separately |

## Earlier findings

This is landing round 1, so there is no earlier landing round. Phase-level open items: phase 1 R2-02 (hygiene
private-repo-ref findings deferred to landing) is resolved, because `hygiene` gives 0 findings at 96075f9. Phase 1
R2-03 and phase 5 R5-02 are follow-ups (L1-03). Phase 5 R5-01 was operator-accepted (L1-02).
