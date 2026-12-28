---
phase: 4
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 9862d96e6e4a1bb5cdce45dc8b663105b9e9b538
head: 713fd35ecba0eb32618cef289b9acfd627000ff8
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene]
architecture_receipt: architecture-1.json
architecture_digest: sha256:af94a13c1c05893cd8e767044a8371c32af4bd523900accb55f6589a98ff2ec1
---

# Phase 4 review, round 1

The verdict is `changes_requested` for two reasons:

- R1-01 (blocking, docs only): the new age-override text in `docs/ci.md` and in the three spec 003 notes lists the
  refused R13 and R14 forms after "except" / "other than". Read as written, they are exemptions. The contract says
  they are findings.
- `tdd_check` is `fail`. The cause is the same three yaml-gap tests as in phase 3 (#63). The operator accepted that
  gap in writing for phases 1-4 (approvals.md, row 2026-12-27T21:53:42Z, `tdd-gap-phases-1-4 accept`), so it has no
  blocking row. `verdict.sh` still refuses an approval while `tdd_check` is `fail`.

The routing change, its test and the other docs are correct.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | docs/ci.md:350-354; specs/003-security-age-exceptions/spec.md:164-166 and 350-352; specs/003-security-age-exceptions/data-model.md:90 | docs/ci.md says the gate refuses "any mention of the word `pnpmfile` (...) except the four `ignore-pnpmfile` forms, the word `configDependencies`, a bare `--config` in a `pnpm add` / `install` command, and the config-location settings (`--userconfig`, ..., `HOME`)". The spec 003 notes say "any mention of `pnpmfile` ... other than the four `ignore-pnpmfile` forms, `configDependencies` and a bare `--config` in a pnpm add / install command, and the config-location routes". The list follows "except" / "other than", so it reads as exemptions. Under contracts/hygiene-findings.md:16-19 and spec.md R13/R14 (spec.md:145-146), `configDependencies`, a bare `--config` and the R14 config-location settings are all findings. The only exemptions are the four `ignore-pnpmfile` forms. This is public security documentation that FR-010 requires to list the routes, and as written it tells a reader that two refused route groups are allowed (security and docs-hygiene lenses: accurate wording). | Rewrite the sentence in all four places so the list cannot be read as exemptions. For example: "...any mention of the word `pnpmfile` other than the four `ignore-pnpmfile` forms; the word `configDependencies`; a bare `--config` in a `pnpm add` / `install` command; and the config-location settings (...)". You could also split it into two sentences: refused, then "the only exemptions are the four `ignore-pnpmfile` forms". Docs only, no test needed. |
| ARCH-013 | note | docs/ci.md:179, 190-193 | (Andy) The docs/ci.md hygiene budgets row has a local sandbox leg time (243 s, 27 plants), labelled as local, until the CI 'Gate: proof (hygiene)' time of this branch's pull-request run replaces it. No task in tasks.md schedules that replacement. | (Andy) At landing, take the Gate: proof (hygiene) wall time from the pull-request CI run and use it to replace the local figure and its paragraph in docs/ci.md, or record why the local figure stays. |

## Contract fidelity

Phase commits:

- 02ccb13: T011, red, test only.
- 2538dcd: red evidence.
- 18306ec: T012-T015, green and docs.
- 75a0c2a, 713fd35: tdd-check and Andy's receipt.

Scope matches tasks.md phase 4: `classes.json`, `review-plan.test.mjs`, `README.md`, `docs/ci.md`,
`docs/development-workflow.md`, the three spec 003 files, the ticks in tasks.md (T011-T015) and the evidence. Nothing
outside the phase changed.

**Plan Design 10 / T012 (routing).** classes.json:118 now has `.pnpmfile.*` in place of `.pnpmfile.cjs`.
`suggestAreas` (tooling/speckit/bin/review-plan.mjs:182-190) tests each glob against the whole path and against the
basename, and `*` maps to `[^/]*`. I probed the boundary at 713fd35 in a disposable worktree (not committed):

- Routed to `security`: `.pnpmfile.cjs`, `.pnpmfile.mjs`, `.pnpmfile.js`, `.pnpmfile.ts`, `.pnpmfile.cjs.js`,
  `a/b/.pnpmfile.cjs`, `packages/x/.pnpmfile.cjs.js` and `.pnpmfile.`.
- Not routed: `.PNPMFILE.CJS`, `x/.pnpmfile.cjs/hook.js`, `pnpmfile.cjs` and `.pnpmfile`.

These are the gaps T012 and analysis I4 accept: upper-case names and files under a `.pnpmfile.cjs/` directory fail
hygiene instead. `pnpmfile.cjs` and a bare `.pnpmfile` are not FR-001 names. `docs/.pnpmfile.md` also routes to
security, which widens the route harmlessly. The rule implemented is exactly the one documented.

**FR-013 / T014 (README, development-workflow).**

- The README `Gate: hygiene` command cell (README.md:491) equals `.github/workflows/ci.yml:73` byte for byte, and the
  row keeps its list of checks.
- docs/development-workflow.md:207-210 replaces "The gate's CI command is unchanged" with the node-first command,
  as ARCH-009 (a) requires.

**FR-010 / T013-T014 (spec 003, docs/ci.md).**

- The notes sit under US2 scenario 14 and FR-017 and on the data-model `age override` row.
- The cli.md row points to `contracts/hygiene-findings.md` and names `checkAgeOverrides(files, yaml)`.
- The notes carry the decoded-YAML / raw-line sentence that ends FR-017's `#` comment rule for workflow and action
  files (operator Q3 (a)).
- The route-table anchor `#hook-routes-in-pnpm-11180` matches spec.md:124 (`### Hook routes in pnpm 11.18.0`).
- docs/ci.md says no allowance exists and cites #139.
- Its ARCH-001 statement (docs/ci.md:358-368) matches the pins in `.github/actions/node/action.yml:25,30` and the
  source reading in `reviews/execution/architecture-3.json`. This settles phase 3 note ARCH-012 for the docs, and
  the doc says plainly that no check enforces it.
- The wording defect in the route list is R1-01.

**Security lens.**

- No workflow, permission, trigger, pin or secret changes.
- The routing change widens what reaches security review and narrows nothing.
- The new test builds the name from parts (`['.pnpm', 'file'].join('')`), so the test file is not itself a hygiene
  finding.
- R1-01 is the only security-relevant defect: the docs understate what the gate refuses.

**ci-perf lens.**

- No CI job, gate or cache changes.
- The budgets row (docs/ci.md:179) gives 243 s and 27 plants, labelled as a local measurement at 190a9ee. This is
  the figure from my phase 3 run, so phase 3 notes R1-01, R1-02 and ARCH-011 are addressed.
- The replacement with the CI time remains for landing (ARCH-013).

**Docs-hygiene lens.**

- `node scripts/check-hygiene.mjs` reports 0 findings.
- No private references, sandbox paths or bare legacy issue numbers.
- The evidence logs hold only `<tmp>` placeholders: I ran `redact-sandbox-paths.sh --in-place` and found no
  home, temporary or root path.
- The wording is plain, apart from R1-01.

**Constitution.**

- VII: met apart from R1-01's accuracy point.
- VIII: red before green, with the evidence committed.
- IX: this review is independent.
- X: 02ccb13 and 18306ec are signed off and conventional.
- I-VI do not apply: no screen, host, contract, UI or naming change.

## Test quality

- **Red for the right reason.** In red-phase.log and in my rerun's check-red-phase.log, test 12 of
  review-plan.test.mjs fails by `deepStrictEqual`. The actual value is `['.pnpmfile.mjs', 'packages/x/.pnpmfile.cjs.js']`:
  behaviour was missing, not a setup error. It passes at HEAD (check-head.log:3587, `ok 12`).
- **No weakening.** `git diff 02ccb13..HEAD -- tooling/speckit/test/ scripts/` is empty.
- **The test can fail.** It asserts on the real `suggestAreas` and the real `classes.json`, with no mocks. The single
  deep-equal lists every offending path. There is no `skip`/`only` and no conditional assertion.
- **Coverage.** All three T011 paths are covered: root `.mjs`, nested `.cjs.js` and root `.cjs`.
- No `scaffold.sha` for this phase.

## Checks run

All on candidate 713fd35ecba0eb32618cef289b9acfd627000ff8 (Node v22.24.0, pnpm 11.18.0). Unless stated, they ran in
a disposable worktree with the checkout's `node_modules` copied in.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 4` (rerun in the checkout: the recorded json named 18306ec) | `fail`. head_exit 1, base 1, red 1. At HEAD only the three yaml-gap tests fail: cargo-pins "exact-pin rule only when a root Cargo.toml exists", security-age "end to end … record pass", rust-toolchain "floating toolchain channel". They fail identically at base and at red (#63, accepted by the operator). The base and red logs also fail test 12, as expected. |
| `node --test tooling/speckit/test/review-plan.test.mjs` | pass, 12/12 |
| `CI=true pnpm test:scripts` | pass, 749/749, 0 skipped |
| `CI=true pnpm test:terminology` | pass, exit 0 |
| `node scripts/check-hygiene.mjs` | pass, exit 0, 0 findings |
| `node tooling/speckit/bin/sync-check.mjs` | pass, exit 0, in sync |
| `node scripts/gate-proof.mjs coverage` | pass, `coverage ok` |
| `tooling/speckit/bin/architecture-check.sh phase-status 4` | exit 0, ready, 0 blocking, 0 overruled, digest bound above |
| `node scripts/gate-proof.mjs leg --gate hygiene` | not run: this phase changes no plant, gate script or `ci.yml`. The 243 s figure comes from the phase 3 run at 190a9ee. |
| CI `Gate: proof (hygiene)` / any CI job on this branch | not run: CI was not observed from this session |
| `cargo` checks | not run: no Rust changed |

## Earlier findings

This is round 1 of phase 4, so there is no earlier round of this phase. These phase 3 notes carried here:

- **Phase 3 R1-01, R1-02, ARCH-011 (T014 leg time):** addressed. docs/ci.md:179 and 190-193 name the figure, its
  run and its local nature. ARCH-013 carries the CI replacement to landing.
- **Phase 3 ARCH-012 (action-setup):** documented at docs/ci.md:362-368, citing execution receipt 3. Andy's phase 4
  receipt treats it as settled.
