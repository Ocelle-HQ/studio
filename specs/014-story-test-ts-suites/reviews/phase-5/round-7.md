---
phase: 5
round: 7
reviewer: reviewer-renata
verdict: changes_requested
base: 9ea1bf18f11d98a36ea6a6a481248762b3fc66d0
head: ed32ff0b1c2a1e5b66fdff1fbb67aa0c49a2331a
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene, rust-host, lit]
---

# Phase 5 review, round 7

This round reviews the fix for the operator round at landing (round 6: OP-01, landing L1-01; OP-02, landing L1-04).
The change class is `governance-security`. `review-plan.mjs phase 5` gives the lenses security, ci-perf,
docs-hygiene, rust-host and lit. As in round 5, the two stack lenses come only from main's files that the main merges
put into the phase range. The round 6 commits touch neither stack. Architect Andy does not apply
(`architecture-check.sh required` prints `{"applicable":false}`).

The commits since round 6 (`abac10a`) are `14b7d27` (red, tests only), `76f1901` (fix), `92dd8c7` (comment wording,
tested candidate, and also the `fix-6` line of `red-commits`), `eceb3b9` (fix note and `red-fix-6.log`) and
`ed32ff0` (tdd-check evidence). Outside `reviews/`, `git diff 7313f9c ed32ff0` (round 5 HEAD to now) changes only
`tooling/speckit/bin/fold-history.sh`, `tooling/speckit/bin/story-setup.sh` and
`tooling/speckit/test/fold-history.test.mjs`. No manifest or lockfile changed.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R7-01 | blocking | red-first | ci-perf | reviews/phase-5/tdd-check.json; check-final-tests-on-base.log | `tdd-check.sh 5` (head `eceb3b9`) reports `fail`. HEAD exits 0, and the red commits `86b6274` (phase), `521664e` (fix-4) and `14b7d27` (fix-6) each exit 1. The final tests on base exit 2 (counted 2), and the reason string matches round 5's exactly. **Nothing about this failure is new. It is the same main-merge artifact as R5-01.** The evidence is in "Base failure" below. The problem rule is binding, so this round cannot approve. The operator accepted the same failure at round 5 (`operator-accepted.md`). That acceptance belongs to round 5 and does not carry over to this round automatically. | **Operator decision**, as at R5-01: accept phase 5 at this round through `accept.sh`, or direct a tooling change outside phase 5's scope. The round 6 fix needs no code change. |
| R7-02 | note | scope | docs-hygiene | 92dd8c7 (`specs/014-story-test-ts-suites/reviews/phase-5/red-commits`) | The `fix-6` line that `red.sh` wrote went into the docs commit `92dd8c7` ("name the pnpmfile forms in story-setup's header") because that commit used `git commit -a`. The implementer reports this in the fix note. The line itself is correct (`fix-6 14b7d27… tooling=0a63769…`). It comes after the red commit, and `red-commits` is an anchor file for `scope-check.sh`. The only effect is a commit whose message does not describe all of its content. | None for this round. Stage evidence by name, not with `-a`. |
| R7-03 | note | other | ci-perf | reviews/phase-5/tdd-check.json | `tdd-check.json` has `head` `eceb3b9`, but HEAD is `ed32ff0`. I did not run `tdd-check.sh` again. `git diff --stat eceb3b9 ed32ff0` shows that `ed32ff0` changes only the check logs and `tdd-check.json` under `reviews/phase-5/`. Code and tests are therefore identical, and the check's result is the result for this candidate. A new run would take about an hour (three red runs, base and head) and could not change the verdict, which is already `changes_requested` because of R7-01. | None. |

## Base failure

- **The same reason string.** Round 5's `tdd-check.json` (at `7313f9c`) and this one have the same
  `final_tests_on_base_exit` (2), `final_tests_on_base_counted` (2), `final_tests_on_base_reason` and `problems`
  (`no scaffold.sha …; node: scripts/stylelint-exceptions.test.mjs: signals missing-package, not module-not-found alone`).
