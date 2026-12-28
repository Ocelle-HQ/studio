---
phase: 8
round: 2
reviewer: reviewer-renata
verdict: changes_requested
base: f07c75a86a08c60c1b75033f5c36ebdcf0fbf520
head: d389b1f4f193ea2bb8d18fb14ab3e12fdd1c5c18
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 8 review, round 2

Scope: `git diff f07c75a..d389b1f`, with the round-1 fixes in `git diff 75f0c0f..d389b1f`. The candidate is
`d389b1f`. Its code is the code of `778d12e`; `62866ab` adds the fix note and red evidence, and `d389b1f` adds the
red/green evidence. Lenses come from `node tooling/speckit/bin/review-plan.mjs phase 8` (exit 0): class
`governance-security`, areas `security` and `docs-hygiene`, `stack_lenses: []`, `dropped_areas: []`. The phase was
routed to `implementer-ivan` (`route.json`).

Since round 1, only `tooling/speckit/test/guard-rails.test.mjs` and `docs/development-workflow.md` changed outside
the review directory. The R1-01 fix is correct and its tests are red first for the right reason. The only blocking
row is the environmental TDD gap that the operator has already accepted in writing (R2-01, carried from R1-02). Under
the skill, `tdd_check: fail` still blocks approval, and `verdict.sh` rejects an approval with it. The operator decides
this at the escalation gate.

Operator decisions applied: plan § Fork decisions I1 (no `docs/governance/` directory exists at the candidate; the
scorecard is tested on fixtures only) and `approvals.md` row `tdd-gap-phases-2-8 accept` (covers R2-01). R1-03 still
waits for the operator's decision on the plan (R12), so it stays a note. I read no scorecard, snapshot or measurement
output, and none exists on this branch.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R2-01 | blocking | red-first | security | specs/001-stack-specialist-implementers/reviews/phase-8/tdd-check.json | I re-ran `tdd-check.sh 8` at `d389b1f` because the committed file had `head` `62866ab`. It returns `fail` (`tests fail at HEAD (exit 1)`). At HEAD, exactly three tests fail (`check-head.log`): `cargo-pins` 9, `operator-id` 6 and `rust-toolchain` 5. These are the yaml-dependent hygiene tests, and the check worktree lacks the npm dependencies. The same three fail at base (`check-final-tests-on-base.log`). In the main checkout `npm run test:scripts` passes 495/495. Every phase-8 test, including the three new R1-01 plants, passes at HEAD. The operator accepted this gap in writing for phases 2 to 8 (`approvals.md`, row `tdd-gap-phases-2-8 accept`). The skill still treats `fail` as blocking. | None for the implementer. The operator decides at the escalation gate. |
| R2-02 | note | contract-fidelity | security | tooling/speckit/test/guard-rails.test.mjs:47-58 | R1-03 is carried unchanged. The guarded set is R12's list. It leaves out the engine workflows (`tooling/speckit/workflows/*/workflow.yml` and the installed copies) and `tooling/speckit/bin/story-test.sh`. | Operator decision on the plan (R12), as recorded in round 1. Not blocking here. |
| R2-03 | note | contract-fidelity | docs-hygiene | tooling/speckit/bin/profile-scorecard.mjs:197 | R1-04 is carried unchanged: `--first-parent` is documented in the code and in the workflow doc, but not in research R11. | Optional, as in round 1. |
| R2-04 | note | other | security | tooling/speckit/test/guard-rails.test.mjs:79-99 | The fix narrows the exception as R1-01 required. The guard is still a textual name check, as R12 says ("A textual check"). So a second line `[scorecard]+="$(true)"` inside `allowed` passes the guard, because it names no scorecard file. In a disposable worktree, the same line with `$(node tooling/speckit/bin/profile-scorecard.mjs check)` fails tests 2 and 3, as it should. Any other line of any guarded file has the same property, so this is not a defect of the exception. | None. Recorded so the operator knows where the textual check stops. |

## Contract fidelity

- **R1-01 fix, R12, FR-024** (`guard-rails.test.mjs:79-99`). `LITERAL_ELEMENT` (`/^(\s*\[scorecard\]=)'([^'$\`\\]*)'\s*$/`)
  accepts only one single-quoted literal with no quote, `$`, backtick or backslash inside and nothing after it.
  Bash expands nothing inside single quotes, so the element can no longer run anything. The function removes only
  tokens that equal `SCORECARD` or `SNAPSHOT` exactly. The rest of the element stays in the text, and that text is
  scanned for the three names. Missing, duplicated or non-literal elements are reported (`violations`, `:101`).
  This matches the change R1-01 required.
