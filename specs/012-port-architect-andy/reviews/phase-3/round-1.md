---
phase: 3
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: e76f4886df3598f3273b7b39995b41ccc7786b8e
head: e2ff0aa5340b0ded30cf4905fdeed76e7e809e0b
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 3 review, round 1

This round reviews phase 3 (User Stories 3, 4 and 5: gates for post-task, phase and landing receipts) of
`specs/012-port-architect-andy`. The class is `governance-security`, and `review-plan.mjs current` gives the lenses
`security` and `docs-hygiene`. The phase base is `e76f488`, the re-approved plan with the 2026-12-22 option-(a)
amendment. The red commit is `70841b2` and the candidate is `e2ff0aa`. HEAD is `bcdb88b`
(`chore(phase-3): red/green check`), which only adds evidence files: `git diff --name-only e2ff0aa bcdb88b` lists just
`tdd-check.json` and the three `check-*.log` files under `reviews/phase-3/`. `tdd-check.json` records `head` `e2ff0aa`,
which has the same code as HEAD. Phase 2 round 1 did the same: I did not rerun `tdd-check.sh`, because a rerun would
only rewrite its own evidence for identical code.

`tooling/speckit/bin/architecture-check.sh required` prints `{"applicable":false}` for this feature. That is the D1
legacy rule: 012 implements Andy and is not reviewed by him. So this round binds no receipt, and step 5's Architect
Andy check does not apply.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | specs/012-port-architect-andy/reviews/phase-3/tdd-check.json | `tdd-check.sh 3` gives `status: fail`, with `head_exit 1`, red exit 1 and `final_tests_on_base_exit 1`. In `check-head.log` the only failures are `scripts/hygiene/cargo-pins.test.mjs` test 9 (line 405) and `scripts/hygiene/rust-toolchain.test.mjs` test 5 (line 801). Both come from the known worktree gap (#63): the tdd-check worktree has no `node_modules`, so `scripts/check-hygiene.mjs` cannot import `yaml`, and the test sees empty output (`actual: []`). The same two tests fail in `check-red-phase.log` and `check-final-tests-on-base.log`. In the main checkout they pass (27/27 at the candidate). The gap is in the environment, not in this phase. The operator accepted it in writing for phases 1 and 2 (`reviews/phase-1/operator-accepted.md`, `reviews/phase-2/operator-accepted.md`). I checked for a phase-3 acceptance: `reviews/phase-3/` has no `operator-accepted.md`, and `approvals.md` has no row for it. | Either the operator accepts the environmental TDD gap for phase 3 in writing at the phase gate, as for phases 1 and 2, or the check is rerun once the #63 fix is on this branch and records `pass`. |
| R1-02 | blocking | tooling/speckit/bin/record-gate.sh:52-76 | Plan D11 says `record-gate.sh` refuses "receipt K that is missing, uncommitted or invalid". The `architecture` mode checks K only for presence, committed bytes, `human:`, its redaction and the format and pin of `architectureReceipt` (line 74). It never runs the validator's D3 history rules (`history()`, architecture-evidence.mjs:384, which `cli()` runs at :285): added alone, never changed, never deleted. I probed this in a disposable fixture repository built from the candidate's scripts. I committed a phase receipt together with another file. `architecture-evidence.mjs phase-status <feature> 1` refused it with exit 2: "was not added alone: commit … also changed other files". `record-gate.sh architecture phase-1 1 ARCH-001=overrule` then exited 0 and committed `architecture-1-decision.md`. The gate implements a weaker rule than the plan, and it leaves an append-only operator record that binds an invalid receipt. Today's tests do not catch it: the record-gate tests (architecture-gates.test.mjs:371-448) cover only missing and uncommitted receipts. | Make the `architecture` mode refuse a receipt that the validator refuses under D3, for example by running the same history check (export it, or run the validator's checks for the stage) before anything is written. Add the case test-first: a receipt not added alone, and a receipt changed after its commit, must give exit 2 with no record and no commit. Record the red commit as `fix-1` in `red-commits`. |
| R1-03 | note | tooling/speckit/bin/record-gate.sh:105, .specify/extensions/story/scripts/common.sh:187 | Departure 1. `record-gate.sh` (tasks check), `verdict.sh` and `units.sh` call `architecture-evidence.mjs` directly, where T025, T026 and T028 and plan D5 and D6 name `architecture-check.sh`. On the merits this is sound. The wrapper resolves the feature only from `.specify/feature.json`, while these scripts judge the feature of `SPECIFY_FEATURE_DIRECTORY` first, so calling the wrapper could judge another feature's receipts. Modes, arguments and exit-code handling are those of contracts/cli.md, and the program is the one the wrapper execs. The commit body and the header comments state the departure, but plan D5 and D6 and the task text still name the wrapper. | Optional: when the plan or tasks are next amended, note that these callers run the validator the wrapper execs with their own feature directory. |
| R1-04 | note | tooling/speckit/test/architecture-gates.test.mjs:595-616 | Departure 2. After the red commit, the second half of this T020 test was replaced (`git diff 70841b2..e2ff0aa`), and the green commit body gives the reason. The old half wrote a second receipt over an unbound stale one, which `phase-input` correctly refuses with exit 3 (D3, stale partial round). So it tested a state the plan forbids. The new half builds the clean case in its own repository and adds a code commit after the acceptance. That proves the receipt is judged at the accepted round's head and not at HEAD, which is stricter. The red evidence still holds: the test failed at red on its unchanged first half (red-phase.log:2462, `0 !== 1` at line 602, the stale case). The final test also fails on base (check-final-tests-on-base.log:2462). The new positive half alone would pass on base, as any positive case does. | None. |
| R1-05 | note | tooling/speckit/extensions/story/scripts/common.sh:252, tooling/speckit/extensions/story/scripts/units.sh:50, tooling/speckit/bin/architecture-evidence.mjs:265, tooling/speckit/bin/scope-check.sh:33-43 | Departure 3. Four behaviours are stricter than the plan, and each is fail-closed and consistent with the contract. (a) `verdict.sh` treats exit 4 for a `reviewer-renata` round as a problem. This matches the review procedure: exit 4 means stop and write no round. My probe confirmed it for a `changes_requested` round. (b) `units.sh` reports `invalid (<reason>)` for refusals other than missing, stale or blocking, for example a non-hex accepted-round head (probed). The D6 line format is kept for the three named states. (c) `--head` requires a commit whose full SHA starts with the given hex. My probes found that a hex-looking branch name pointing elsewhere, an annotated tag object SHA, uppercase hex, a repeated `--head` and an extra argument each exit 2 with nothing on stdout. (d) `scope-check.sh` denies the decision-record glob to every role. Plan D8 lists `operator`, `review`, `landing` and `architecture`, but its stated rule is "No role is allowed it". Because `*` matches `/` in `[[ == ]]`, a role such as `triage` (`triage/*`) could otherwise match a nested decision path. My probe confirmed that the `architecture`, `implement`, `planner`, `review`, `landing` and `triage` roles are each refused a decision record. | None. |
| R1-06 | note | tooling/speckit/extensions/story/scripts/summary.sh:19 | Departure 4. With `set -euo pipefail` (common.sh:3), the `sed` of a missing `tdd-check.json` makes `summary.sh` exit 2. This line was unchanged at base `e76f488`, and no phase-3 task covers it. Leaving it is in scope. | Optional: fix in a later op, test-first. |
| R1-07 | note | tooling/speckit/test/architecture-gates.test.mjs:628, :644 | Departure 5. The two T021 `landing-status` cases passed at red (red-phase.log:2516, :2522, `ok 30` and `ok 31`). They cover phase-1 behaviour (`landing-status` already judges HEAD, as the plan amendment says), so they act as regression guards for D7 and not as red tests for new code. They assert exit codes and refusal text, so they can fail. | None. |
| R1-08 | note | tooling/speckit/bin/record-gate.sh:67, :70 | Security lens. The inline validator step runs `git` and `bash` from `PATH`, while `architecture-evidence.mjs` resolves both from fixed system locations (phase 1 R1-04). The rest of `record-gate.sh` already runs `git` from `PATH`, and every call asks the human (`settings.json` `ask`), so this adds little exposure. | Optional: reuse fixed locations, or call the validator's own helpers when fixing R1-02. |

