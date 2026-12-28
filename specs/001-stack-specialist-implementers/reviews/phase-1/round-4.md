---
phase: 1
round: 4
reviewer: reviewer-renata
verdict: changes_requested
base: fb5a5b9648ce531264e1e442f647d7c50fd91b25
head: 19c98d3c56e29add5a3ae8188233cf240c4f9adf
tdd_check: fail
lenses: [security, docs-hygiene, rust-host]
---

# Phase 1 review, round 4

This round reviews the fix for the operator round 3 (SonarCloud OP-01, OP-02) at the candidate `19c98d3`. The commits
after the fix commit `01e5ac9` change only phase-1 evidence (`red-commits`, `red-fix-3.log`, `round-3-fixes.md`, the
`check-*.log` files and `tdd-check.json`). Both operator findings are resolved, and the fix changes no behaviour. I
found no defect in the phase's code.

The verdict is still `changes_requested`, because the red/green check I re-ran on HEAD reports `fail` with two
problems. The first, tests failing at HEAD, is the known `yaml` gap, which the operator accepted in writing
(`tdd-gap-phase-1`). The second is new since round 2: "final tests on base: unusable red evidence (exit 2)". No written
operator decision covers it (R4-01). Neither problem is something the implementer can fix in phase 1's code.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R4-01 | blocking | red-first | security | specs/001-stack-specialist-implementers/reviews/phase-1/tdd-check.json; .specify/extensions/story/scripts/tdd-check.sh:98-103 | `tdd-check.sh 1`, re-run on `19c98d3`, lists the problem "final tests on base: unusable red evidence (exit 2, expected assertion exit 1)". In rounds 1 and 2 this lane exited 1. The "final tests" are every test file changed in `base..HEAD` (`story_test_changes`). Phase 1's base `fb5a5b9` is old, and since then the branch has merged main and phases 2-8. So the set now includes test files whose modules do not exist at base. `check-final-tests-on-base.log` marks the ten `scripts/supply-chain/*.test.mjs` files (line 1552 onward, `ERR_MODULE_NOT_FOUND` for `scripts/supply-chain/check.mjs`) and `tooling/speckit/test/profile-scorecard.test.mjs` (line 9906) as "unusable (syntax or module error)". Phase 1's own test file still fails at base on its assertion ("tooling/speckit/bin/lib/phase-paths.mjs loads", line 9093; summary line 9517), and the three phase-1 red commits (`phase`, `fix-1`, `fix-3`) each exit 1. So the phase's red evidence holds. Only the whole-branch lane is unusable. That is a limit of the check's scope, not a defect in phase 1. But the review rule makes each listed problem blocking, and the operator's rows `tdd-gap-phase-1` and `tdd-gap-phases-2-8` cover only the missing `yaml` dependency, not this. | None in the phase code. Either the operator accepts this gap in writing (a gate row in `approvals.md`), or `tdd-check.sh` limits the final-tests lane to test files the phase itself changed. Either one is outside this phase and outside the reviewer's role. |
| R4-02 | note | red-first | security | specs/001-stack-specialist-implementers/reviews/phase-1/check-head.log:565, :848, :1080 | The other problem, "tests fail at HEAD (exit 1)", is the same three hygiene tests as in rounds 1 and 2: `cargo-pins.test.mjs` test 9, `operator-id.test.mjs` test 6 and `rust-toolchain.test.mjs` test 5. They fail because the check worktree has no `yaml`. The operator accepted this in writing (`approvals.md`, `tdd-gap-phase-1 accept`, 2026-12-21T23:54:38Z). Every other test file that ran at HEAD passes, including `phase-paths.test.mjs`. | None for the implementer. This still rules out `approved` while `tdd_check` is `fail`. |
| R4-03 | note | test-quality | security | tooling/speckit/test/phase-paths.test.mjs:96-106 | The OP-02 linear-time test checks wall-clock time (`elapsed < 250` ms). The new regex parses a 100000-space line in about 0-3 ms (my probe), and the old one took about 4.6-5.7 s in the red logs. The margin is wide, but a heavily loaded runner could still make a time-based assertion fail. | None required. Revisit only if it flakes in CI. |

## Contract fidelity

- **Tasks:** T001-T005 of `## Phase 1: Foundation` are still ticked (`tasks.md:47-53`). Since round 2, round 3
  changed only `tooling/speckit/bin/lib/phase-paths.mjs` and `tooling/speckit/test/phase-paths.test.mjs` (commits
  `4f41e48`, `01e5ac9`) and the phase's evidence. Nothing outside the operator's two rows was touched.
- **OP-01 (S2871):** `extractPaths` now sorts with `byCodeUnit = (a, b) => (a < b ? -1 : a > b ? 1 : 0)`
  (`phase-paths.mjs:90`, `:103`), not `localeCompare`, exactly as the operator required. JS relational comparison of
  strings is UTF-16 code-unit order, the same as the default `sort()`. My probe of 20000 random arrays with astral and
  full-width characters found no ordering difference.
