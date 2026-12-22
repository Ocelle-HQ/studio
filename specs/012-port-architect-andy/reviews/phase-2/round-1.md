---
phase: 2
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: da18352c58bc92f0856b2b024485dbe4eb77ed61
head: 5cf505383674b95bdb4d75271fb1a293c2ae3811
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 2 review, round 1

This round reviews phase 2 (User Stories 2 and 6: activation, plan lens, profile and procedure) of
`specs/012-port-architect-andy`. The class is `governance-security` and the lenses are `security` and
`docs-hygiene`, both from `review-plan.mjs current`. The change under review is `da18352..5cf5053`. HEAD is
`7075421` (`chore(phase-2): red/green check`). That commit adds only the evidence files that `tdd-check.sh 2` wrote
under `reviews/phase-2/`, so its code is the same as the candidate's (`git diff 5cf5053 7075421` touches only
`check-*.log` and `tdd-check.json`). I did not rerun `tdd-check.sh`: it would only rewrite its own evidence for the
same code.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | specs/012-port-architect-andy/reviews/phase-2/tdd-check.json | `status: fail` with the problem "tests fail at HEAD (exit 1)". I checked the cause in the logs. In `check-head.log` the only failures are `scripts/hygiene/cargo-pins.test.mjs` test 9 (line 405) and `scripts/hygiene/rust-toolchain.test.mjs` test 5 (line 801). Both tests spawn `scripts/check-hygiene.mjs`, which imports `yaml` (lines 137 and 260). The tdd-check worktree has no `node_modules`, so the script dies, prints nothing and the test sees `[]` (issue #63, which mission 014 fixes). `check-final-tests-on-base.log` shows the same two failures plus the 21 new tests (lines 1655-2422), and `final_tests_on_base_exit` is 1. `check-red-phase.log` and `red-phase.log` show all 21 new tests failing on assertions. In the main checkout, where `node_modules` is installed, both suites pass (27/27). So the gap is in the environment, not in this phase. The operator accepted the same gap for phase 1 (`reviews/phase-1/operator-accepted.md`), but there is no written acceptance for phase 2. | The operator accepts the environmental TDD gap for phase 2 in writing, or the check is rerun once the #63 fix (mission 014) is on this branch and records `pass`. |
| R1-02 | blocking | .specify/extensions/squad/.specify-dev/agent-commands/claude/speckit-squad-lens/SKILL.md:87 (the target of `.claude/skills/speckit-squad-lens/SKILL.md`) | The hand-updated installed copy is not what `install.sh` renders. I ran `bash tooling/speckit/install.sh` (uvx and network were available, Spec Kit `v1.4.8` = `4ffb98d`) in a disposable worktree at `5cf5053`. It exited 0 and changed exactly one file: this one. The renderer writes it without a final newline, and so do its six sibling `.specify-dev/.../SKILL.md` copies at both base and candidate. The committed copy ends with `\n`. The other three installed copies this phase changed (`commands/speckit.squad.lens.md`, `scripts/evidence.mjs`, `scripts/round.sh`) match the render byte for byte. `sync-check.mjs` misses the difference because it compares `trimEnd()` bodies (tooling/speckit/bin/sync-check.mjs:220). T018 asks for `install.sh` "or the renderer's exact transformation", and research R-7 allows a hand copy only where the renderer is unavailable. Here it was available. | Re-render with `bash tooling/speckit/install.sh` and commit the result together with its source, so that a reinstall gives no diff. |
| R1-03 | blocking | tooling/speckit/architecture-review.md:60, :87 | The procedure names the Ocelle vendor pin as `vendor/VENDOR.json`. No such file exists. The pin is `vendor/ocelle/VENDOR.json` (`git ls-files vendor`; docs/ci.md:116). This is the FR-012/SC-005 table row for `vendor/ocelle` and the probe list of topic 6 (integration). Andy follows these paths in every review, so a wrong path sends him to a file that is not there. That fails the docs-hygiene lens ("plain, accurate wording"), and it is in a phase deliverable (T015). | Change both occurrences to `vendor/ocelle/VENDOR.json`. |
| R1-04 | note | tooling/speckit/governance/classes.json (`architecture_legacy`, `architecture_legacy_comment`) | I reran the probe (`git for-each-ref refs/remotes/origin`, 37 refs, `origin/main` = `512e97a`, a `plan` / `approve` row in `specs/*/approvals.md`). It now finds 14 directories: the 13 listed plus `specs/021-constitution-ii-spec-kit-reader` (on `origin/claude/gov-021-principle-ii`). That plan approval is dated 2026-12-22T01:41:14Z, after the candidate was committed (01:36:42Z), so the list was right when it was seeded. `specs/001-stack-specialist-implementers` is listed correctly, because it now has a plan approval. plan.md D1 still says it has only a spec approval, so that sentence is stale. | No change in this phase. The landing re-probe (plan D7, T036) must pick up 021 and any later plan approvals, or the operator decides. |
| R1-05 | note | tooling/speckit/architecture-review.md:100-142, .claude/agents/architect-andy.md:22-24 | The procedure and the profile describe mechanisms that phases 3 and 4 deliver as if they already exist: `record-gate.sh architecture`, Renata's `architecture_receipt` and `architecture_digest`, the gate checks of `execution-status` and `landing-status`, and the orchestrator steps. This is acceptable as the target procedure. No feature has Andy yet (this one is in `architecture_legacy`), so nothing runs these stages before phase 3. | None. Phase 3/4 reviews should check that the text still matches what is built. |
| R1-06 | note | tooling/speckit/test/architecture-gates.test.mjs:124, :165 | Two refusal assertions match `/architecture/`. That pattern matches any problem that mentions architecture. Each fixture round is otherwise valid, so the only problem raised is the intended one, and the tests did fail red for the right reason. Still, a tighter pattern would pin the cause. | Optional: match the specific problem text ("does not list the architecture lens", "lists the architecture lens, but"). |
| R1-07 | note | tooling/speckit/extensions/squad/scripts/round.sh:19-31 | `round.sh` decides the lenses and the key from `.specify/feature.json` (`review-plan.mjs lenses`, `architecture-check.sh required`). It writes into the directory that `squad_evidence` resolves, and that one gives `SPECIFY_FEATURE_DIRECTORY` priority. This split predates the phase. I probed both directions: a mismatch is refused by `squad-status`, so it fails closed. | None for this phase. |

## Contract fidelity

- **Activation (D1, FR-010, refined in tasks.md).** `architectureApplies` (tooling/speckit/bin/architecture-evidence.mjs:166-196) reads the class
  and the legacy list and no squad round. Every consumer calls this one function, so they cannot disagree:
  `review-plan.mjs current|lenses` (tooling/speckit/bin/review-plan.mjs:227-240), `squadStatus` through
  `architectureFor` (squad/scripts/evidence.mjs:170-179), and `round.sh` through `architecture-check.sh required`.
  A malformed, duplicate or missing list makes `current` and `lenses` exit 1, makes `squad-status` refuse with
  "cannot decide", and makes `round.sh` open no round. All three are tested. `plan()` cannot switch Andy on for a
  class without him (`arch = (andy ?? flag) && flag`).
- **SC-003.** I generated `review-plan.mjs plan <op class>` at `753b212` in a worktree. It is byte-identical to
  today's output for `docs-only`, `bounded-op` and `bug-fix`, and the literals in the test match it. For this
  feature, which is listed in the legacy list, `current`, `lenses 1` and `lenses 2` are byte-identical between base
  `da18352` and the candidate. Baseline costs at `753b212` are 8/10/12/10 with 2/2/2 per extra phase and fix round,
  so the plan's table (+4/+1/+1) gives the 12/14/16/14 and 3/3 that the test pins.
- **squadStatus (D1, D4, FR-013).** I probed outside the repository by calling `squadStatus` on hand-made rounds.
  It refuses all of these: the key as the string `"true"`; reviewer `"architect-andy "` (trailing space); reviewer
  `"ARCHITECT-ANDY"`; key `null` for a feature without Andy; no applicability passed. It accepts a valid Andy
  round and key `false` for a feature without Andy (D1 allows that). The reviewer check applies to
  `lens-architecture.json` only. All callers reach `squadStatus` through the CLI (`status.sh`, `accept.sh`), and
  the CLI passes the applicability.
- **round.sh (T012, US2 scenario 3).** A feature without Andy gets exactly the old `input.json` fields (tested:
  keys `round, lenses, input_digest, base`). The `required` answer is matched exactly, and any other output stops
  the round.
- **Profile and procedure (T014, T015, FR-001-004, FR-012).** Provenance `53196e3f…` and the four adapted seams
  are stated. The governing sources are constitution I-III and IX, `docs/`, `contracts/`, spec and plan, and there
  is no ADR. All seven units of FR-012 are named with a boundary rule and a source. Apart from R1-03, the paths I
  checked exist: `crates/kitty-core`, `crates/kitty-stub`, `apps/{desktop,dashboard,storybook}`,
  `packages/*/src/contract`, `contracts/spec-kitty/PIN.json`, the four `docs/` files. The profile follows FR-001
  (it writes only its own records, never pushes or merges, and Renata and Vera keep their roles) and FR-004
  (inputs are limited to stage, round, feature, phase and decision-record paths, and the operator id is never
  copied).
- **sync-check (T017, FR-019).** `architect` is in `PROFILE_ROLES` (sync-check.mjs:97). The new test fails red
  because the role is not known and passes green.
- **FR-021.** `git diff --stat da18352 5cf5053 -- vendor packages apps crates contracts` and
  `git diff --stat origin/main...HEAD -- …` are both empty.
- **Tasks.** T006-T018 are ticked and the work is present. The only changed files outside the phase's task list
  are the red evidence (`red-commits`, `red-phase.log`), which the flow writes. T018's closing `tdd-check.sh 2`
  ran as commit `7075421`.

**Security lens.** The phase adds no secret, token, dependency or workflow permission. `evidence.mjs` now loads
`architecture-evidence.mjs` by a fixed path from the repository root. That is the same trust as the root's other
scripts. It spawns no process on the squad-status path, so the header's "starts no process" stays true. Every
undecidable case fails closed. The legacy list is a governance-reviewed bypass of Andy. It holds only directories
the probe finds, plus 012 for bootstrapping (see R1-04 for the re-probe). **Docs-hygiene lens.** I scanned the
added lines for sandbox or home paths, `human:` ids, e-mail addresses and bare issue numbers. I found only the
synthetic `fixture@example.invalid` and the test names that mention `human:`. The committed logs use `<tmp>`. The
only accuracy defect is R1-03.

## Test quality

- **Red.** `05e7c5e` holds only the three test files. In `red-phase.log`, all 21 new tests fail on assertions:
  `squad-status` returned `ok:true`, costs were `8` instead of `12`, and the sync-check problem was absent. None
  fails on a load or setup error. The other two failures are the environmental ones (R1-01).
- **After red.** `git diff 05e7c5e..5cf5053 -- tooling/speckit/test` makes two changes, and the green commit
  message explains both. The first is stricter: the "reviewer absent" case passed `undefined`, which fell back to
  the default `architect-andy` and so never omitted the field. It now uses `null` to mean "omit". The second is a
  refactor of `run()` with the same behaviour. Nothing was weakened, skipped or deleted.
- **Assertions.** Every test asserts exit codes and output from the real CLIs and scripts, run in temporary git
  repositories. There are no mocks, no conditional assertions, no `skip` or `only`, and no snapshot-only tests: the
  SC-003 literals are byte comparisons, as the task asks.
- **Coverage.** Each T006-T008 case has a test. US2 scenarios 1, 2, 3, 5 and 6 are covered. Scenario 4
  (refute, fix and verify unchanged) needs no new code. US6 is read-checked above. A malformed lens file was
  already refused before this phase. No `scaffold.sha` exists for phase 2.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `tdd-check.sh 2` (recorded in `tdd-check.json`, logs committed at `7075421`) | 5cf505383674b95bdb4d75271fb1a293c2ae3811 | fail: head_exit 1, final_tests_on_base_exit 1, red exit 1. The cause is the environment (R1-01). |
| `node tooling/speckit/bin/sync-check.mjs` | 5cf5053 (run at HEAD 7075421, same code) | pass, exit 0 |
| `node tooling/speckit/bin/sync-check.mjs` | 05e7c5e (red commit, worktree) | pass, exit 0 |
| `node --test tooling/speckit/test/{review-plan,architecture-gates,sync-check,architecture-evidence}.test.mjs` | 5cf5053 (HEAD 7075421) | pass, 110/110 |
| `npm run test:scripts` (main checkout, `node_modules` installed) | 5cf5053 (HEAD 7075421) | pass, 384/384, 0 skipped |
| `node --test scripts/hygiene/cargo-pins.test.mjs scripts/hygiene/rust-toolchain.test.mjs` (main checkout) | 5cf5053 (HEAD 7075421) | pass, 27/27 |
| `npm run hygiene` | 5cf5053 (HEAD 7075421) | exit 1, 5 `private-repo-ref` findings, all in Markdown flow records from before this phase (approvals.md:7-9, triage line 13, phase-1/operator-accepted.md:5). These are expected until triage 011 is on main (SC-004, plan Constitution Check VII). None is new. |
| `bash tooling/speckit/install.sh` (disposable worktree) | 5cf5053 | exit 0, its own sync-check passes, one byte of drift (R1-02) |
| `review-plan.mjs plan <op class>` at 753b212 against the candidate (worktrees) | 753b212 / 5cf5053 | identical for all three op classes |
| Legacy-list probe over `refs/remotes/origin` | 512e97a (origin/main) | 14 directories found (R1-04) |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | — | not run: the phase changes no Rust |

## Earlier findings

None. This is round 1 of phase 2.