## Contract fidelity

- **`phase-status` judged head (T042, T043; D6 amendment; contracts/cli.md).** `architecture-evidence.mjs:239-266`
  parses `--head` only after the phase of `phase-status`. It accepts 7 to 64 lowercase hex characters that resolve
  to a commit whose full SHA starts with the value. It refuses everything else with exit 2 and no stdout, before any
  other work. The lookup of the round's `head` is removed, and `candidate = judged || head`. Other modes refuse
  `--head` as a usage error. The wrapper forwards every argument after the mode (`architecture-check.sh:32-34`).
  Probes and the T042 tests agree.
- **Tasks gate (T025, D5).** For every choice except `reject`, `record-gate.sh:104-107` runs `execution-status` for
  the gate's feature and refuses on any non-zero exit. That includes exit 4 and a mistyped `approved`, both probed.
  A feature without Andy prints `{"applicable":false}` with exit 0 and passes unchanged. The check runs after the
  operator-id check, so it cannot record without an id.
- **Decision record (T025, D11).** The record has the D11 layout. It is committed alone with `git commit -s -- <file>`
  under `docs(gate): architecture <stage> <K> by the operator`, and the validator reads it back (tests 12 and 13). The
  script refuses an existing file, tracked or untracked (probed), a duplicate id, an id that is not a blocking
  finding, an operator-routed id left undecided, and a note that the redactor changes. Stdout names only the feature,
  the file and the id lists. The gap is the "invalid" receipt refusal (R1-02).