- **OP-02 (S8786):** `PHASE_HEADING = /^## Phase ([0-9]+):\s*(\S[^\n\r\u2028\u2029]*)?$/` (`phase-paths.mjs:21`). It
  cannot backtrack polynomially, because `\s*` is followed by `\S` or the end of input, which are disjoint, and the
  title class holds no line terminator. The pattern has no `m` flag, so `$` is end of input, as before. Equivalence
  with the old `/^## Phase ([0-9]+):\s*(.*)$/` followed by `.trim()`: for any line, the old pattern matches exactly
  when the text after the longest whitespace prefix has no `.`-excluded character (`\n`, `\r`, U+2028, U+2029). That
  is the new pattern's condition. The group is that same text, which starts with a non-space, so `trim` gives the same
  title. An empty title gives `undefined`, which `parsePhases` reads as `''` (`:30`). I checked this with 400000 random
  lines over an alphabet of all four line terminators, tab, VT, FF, NBSP, BOM, U+3000 and ordinary characters, on
  five prefixes: no difference in match or title. A 1000000-space adversarial line takes 3 ms. The pattern still
  follows `story_phase_table` in `common.sh`, as the code comment says.
- **Security lens:** no new dependency (`node:perf_hooks` is a built-in, test-only), no child process, workflow or
  permission change, no secret. The regex change removes a ReDoS vector on `tasks.md` input.
- **Docs-hygiene lens:** the changed code comments and `round-3-fixes.md` are accurate and plain. The evidence logs
  I regenerated contain no absolute home, user or temporary paths (`grep` for `/home/`, `/tmp/`, `/root/` finds
  nothing; the logs use `<repo>` and `<tmp>`).
- **rust-host lens:** it applies because `Cargo.toml` is among the paths changed since base, through merged work.
  Phase 1 itself changes no Rust file. `cargo fmt --check` and `cargo clippy --all-targets -- -D warnings` are clean,
  and `cargo test` passes in the check worktree.

## Test quality

- The two new tests (`phase-paths.test.mjs:71`, `:96`) assert observable results: a deep-equal table of 15 heading
  lines, and an empty result plus a time bound plus a positive long-line match. Neither has a conditional assertion,
  skip/only, mock or snapshot.
- Red: in `red-fix-3.log:3862-3868` (and in my re-run, `check-red-fix-3.log:3862-3868`), the linear-time test fails
  on its assertion ("parsePhases took 5747 ms", and 4610 ms in my re-run). That is the missing behaviour, not a setup
  error. The equivalence table passes against the old regex at the red commit. It is a characterization test, so it
  pins the old matches before the change, which is what it is for. The only other failures in those logs are the three
  accepted `yaml` hygiene tests.
- Not weakened: `git diff 4f41e48..HEAD -- tooling/speckit/test/` adds only `import { performance } from
  'node:perf_hooks'`. No assertion changed.
- OP-01 has no red test. That is justified: the explicit compare gives the default order, so no test could fail
  first. The existing sorted/unique test still covers the order.
- No `scaffold.sha`, so the scaffold check does not apply.

## Checks run

| Check | Candidate SHA | Result |
|-------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (re-run, because the recorded `head` was `72f8d41`, not HEAD) | 19c98d3c56e29add5a3ae8188233cf240c4f9adf | fail: red commits `phase`, `fix-1`, `fix-3` exit 1; final tests on base exit 2 (R4-01); HEAD exit 1 (R4-02, accepted gap); cargo pass |
| `node --test tooling/speckit/test/phase-paths.test.mjs` | 19c98d3c56e29add5a3ae8188233cf240c4f9adf | pass, 20/20 |
| `npm run test:scripts` | 19c98d3c56e29add5a3ae8188233cf240c4f9adf | pass, 903/903, 0 skipped |
| `npm run hygiene` (sync-check and `check-hygiene.mjs`) | 19c98d3c56e29add5a3ae8188233cf240c4f9adf | pass, 0 findings |
| `npm run lint` | 19c98d3c56e29add5a3ae8188233cf240c4f9adf | pass, exit 0 |
| `cargo fmt --check` | 19c98d3c56e29add5a3ae8188233cf240c4f9adf | pass |
| `cargo clippy --all-targets -- -D warnings` | 19c98d3c56e29add5a3ae8188233cf240c4f9adf | pass |
| Equivalence and timing probe of old and new `PHASE_HEADING` and of the sort compare (scratch script outside the repository, not committed) | 19c98d3c56e29add5a3ae8188233cf240c4f9adf | 0 differences in 400000 lines; 0 in 20000 sorts; 3 ms on a 1000000-space line |

## Earlier findings

Round 3 (operator round at landing):

- **OP-01:** resolved. `phase-paths.mjs:90`, `:103` sort with the operator's explicit code-unit compare. There is no
  behaviour change and no red test, which is justified (see Test quality).
- **OP-02:** resolved. `phase-paths.mjs:21` is non-backtracking and matches as before (see Contract fidelity).
  `red-commits` has the `fix-3` entry `4f41e48`, and its red log fails on the timing assertion.