- **The same outcome for every file.** I took every `story-test: … exit N` line from round 5's base log
  (`git show 7313f9c:…/check-final-tests-on-base.log`) and from the current one, then sorted and diffed them. Each log
  has 96 lines and the diff is empty. The four exit-2 files are the same as in round 5: `stylelint-exceptions`
  (missing `@eslint/js eslint-plugin-lit eslint-plugin-svelte svelte-eslint-parser typescript-eslint`, the packages
  main's merge bumped), `landing-record` (ERR_MODULE_NOT_FOUND, main's fcf060a), `profile-scorecard` and
  `sync-check` (SyntaxError on main's exports). The exit-1 files are also unchanged, and the list includes
  `fold-history.test.mjs`. That file was exit 1 on base already in round 5, because the overlaid tests come from main.
  Its new cases now fail there too, for the same reason they failed at `14b7d27`.
- **No new cause.** Since round 5 the change outside `reviews/` is a bash script, a comment and a test file. No
  manifest, lockfile or dependency changed, so the D3 overlay and the mid-run reinstall (R5-02) behave as they did
  then. Nothing in the round 6 fix touches the paths the base run fails on.

## Contract fidelity

**OP-01** (`tooling/speckit/bin/fold-history.sh`), judged against the code:

- Keep step, `:76-79`: `while read -r _ s _` reads the SHA as the second field and puts every later field into a
  throwaway variable. Before the fix, `read -r _ s` put `"<sha> tooling=<tree>"` into `s`, so `add_keep` of that
  string and of `"$s^"` named no commit. The red commit and its parent were then squashed.
- Remap step, `:184-187`: `while read -r l s rest` followed by `echo "$l $(remap "$s")${rest:+ $rest}"`. This remaps
  the SHA and writes back the fields after it. A two-field line stays two fields, with no trailing space. The header
  comment at `:16-17` now states this.
- This matches the producer. `red.sh:47` writes `"$label $sha tooling=$tree"`, and `tdd-check.sh:17,132-145` reads
  `<label> <sha>` with optional fields after it. Producer and both consumers now agree.
- I probed the boundary with the two loops in a scratch shell (nothing committed). These lines all keep and remap the
  SHA: a three-field line, a two-field line, a line with two extra fields (`tooling=u extra=v`, both kept in order)
  and a two-field line with trailing spaces (written back without them). A blank line and a label-only line are
  skipped in both steps. That was the behaviour before the fix as well, and `tdd-check.sh:136` flags such lines as
  malformed. The fix does not weaken anything.
- `fold-history.sh` has no installed copy under `.specify/`. `sync-check.mjs` reports in sync.

**OP-02** (`tooling/speckit/bin/story-setup.sh:10-16`): header step 2 now lists `--ignore-pnpmfile` in the install
command, in the same order as the code at `:104-105`. It also says "no pnpmfile of the run commit (.pnpmfile.mjs or
another) runs", which matches `contracts/exit-mapping.md:42,44`. Only the comment changed. The command at `:105` is
unchanged.

## Test quality

- **Red commit `14b7d27`** changes only `tooling/speckit/test/fold-history.test.mjs` (+54 lines). It adds two cases
  that come from one loop, a three-field line and a two-field control. Each builds a real git repository with base,
  parent, red commit, red-commits and green commit. Each runs `fold-history.sh` with label `phase-1` and asserts
  these things: exit 0 and `ok:true`; a commit with the red commit's tree on the folded history; a commit with the
  parent's tree; the kept red commit sitting on the kept parent; `red-commits` equal to exactly the remapped line
  (with `tooling=` kept, or exactly two fields); the new SHA differing from the old; and `history-map.txt` mapping
  old to new. The assertions are unconditional and check observable files and history. Nothing is skipped, and no
  assertion is made on a mock.
- **The red is right.** In `check-red-fix-6.log` (and `red-fix-6.log`), only
  `tooling/speckit/test/fold-history.test.mjs` fails, with `exit 1 (assertion failures)`. The failing subtest is the
  three-field case, at `the red commit is kept as a commit of the folded history` (`ERR_ASSERTION`, `:145`). The
  two-field control passes. That is the missing behaviour, not a setup error. `tdd-check.json` records `fix-6` exit 1.
- **No weakening.** `git diff 14b7d27..HEAD -- tooling/speckit/test/` is empty. The tests are unchanged since the red
  commit.
- OP-02 changes a comment only, so it needs no red test. That is correct for a non-behavioural docs finding.

## Checks run

All checks ran one after another on HEAD `ed32ff0b1c2a1e5b66fdff1fbb67aa0c49a2331a`. Its code and tests are the same as
the tested candidate `92dd8c7`. Only `reviews/` evidence follows that commit.

| Command | Candidate SHA | Result |
|---------|---------------|--------|
| `npm run -s test:scripts` | ed32ff0 | pass, exit 0: 1329 tests, 1329 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo |
| `node tooling/speckit/bin/sync-check.mjs` | ed32ff0 | pass, exit 0: "tooling/speckit and the installed .specify/ and .claude/skills copies are in sync" |
| `npm run -s hygiene` | ed32ff0 | pass, exit 0: "hygiene: 0 finding(s)" |
| `.specify/extensions/story/scripts/tdd-check.sh 5` | eceb3b9 (code identical to ed32ff0) | fail (R7-01), from the committed `tdd-check.json`. I did not run it again (R7-03) |
| `architecture-check.sh required` | ed32ff0 | `{"applicable":false}`, so there is no receipt to bind |
| Rust (`cargo fmt --check`, `clippy`, `cargo test`) | none | not run. No Rust file changed since round 5. The rust-host lens covers only main's merged files, which round 5 reviewed |

## Earlier findings

- **OP-01** (round 6): resolved. `fold-history.sh:78` reads `read -r _ s _` and `:186` reads `read -r l s rest` and
  writes `${rest:+ $rest}`, as required. There is a red test (`red-commits` line `fix-6 14b7d27…`, exit 1, failing
  for the right reason). On HEAD the three-field case and the two-field control both pass, inside the 1329/1329
  `test:scripts` run.
- **OP-02** (round 6): resolved. The header at `story-setup.sh:10` lists `--ignore-pnpmfile`, and `:16` says what it
  skips, in the contract's wording. The change is comment only, so there is no red test, which is correct.
- **R5-01** (round 5, carried over as R7-01): unchanged. It is the same base artifact. The operator accepted it at
  round 5, and this round needs the same decision again.