- **`verdict.sh` (T026; D6 and the amendment).** `story_andy_round_problems` (common.sh) handles a
  `reviewer-renata` round as follows. It requires both fields and runs `phase-status N --head <round head>`. It
  refuses a refusal without JSON (stale, missing or invalid; probed for a stale receipt in a `changes_requested`
  round). It requires the printed `file` and `digest` to equal the binding. It accepts exit 2 with JSON (blocking)
  only when the round is not approved, and requires one blocking row per ARCH id that is not overruled. For an
  approved operator round it requires exit 0. If applicability cannot be decided, the result is a problem. The row
  pattern is widened in both `verdict.sh` and `summary.sh` (T027).
- **`units.sh` (T028).** The operator-accepted branch runs `phase-status N --head <accepted round head>` and prints
  `phase N: accepted by the operator but architecture receipt <file> is <state>`. The phase stays incomplete.
  `accept.sh` is unchanged.
- **`scope-check.sh` (T030, D8).** It has six spelled-out receipt globs, the role `architecture` (receipts only, with
  decisions denied), receipts denied to `review`, `implement`, `planner` and `landing`, and decision records in
  `operator` and in every denied list.
- **`fold-history.sh` (T031, D12).** Commits that add a receipt or decision record are found with `:(glob)` pathspecs
  and kept together with their parents. After the fold, each kept commit's changed paths and subject are compared,
  and every kept commit's tree is checked by the existing loop. A design fold over such a commit dies with exit 2
  before anything is built. The header comment is updated.
- **`.claude/settings.json` (T032).** The only change is the added allow rule
  `Bash(tooling/speckit/bin/architecture-check.sh:*)` (settings.json:40). `record-gate.sh` stays in `ask` (:62).
- **Decision records only through `record-gate.sh`.** Every scope role is refused the path (probed). The validator
  requires an added-alone commit under record-gate's subject, and settings.json asks the human on every call. As plan
  IX states, the protection is procedural, not cryptographic.
- **Commands (T029).** The review procedure binds `architecture_receipt` and `architecture_digest` from
  `phase-status N` at HEAD, stops on exit 4 or on a refusal without JSON, and copies the ARCH blockers that are not
  overruled. The fix procedure fixes ARCH blockers test-first and never decides operator-routed ones. The installed
  copies are byte-identical (`cmp` of the four story scripts; `sync-check.mjs` passes; `install.sh` in a disposable
  worktree leaves no diff).
