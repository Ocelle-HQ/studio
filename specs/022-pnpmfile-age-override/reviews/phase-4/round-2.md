---
phase: 4
round: 2
reviewer: reviewer-renata
verdict: changes_requested
base: 9862d96e6e4a1bb5cdce45dc8b663105b9e9b538
head: bae4c2bf061e0eb3e3f36862537fbac1fc40b938
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene]
architecture_receipt: architecture-2.json
architecture_digest: sha256:257ccbcda8e33aff25d05aeec9060ddee5ca0b2d3f1e32ad68c6c39eff969270
---

# Phase 4 review, round 2

The verdict is `changes_requested` for one reason only: `tdd_check` is `fail`.

- The cause is the same three yaml-gap tests as in phase 3 and in round 1 (#63). The operator accepted that gap in
  writing for phases 1-4 (approvals.md, row 2026-12-27T21:53:42Z, `tdd-gap-phases-1-4 accept`), so it has no
  blocking row.
- `verdict.sh` still refuses an approval while `tdd_check` is `fail`, so this round cannot be `approved`.

R1-01 is fixed. There are no blocking findings, and every check that ran passed. The phase needs no code or docs
change. The operator must decide how a `fail` that they have accepted moves to acceptance.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| ARCH-013 | note | docs/ci.md:179, 190-193 | (Andy) Carried from receipt 1, still open and correctly deferred by round-1-fixes.md: the docs/ci.md hygiene budgets row keeps a local sandbox leg time (243 s, 27 plants) until the CI 'Gate: proof (hygiene)' time of this branch's pull-request run replaces it. | (Andy) At landing, take the Gate: proof (hygiene) wall time from the pull-request CI run and use it to replace the local figure and its paragraph in docs/ci.md, or record why the local figure stays. |

## Contract fidelity

Commits since round 1 (713fd35):

- 5837913: round 1.
- 15916f8: docs fix for R1-01.
- c3e88b3: round-1-fixes.md.
- de28a59: tdd-check, round 2.
- bae4c2b: Andy's receipt 2.

All are signed off. `git diff 713fd35..HEAD --stat` lists only `docs/ci.md`,
`specs/003-security-age-exceptions/spec.md`, `specs/003-security-age-exceptions/data-model.md` and phase 4
evidence. No code, test, governance or workflow file changed in this round. The round 1 contract analysis of
`classes.json:118` (`.pnpmfile.*`), README.md:491 and docs/development-workflow.md:207-210 still applies to HEAD
unchanged.

**FR-010 / R13 / R14 wording (R1-01 fix).**

- In each place, a semicolon now separates the refused route groups from the "other than the four
  `ignore-pnpmfile` forms" clause. Each place then adds "The only exemptions are the four `ignore-pnpmfile` forms."
  The places are docs/ci.md:350-354, specs/003-security-age-exceptions/spec.md:162-167 and 349-354, and
  data-model.md:90.
- This matches contracts/hygiene-findings.md:16-19. The R13 `configDependencies` / bare `--config` rows and the
  R14 rows are findings. The table under spec.md:146 says "Not a route" only for `--ignore-pnpmfile` /
  `ignore-pnpmfile` and the `package.json` `pnpm` field. That field is not a scanned mention in the docs' list.
- `grep -rni "except.*ignore-pnpmfile"` over docs/, README.md and specs/003 finds no other place that lists the
  refused routes as exemptions.
- The anchor `#hook-routes-in-pnpm-11180` is unchanged and still resolves.

**Security lens.** No workflow, permission, trigger, pin, secret or gate code changes. The docs now state the
refused routes accurately. The routing change still only widens what reaches security review.

**ci-perf lens.** No CI job, gate, cache or plant changes. ARCH-013 (the CI leg time replaces the local figure at
landing) stays a note for landing.

**Docs-hygiene lens.** `node scripts/check-hygiene.mjs` reports 0 findings at HEAD. The new text adds no private
references, sandbox paths or bare legacy issue numbers. The regenerated evidence logs were passed through
`redact-sandbox-paths.sh --in-place`, and a search for home, temporary or root paths finds none.

**Constitution.**

- VII (accurate public docs): met. The round 1 defect is resolved.
- VIII: red 02ccb13 precedes green 18306ec. The fix is docs only, so no red test is due.
- IX: this review is independent.
- X: every commit is signed off and conventional.
- I-VI do not apply.

**Architect Andy.** `architecture-check.sh phase-status 4` exits 0: ready, 0 blocking, 0 overruled, 0 remediate.
Receipt 2 and its digest are bound in the frontmatter. Its only finding, ARCH-013, is a note and is copied above.

## Test quality

- No test changed in this round. `git diff 713fd35..HEAD -- tooling/speckit/test/ scripts/` is empty, so nothing
  was weakened after red 02ccb13.
- Round 1's assessment stands. Test 12 of review-plan.test.mjs failed at red for the right reason, a
  `deepStrictEqual` on missing routing. It asserts on the real `suggestAreas` and `classes.json` with no mocks, and
  it covers all three T011 paths.
- In my rerun of the logs, test 12 fails in check-red-phase.log:3587 and check-final-tests-on-base.log:3587. It
  passes at HEAD.
- No `scaffold.sha`.

## Checks run

Candidate: bae4c2bf061e0eb3e3f36862537fbac1fc40b938 (Node v22.24.0, pnpm 11.18.0). Unless stated, each check ran in
a disposable worktree at that SHA with the checkout's `node_modules` copied in. The worktree has been removed.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 4` (rerun in the checkout: the recorded json named c3e88b3) | `fail`. head_exit 1, base 1, red 1. At HEAD only the three yaml-gap tests fail (check-head.log:455, 767, 1036): cargo-pins "exact-pin rule only when a root Cargo.toml exists", security-age "end to end … record pass", rust-toolchain "floating toolchain channel". They fail identically at base and at red (#63, accepted by the operator). Base and red also fail test 12, as expected. |
| `node --test tooling/speckit/test/review-plan.test.mjs` | pass, 12/12 |
| `CI=true pnpm test:scripts` | pass, 749/749, 0 skipped |
| `CI=true pnpm test:terminology` | pass, exit 0 |
| `pnpm lint` | pass, exit 0 |
| `node scripts/check-hygiene.mjs` | pass, exit 0, 0 findings |
| `node tooling/speckit/bin/sync-check.mjs` | pass, exit 0, in sync |
| `node scripts/gate-proof.mjs coverage` | pass, `coverage ok` |
| `tooling/speckit/bin/architecture-check.sh phase-status 4` (checkout) | exit 0, ready, 0 blocking, digest bound above |
| `node scripts/gate-proof.mjs leg --gate hygiene` | not run: no plant, gate script or `ci.yml` changed in this phase |
| CI `Gate: proof (hygiene)` / any CI job on this branch | not run: CI was not observed from this session |
| `cargo` checks | not run: no Rust changed |

## Earlier findings

- **R1-01 (blocking, docs wording): resolved.** Commit 15916f8 rewrites all four places as the round 1 remedy
  suggested, using the semicolon list and the sentence that names the only exemptions. The evidence is in
  Contract fidelity above. It is a docs-only fix with no behaviour change, so no `fix-1` red entry is due.
- **ARCH-013 (note): open, deferred to landing** as round-1-fixes.md records. It is carried above.
