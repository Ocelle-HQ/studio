---
phase: 4
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 750a4c01302bac3c19ded6f288264c8426bd1b69
head: 796fb65e9700d802451bdd30ac5d1137827cd42f
tdd_check: fail
lenses: [security, ci-perf, frontend]
---

# Phase 4 review, round 1

Scope: T053–T061 (`## Phase 4: Plant leg and proof (US3)`). T062/T063 are landing-pass work and are not judged here.
Lenses: `security` and `ci-perf` from `review-plan.mjs phase 4`, plus `frontend` added by the orchestrator. Architect
Andy does not apply to this feature (orchestrator), so no receipt is bound.

There is exactly one blocking finding, R1-01, which is tdd-check's check 2. It is the **only** blocking item in this
round. Every check I ran passed on the candidate, and check 1 (the red) holds.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | red-first | ci-perf | specs/005-rust-crate-rename/reviews/phase-4/tdd-check.json:1 | tdd-check status `fail` on check 2 only, verbatim: "the final tests pass against the code from before the phase: they do not test the change" (`final_tests_on_base_exit` 0). I reran `tdd-check.sh 4` at HEAD 796fb65e in a disposable worktree and got the same status, the same problem text and the same red record. The cause is structural: phase 4 changes only `scripts/hygiene/hygiene.test.mjs` and `gates/plants/hygiene/plant.json`, and both fall under `test_pathspec`, along with evidence under FEATURE. So the final-tests overlay on base equals HEAD and passes (tasks.md:78, T061 at tasks.md:372, Notes Q3 (a)/Q5 (a)). Check 1 holds: red 993ca133, exit 1, and the descriptor test fails because the expected list lacks `[old-crate-name] plant-hygiene-crate-name.txt` (red-phase.log:1951-1972). | No code change. This is the gap that tasks.md says the operator accepts at gate "phase 4" with `.specify/extensions/story/scripts/accept.sh 4`, offered after this first round because it is the only blocking item. Until that acceptance is recorded, the phase cannot be approved. |
| R1-02 | note | contract-fidelity | security | specs/005-rust-crate-rename/evidence/history-and-untouched.txt:5-29 | T058 and SC-004 (spec.md:280) as written, "`git diff --quiet BASE HEAD -- kitty-specs .kittify vendor`" with BASE=eb8abcca, are **not** met: exit 1, 4 files under `kitty-specs/mission-shell-01M50D2J/`. The evidence records this exit honestly and does not present it as a pass. It also gives the cause, which I verified independently. The 4 files come from main's ffdf0fac (009 #68), which is reachable from fd58bb47. `git log --no-merges eb8abcca..HEAD ^fd58bb47 -- kitty-specs .kittify vendor` lists no commits. Each of the branch's merges (0dad7002, 5877839d, 4019ae03) leaves these paths identical to its main parent. `git diff --quiet fd58bb47 HEAD -- kitty-specs .kittify vendor` prints unchanged. So the mission itself changes 0 files there, and the evidence handles the deviation correctly. The same pattern appears in T057 (tests-kept.txt:55-75): Node test count 86 on BASE and 88 on HEAD, with the 2 extra tests from 7b9f35a6 (010 #74). I verified that 7b9f35a6 is reachable from fd58bb47 and not from eb8abcca. | None for this phase. Whoever owns tasks.md/spec.md should note that "the base commit" in SC-004 and T058 effectively means "main as last merged" once main has been merged into the branch. The landing pass should re-run this comparison against the merge parent created by T062. |
| R1-03 | note | test-quality | security | gates/plants/hygiene/plant.json:395-405; scripts/hygiene/crate-names.mjs:62 | T055 says "No checked name is committed". That holds today: the generator assembles `'kitty'+'-core'` at run time. Nothing enforces it, though. In a disposable worktree I replaced the split with a literal old crate name. Both the descriptor test (88/88 pass) and `node scripts/check-hygiene.mjs` (0 findings) still passed, because `crate-names.mjs` excludes `PLANT_FILE` under FR-010 item 7. That exclusion is by design. | None required. A future descriptor-test assertion that no group-A name appears literally in plant.json would make T055's sentence enforced rather than inspected. |

## Contract fidelity

- **T053**: `base.sha` = 750a4c01 is committed (2c60d10c). There is no `scaffold.sha` and no `tdd-exempt.md`, as tasks.md:334 requires.
- **T054** (red 993ca133, tests only, signed off): `hygiene.test.mjs:870` appends `'[old-crate-name] plant-hygiene-crate-name.txt'` after the SECURITY.md entry. `:876` adds `plants[29]` to the generated-target loop. `:928` raises `plants.length` to 30. plant.json at base has 29 legs (counted: `git show 750a4c01:gates/plants/hygiene/plant.json` → length 29), so index 29 and length 30 are correct under the operator-approved tasks-only fix. The `kitty-desktop` allow-list comment and loop are untouched (the diff touches only the three lines above). `git diff 993ca133..HEAD -- scripts/hygiene/hygiene.test.mjs` is empty, so the test was not weakened after red.
- **T055** (green c5b38b31): one leg appended at index 29 (plant.json:394-405). `gate: "hygiene"`. The same `ciCommand` as every other leg, which the test asserts with Set size 1. `expectFailPattern` is exactly `[old-crate-name] plant-hygiene-crate-name.txt`. One overlay: target `plant-hygiene-crate-name.txt`, a `generated` description, and the generator exactly as research R7 specifies. No production code changed: the phase diff touches only plant.json, the test, tasks.md ticks, evidence and review records.
- **FR-012 / US3-4 boundary**: `crate-names.mjs` prints `FINDING [old-crate-name] plant-hygiene-crate-name.txt:1: …`, which contains the leg's pattern. My own `gate-proof local --only hygiene` run confirmed that the planted run fails on this pattern (see Checks).
- **T056**: the evidence shows hygiene ok, 30 legs, and rust ok, 3 legs, on c5b38b31. I reproduced both on 796fb65e. The code is the same as c5b38b31: the later commits add only evidence and review files.
- **T057**: SC-002 holds. BASE has 242 Rust tests and HEAD has 246. No BASE test is missing, and the 4 additions are T023–T025. No new `#[ignore]`. The only new Node test file is `crate-names.test.mjs`. The Node count deviation is explained in R1-02.
- **T058**: see R1-02. The rename listing shows 44 `R` and no `A`; the T023–T025 tests went into existing renamed files, and the evidence says so. `--follow` reaches 485ba73b, which is from before the move.
- **T059**: the evidence follows the task. The curls are bounded, the SSE first frame was received, both runs exited 0 on SIGTERM, and the host line is recorded as "not run until #20". I did not re-run the README stub commands; phase 4 changes no Rust, and the rust gate below ran green.
- **T060**: the first hygiene run was discarded because pnpm 11 auto-installed during it, and the evidence says so (hygiene-and-rust-head.txt:487-490). The rerun used `pnpm_config_verify_deps_before_run=false`, which is the value `.github/workflows/ci.yml:57,230,272` sets for the CI hygiene jobs. So the rerun reproduces CI, and recording the discarded run instead of hiding it is correct. My own run with the same setting reproduced the result: 0 findings, 1537 + 13 passing, no `[old-crate-name]`. The workspace `node_modules` stayed at the 6 locked-fetch packages, so nothing was auto-installed.
- **T061**: the evidence is redacted, with no `/tmp/`, `/home/`, `/root/` or `/Users/` in any added line of the phase diff. tdd-check status and the problem text are quoted verbatim and are not presented as passed.
- **Lens security**: there is no secret, token or address in the descriptor; its email check holds. The supply chain is unchanged, and `vendor/` and `.kittify/` are untouched by the mission (R1-02). The leg widens what turns the hygiene gate red; it does not narrow what may merge.
- **Lens ci-perf**: the new leg uses the shared `ciCommand`, so no new job and no required-check change. Its cost is one more hygiene plant run, about 702 s of total leg time in my local run, which matches the evidence's 725 s. The only check that did not count as success is R1-01's check 2, and it is reported as a failure.
- **Lens frontend**: no Lit, Svelte or Ocelle file is changed in this phase, and there are no findings.
- **Constitution**: VII holds (redaction; hygiene passes). VIII holds: there is a red commit alone before green, and check 2's failure is reported as a failure. IX: nothing is approved here. X holds: all six phase commits are signed off and use conventional subjects.

## Test quality

- Only one test changed, "the plant descriptor names the unique label and commits no token literal". It failed at red for the right reason, an assertion on the missing leg (`ERR_ASSERTION`, deepEqual diff showing the missing last entry). It was not a setup error: no SKIPPED line, exit 1, not 2.
- It was not weakened after red, and it has no conditional assertions, skip/only or swallowed errors.
- I mutation-checked it in a disposable worktree that was never committed. Each of these turned the test red (87 pass, 1 fail):
  - the generator writes another file;
  - a different `expectFailPattern`;
  - a different `ciCommand` on leg 29;
  - the leg removed.
- A literal checked name in the generator does not turn it red (R1-03).
- US3-4's acceptance scenario, that the gate fails naming file and line, is covered by the plant proof rather than a unit test. The crate-names detector tests themselves are phase 3's.

## Checks run

All checks ran on candidate **796fb65e** (HEAD). It has the same code as c5b38b31, as `git diff c5b38b31 796fb65e` shows: only FEATURE evidence, tasks.md and review files changed. They ran in disposable detached worktrees under the session scratchpad, with a fresh `CARGO_TARGET_DIR`.

| Command | Candidate | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 4` (rerun because the committed `tdd-check.json` head is 40642f8a) | 796fb65e | `fail`: check 1 holds (red 993ca133, exit 1); check 2 fails, "the final tests pass against the code from before the phase: they do not test the change"; head_exit 0 |
| `node --test scripts/hygiene/hygiene.test.mjs` (after `locked-fetch.mjs yaml ajv`) | 796fb65e | pass, 88/88, 0 skipped, 0 todo |
| `node scripts/gate-proof.mjs local --only hygiene` | 796fb65e | exit 0, `hygiene ok (planted exit 1, 701619 ms)` |
| `node scripts/gate-proof.mjs local --only rust` | 796fb65e | exit 0, `rust ok (planted exit 1, 80040 ms)` |
| `cargo fmt --all --check` | 796fb65e | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | 796fb65e | exit 0 |
| `cargo test --workspace --frozen` | 796fb65e | exit 0; 245 passed, 0 failed, 1 ignored (`change_relay_latency`, NFR-003 measurement, from before this phase; phase 4 changes no Rust) |
| `pnpm hygiene && pnpm test:scripts && pnpm test:terminology` with `pnpm_config_verify_deps_before_run=false`, no workspace install | 796fb65e | exit 0; `hygiene: 0 finding(s)`; test:scripts 1537 pass / 0 fail / 0 skipped; terminology 0 findings, 13 pass; 0 `FINDING` lines; crate-names tests present and passing |
| Mutation checks of the descriptor test (disposable worktree, not committed) | 796fb65e | see Test quality |
| README stub commands (T059) | — | not run by the reviewer: there is no Rust change in this phase, and the evidence on c5b38b31 stands |
| `verdict.sh 4` | — | not run: the orchestrator told me not to commit, and `verdict.sh` judges committed files only |

## Earlier findings

None. This is the first round of phase 4.