- **Tasks.** T019 to T033, T042 and T043 are all ticked, and their work is present. Nothing outside the phase changed.

**Security lens.** No secret, dependency, workflow or CI change. The one permission change is a read-only validator
allow rule, and the operator-decision script stays in `ask`. Every new gate fails closed: an undecidable
applicability, a refusal without JSON, a bad `--head` and a missing node or validator all refuse. The weaker
"invalid receipt" refusal (R1-02) is the one gap in what may merge. **Operator id.** At the candidate, `git grep` finds
`MOES-Media` only in `approvals.md`, `reviews/phase-{1,2}/operator-accepted.md` and the triage record, all Markdown
flow records from before this phase. The phase-3 diff and evidence logs contain none, and the tests use a synthetic
`fixture-operator`. **Docs-hygiene lens.** The added prose, comments and logs contain no home, temporary or sandbox
path (the logs use `<tmp>`), no private reference, personal data or bare legacy issue number. The tests build their
home-path fixture without a literal path.

## Test quality

- **Red reasons.** The 33 new tests that were expected to fail all failed at red `70841b2` on assertions about missing
  behaviour (red-phase.log:1645-1841 for T042, :1940-2693 for T019, T020, T022 and T023). Examples: a stale verdict
  at HEAD (:1645), a non-hex `--head` accepted with exit 0 (:1785), `tasks approve was recorded without a receipt`
  (:1940), a verdict that was valid without the binding fields (:2092), and a summary count of 1 instead of 2 (:2371).
  None was a setup error.
- **Weakening.** The only test change after red is R1-04, which is stricter and comes with a reason. No skip, only,
  conditional assertion or swallowed error was added.
- **Coverage.** Every T019 to T023 and T042 bullet has a case. R1-02's invalid-receipt refusal has none.
- **No scaffold** (`scaffold.sha` absent).

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 3` (committed evidence; not rerun, see intro) | e2ff0aa5340b0ded30cf4905fdeed76e7e809e0b | fail: `head_exit 1`, `final_tests_on_base_exit 1`, red exit 1. The only HEAD failures are the environmental ones (R1-01). |
| `npm run test:scripts` (main checkout) | bcdb88b (same code as e2ff0aa) | pass, 419/419, 0 skipped |
| `node --test tooling/speckit/test/*.test.mjs` | bcdb88b (same code as e2ff0aa) | pass, 158/158, 0 skipped |
| `node --test scripts/hygiene/cargo-pins.test.mjs scripts/hygiene/rust-toolchain.test.mjs` (main checkout, `node_modules` installed) | bcdb88b (same code as e2ff0aa) | pass, 27/27 |
| `node tooling/speckit/bin/sync-check.mjs` | bcdb88b (same code as e2ff0aa) | pass, exit 0 |
| `bash tooling/speckit/install.sh` (disposable worktree, removed afterwards) | bcdb88b (same code as e2ff0aa) | exit 0. Its sync-check passes, and `git status` afterwards is empty: no drift. |
| `npx eslint --max-warnings 0` on both test files and `architecture-evidence.mjs` | bcdb88b (same code as e2ff0aa) | pass, exit 0 |
| `npm run hygiene` | bcdb88b (same code as e2ff0aa) | exit 1, with 7 `private-repo-ref` findings, all on the operator id in Markdown flow records from before this phase (approvals.md:7-10, phase-1 and phase-2 `operator-accepted.md:5`, triage line 13). The plan's Constitution Check (VII) expects these until triage 011 is on main. This phase adds none. |
| Reviewer probes (fixture repositories built from the candidate's scripts, outside the repository, deleted afterwards) | bcdb88b (same code as e2ff0aa) | `--head` boundaries, the tasks gate on exit 4, verdict on exit-4 and stale bindings, units on an invalid head and exit 4, scope-check on decision records for six roles, and record-gate on an untracked record and on a receipt not added alone. Everything behaved as the contract says except the last (R1-02). |
| `shellcheck` on the changed shell scripts | — | not run: `shellcheck` is not installed in this environment |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | — | not run: the phase changes no Rust |

## Earlier findings

None: this is the first round of phase 3.
