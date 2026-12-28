---
phase: 3
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: ad75df1211da2213cc6dacbee0377a3e89ccb854
head: 190a9ee33d98dc361af8e69c49f55093ef53d18d
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene]
architecture_receipt: architecture-1.json
architecture_digest: sha256:24158826373a2b10f1c4f878555e6d4eff42e3176f17273412b20ce96a4e7b6c
---

# Phase 3 review, round 1

The verdict is `changes_requested` for one reason: `tdd_check` is `fail`. No code change is required.

- I reran `tdd-check.sh 3` at 190a9ee because the recorded `tdd-check.json` named cc1358b. The result is the same.
- Three tests fail in the tdd-check worktree, identically at base, at the red commit and at HEAD:
  - cargo-pins: "exact-pin rule only when a root Cargo.toml exists";
  - security-age: the end-to-end record pass;
  - rust-toolchain: "floating toolchain channel".
- They fail because that worktree has no `yaml` (#63). The same worktree skips `scripts/hygiene/hygiene.test.mjs`, the
  only test file this phase changes, for the same reason.
- The operator accepted that gap in writing for phases 1-4 (approvals.md row 2026-12-27T21:53:42Z,
  `tdd-gap-phases-1-4 accept`), so I record no blocking row for it.
- `verdict.sh` refuses an approval while `tdd_check` is `fail`. Accepting the phase under that gap is the operator's
  decision (constitution IX).

I found no blocking finding in the code, the tests or the evidence.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | note | specs/022-pnpmfile-age-override/tasks.md:293-297 | T010 is ticked, but its "record the leg's wall time" step left no trace. No commit body (cc1358b, 9c068a2) and no file under `reviews/phase-3/` holds a leg run or a time. T014 lists "T010 (measured leg time)" as a prerequisite (tasks.md:337). Two measurements now exist, both local and not CI: Andy's receipt (243684 ms) and my run below (243 s, 27 plants, 190a9ee). | None for this phase. T014 must say which figure it uses and that it is a local sandbox time, or take the CI `Gate: proof (hygiene)` time (same remedy as ARCH-011). |
| R1-02 | note | specs/022-pnpmfile-age-override/research.md:253-256 | ci-perf: the plan estimated about 125 s for the leg with 27 plants. The measured local leg is 243 s. SC-004 still holds: each new planted run stops at `node scripts/check-hygiene.mjs`. My P1 planted run took 6.4 s, printed no `pnpm test:scripts` output and gave exit 1. So each new plant adds at most one hygiene run. The gap comes from the estimate's base, not from the new plants. The leg is well inside its 10-minute timeout. | None. T014's budgets row should carry the measured figure, not the estimate. |
| ARCH-011 | note | specs/022-pnpmfile-age-override/reviews/phase-3/ (no leg log); docs/ci.md:179 | (Andy) T010 asks for the leg's wall time and none is recorded. Andy's local run took 243684 ms for 27 plants, about twice the plan's estimate, in a sandbox rather than CI. | (Andy) In phase 4, take the wall time of the CI 'Gate: proof (hygiene)' job (or a recorded local leg run, labelled as such) for the budgets row and say which it is; no code change. |
| ARCH-012 | note | .github/actions/node/action.yml:25 | (Andy) Carries phase 2 ARCH-010 forward. It is still unobserved whether pnpm/action-setup (73e46992, run_install false) runs any pnpm command in the checkout before the hygiene gate step. P1 proves the order of the gate command, not of the setup action. | (Andy) At the landing review, confirm from the action source at that SHA or a CI log that action-setup runs no pnpm command inside the checkout. |

## Contract fidelity

Phase commits: 992680c (T009, red, test only) and cc1358b (T010, green, `plant.json` only). The rest are evidence and
review commits (803470b, ef3e47a, 9c068a2, 190a9ee). The scope is `gates/plants/hygiene/plant.json`,
`scripts/hygiene/hygiene.test.mjs`, tasks.md (T009 and T010 ticked) and this phase's evidence. Nothing outside phase 3
changed.

**FR-009 and contracts/hygiene-findings.md (Plant patterns)**:

- The four new `expectFailPattern` values (plant.json:309, 321, 337, 353) equal P1-P4 byte for byte.
- P4 is the message part alone and holds no `ci.yml` line number. No new pattern holds a line number.
- All four contain `age override`. P1-P3 start with `[security-age-exception]`, as FR-009 (spec.md:408-412) requires.

**Research R-04 overlays**:

- P1 (plant.json:310-316): a generator writes exactly the untracked root `.pnpmfile.cjs`, whose code is
  `require('fs').unlinkSync(__filename)` and which exports no hooks.
- P2 (plant.json:322-331): one edit that adds `configDependencies: {}` after `minimumReleaseAge: 20160`.
- P3 (plant.json:338-347): one edit that appends `--pnpmfile .pnpmfile-plant.cjs` to the `storybook` script.
- P4 (plant.json:354-363): one edit that adds an `npm_config_pnpmfile` env entry to the hygiene step. The leg matched
  the P4 pattern, so the edited `ci.yml` stays valid YAML and does not turn into the "is not YAML" finding.

**data-model `Hygiene plant.ciCommand`**:

- All 27 plants carry the single node-first command. hygiene.test.mjs:923 asserts one distinct value, and
  `gate-proof coverage` binds it to the `ci.yml` step.

**Each plant proves its own pattern**:

- `runLeg` (scripts/gate-proof/lib.mjs:258-274) applies each plant alone. It requires a non-zero exit and its own
  pattern for each plant, and requires that no pattern appears in the clean run.
- The leg passed at 190a9ee (see Checks run).

**The tamper proof works as R-04 says**. I probed this in a disposable worktree at 190a9ee and committed nothing:

- With P1's file present, the gate command exits 1 with exactly one finding, the P1 one, and the file is still
  there afterwards.
- With `pnpm test:terminology` first and `check-hygiene.mjs` second, the command exits 0 and prints no pnpmfile
  finding, and the file is gone.
- So if a later change ever put a pnpm call first, P1 would fail the proof leg.

**Security lens**:

- No secret, pin, workflow permission or trigger changes.
- The plants are harmless if pnpm ever ran:
  - P1 only deletes itself.
  - P2's `configDependencies: {}` needs no registry access.
  - P3 edits a script the gate never runs.
  - P4's value `plant-hook.cjs` names no file. It sits on the step that holds `HYGIENE_PRIVATE_REPOS`, but the
    finding stops the step before any pnpm command.
- `restorePlant` removes the generated target with `force`, so the self-deleted file restores cleanly. My worktree
  was clean after the leg.

**Docs-hygiene lens**:

- The new plant description text (plant.json:313) is plain and accurate.
- The evidence logs hold no absolute home, temporary or root path. `redact-sandbox-paths.sh` leaves all three
  `check-*.log` files unchanged.
- `node scripts/check-hygiene.mjs` reports 0 findings.

**Constitution**:

- VII: met, as the docs-hygiene points above show.
- VIII: red before green; the evidence is in the repository.
- X: every phase commit is signed off and conventional.
- I-VI do not apply: no screen, host, contract, UI or naming change.

## Test quality

- **Red for the right reason.** I ran `node --test scripts/hygiene/hygiene.test.mjs` at 992680c in a worktree with
  dependencies: 85 pass, 1 fail. The failure is test 68, "the plant descriptor names the unique label…". It is an
  `ERR_ASSERTION` deep-equal failure, because the four new patterns are missing from `plant.json`. This matches
  `red-phase-local.log`.
- **No weakening.** `git diff 992680c..HEAD -- scripts/` is empty: the test did not change after its red commit.
- **Assertions are real and can fail.** The test deep-equals every pattern (hygiene.test.mjs:851-865, the new entries at 854-864) and checks:
  - P1's target, that P1 has no `edits`, a single `writeFileSync('.pnpmfile.cjs'`, the `unlinkSync(__filename)`
    self-delete and no `hooks` / `readPackage` / `afterAllResolved` (lines 896-906);
  - for P2-P4, one overlay, one edit each, `replace` that keeps the anchor and adds the route token, and a `find`
    without it (lines 908-921);
  - `plants.length` is 27 (line 922).
- **Mutation probes** (disposable worktree at 190a9ee, not committed). Each one fails the test:
  - P1's `unlinkSync` swapped for `existsSync`;
  - P3's `replace` dropping its `storybook` anchor;
  - P1's generated code exporting `{hooks:{}}`.
- No `skip`/`only`, no conditional assertions, no snapshot-only checks.
- Patterns are assembled from parts, so the clean run never prints one. The leg confirmed this (no pattern in the
  clean output).
- **Coverage of the story's scenarios.** The User Story 4 refusal groups (FR-009) each have a plant, and the proof
  leg checks each plant against its pattern.
- No `scaffold.sha` exists for this phase.

## Checks run

All checks ran on candidate 190a9ee33d98dc361af8e69c49f55093ef53d18d (Node v22.24.0, pnpm 11.18.0). Unless stated,
they ran in a disposable worktree with the checkout's `node_modules` copied in.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 3` (in the checkout) | `fail`. head_exit 1, base exit 1, red exit 1, all from the same three yaml-gap tests (#63, operator-accepted). `hygiene.test.mjs` is skipped there (no `yaml`). |
| `node --test scripts/hygiene/hygiene.test.mjs` | pass, 86/86 |
| `pnpm test:scripts` | pass, 748/748 |
| `pnpm test:terminology` | pass, exit 0 |
| `node tooling/speckit/bin/sync-check.mjs` | pass, in sync |
| `node scripts/check-hygiene.mjs` (worktree and checkout) | pass, 0 findings |
| `node scripts/gate-proof.mjs coverage` | pass, `coverage ok` |
| `node scripts/gate-proof.mjs leg --gate hygiene` | pass: `hygiene proven (clean 0, planted 1, 243538 ms)`, 243 s wall time, 27 plants, worktree clean afterwards |
| `tooling/speckit/bin/architecture-check.sh phase-status 3` | exit 0, ready, 0 blocking, digest bound above |
| CI `Gate: proof (hygiene)` on this branch | not run: CI was not observed from this session |
| `cargo` checks | not run: no Rust changed in this phase |

## Earlier findings

This is round 1 of phase 3, so there is no earlier round. Phase 2's ARCH-010 (action-setup) is carried as ARCH-012
for the landing review. Phase 2's ARCH-009 is folded into T014 (tasks approval 2026-12-28T02:45:14Z).