- Boundary cases of my own, in a disposable worktree (removed afterwards, nothing committed), with `bash -n`
  accepting each plant:
  - a trailing `# $(true)` after the literal: caught (non-literal);
  - a `./docs/governance/profile-scorecard.md` token: caught (not an exact token, so the name stays and is scanned);
  - a second `[scorecard]+="$(node …/profile-scorecard.mjs check)"` line: caught;
  - a second `[scorecard]+="$(true)"` line: not caught (R2-04, textual limit);
  - a `docs/governance/*` glob token: not caught. That is correct, because a scope pattern is not a read;
  - tab separators: accepted. That is correct.
- The real `scope-check.sh:31` element is a literal with the scorecard, snapshot and `scorecard-approvals.md` tokens.
  Test 3 passes on it.
- **FR-015** (`docs/development-workflow.md:256-260`). The doc states the narrowed exception, and it matches the code.
- Round 1 covered the rest of the phase: FR-022, FR-023, FR-025, FR-026, FR-030, US8 s1 to s8 and T064. None of it
  changed since round 1 (`git diff 75f0c0f..d389b1f` touches no other source).
- Tasks T059-T065 are all ticked, and their work is present (round 1). The fix commits stay within the phase's paths
  plus the review directory.

## Test quality

- Red commit `5e7340c` (`red-commits` label `fix-1`) adds only the three R1-01 plant tests (11-13). They fail in
  `check-red-fix-1.log` on their assertions: `violations` returns `[]` where a non-literal problem or a name
  violation is expected. That is the missing behaviour, not a setup error.
- After red (`git diff 5e7340c..d389b1f -- tooling/speckit/test`), the plant tests are unchanged. The green commit
  changes test 3 and the helper. Test 3 now requires the element to match `LITERAL_ELEMENT` and checks for both exact
  tokens, where it used to check only a `'docs` prefix and substring inclusion. That makes it stricter, and the fix
  note gives the reason. No test was skipped, deleted or loosened.
- The plants assert exact violation lists with `deepEqual`. They cover:
  - the reviewer's command substitution plant and a bare `$(true)`;
  - a scorecard-script token inside the literal;
  - a `.bak`-suffixed path token;
  - a double-quoted element.
- Plants 11-13 pass when run with the base tree, because the guard logic is in the test file, which red ran. This is
  the same plant pattern as tests 5-10, accepted in round 1.

## Checks run

| Command | Candidate SHA | Result |
|---------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 8` (re-run: the committed `tdd-check.json` had `head` `62866ab`, not HEAD) | d389b1f | fail: head exit 1, only from the three yaml-dependent hygiene tests (R2-01). The red commits `phase` and `fix-1` and the base each exit 1, as required. |
| `node --test tooling/speckit/test/guard-rails.test.mjs` | d389b1f | pass, 13/13 |
| `npm run -s test:scripts` | d389b1f | pass, 495/495 |
| `npm run -s hygiene` (sync-check, then `check-hygiene.mjs`) | d389b1f | pass: in sync, 0 findings |
| Guard-rails boundary plants (disposable worktree, not committed) | d389b1f | as listed under Contract fidelity |
| Evidence path scan (`grep` for home and temp roots in `reviews/phase-8/`), `redact-sandbox-paths.sh --in-place` on the re-run logs | d389b1f | clean, and the redaction was a no-op |
| `bash tooling/speckit/bin/story-test.sh` (full suite, main checkout) | - | not run this round. Round 1 found its failures outside this phase's paths, and since then only `guard-rails.test.mjs` and the workflow doc changed. Both are covered by the `test:scripts` and `hygiene` runs above. |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | - | not run: no Rust file changed |

## Earlier findings

- **R1-01** (blocking): resolved. The exception now requires one single-quoted literal and removes only the exact
  path tokens (`guard-rails.test.mjs:79-99`). Red test `fix-1` `5e7340c` includes the reviewer's plant, and it
  failed red and passes at HEAD. My own boundary plants confirm the narrowed rule (Contract fidelity).
- **R1-02** (blocking): not resolvable by the implementer. The fix note disputes it as an operator-accepted
  environmental gap, and that is correct on the evidence: the same three tests fail at base and pass in the main
  checkout. It is carried as R2-01 for the operator's escalation gate.
- R1-03 and R1-04 were notes. They are carried as R2-02 (pending the operator's plan decision) and R2-03.
