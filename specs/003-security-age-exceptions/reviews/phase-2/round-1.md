---
phase: 2
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 88f0b81fcad4abaf3b2ce810d7a4d36036469bb4
head: 32a11a4d9bd5c9d0f87d28915c120788cc979df3
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene]
---

# Phase 2 review, round 1

Candidate code: `024295ac01caafabfe42a127d55efa727eed26a3`. HEAD `32a11a4` adds only the red/green check outputs
(`git diff --stat 024295a..32a11a4` lists only `tdd-check.json` and the four `check-*.log` under `reviews/phase-2/`).
The committed `tdd-check.json` named head `024295a`, not HEAD, so I reran `tdd-check.sh 2` at `32a11a4`. It reports the
same status and problems. Its outputs are committed with this review.

Summary: the online gate, the clients, the Cargo age check and the helpers are carefully built. They fail closed, every
check runs, the pool and the deadline are bounded and injectable, and the three plants prove the gate here and in CI.
R1-09 is resolved. Of the blocking rows, R2-01 to R2-04 come from checks that fail or could not run for causes outside
this phase's code (the same environment causes as phase 1, triage 011, and the main-API conflict). Each needs an outside
change, the landing step, or the operator's written acceptance. Two blocking rows concern this phase's own work: a
design question on how necessity is checked online (R2-05, which needs an operator decision), and an inaccurate CI
timing record (R2-06).

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2-01 | blocking | reviews/phase-2/tdd-check.json; check-final-tests-on-base.log:1163, 1201, 1239, 1497 | TDD-check problem "final tests on base: unusable red evidence (exit 2, expected assertion exit 1)". At base, the four new library test files cannot import `osv.mjs` and `check.mjs`, which did not exist yet. This is the same tooling limit as R1-01. The scaffold lane is the real evidence, and it is good. Against scaffold `e41c9fc` (exported signatures that throw "not implemented", no behaviour, no test file), every final test file fails by assertion with exit 1: `check-final-tests-on-scaffold.log` shows 18 failures in osv, 46 in check-online, 7 in cargo-age, 21 in check-helpers and 4 in supply-chain-gate. | No change to this phase's code. Either the operator accepts this gap in writing (base exit 2 together with a good scaffold lane), or `tdd-check.sh` learns about scaffolds (missions 011/014, per the operator notes). Then rerun the check. |
| R2-02 | blocking | reviews/phase-2/tdd-check.json; check-head.log:564, 894; check-head.log:14-15, 895 | TDD-check problem "tests fail at HEAD (exit 1)". Two failures, neither in a file this phase changed: `scripts/hygiene/cargo-pins.test.mjs` and `rust-toolchain.test.mjs` get no findings because the clean worktree has no `yaml`. They fail the same way at base (`check-final-tests-on-base.log`:564, 894). The missing install also makes the runner skip 19 of 51 files, among them `gate-proof.test.mjs`, which this phase changed. I proved that change myself (Test quality). In my rerun the cargo lane passed (`check-head.log`:3170). In the previous run, and in my own full `cargo test` in this checkout, the known supervisor flake (`crates/kitty-core/src/supervisor/mod.rs:705`) failed. It passed 5 of 5 times when run alone. | No change to this phase's code. Either `yaml` is installed in the runner's clean worktree (missions 011/014) or the operator accepts these failures in writing. Then rerun the check. |
| R2-03 | blocking | approvals.md:7-9; reviews/phase-1/operator-accepted.md:5; reviews/spec/check-1-fixes.md:3; triage/003-security-age-exceptions.md:13 | `pnpm hygiene` exits 1 at the candidate on exactly six `private-repo-ref` findings, all of them the recorded operator id in flow records. The `security-age-exception` rule reports nothing. tasks.md § Landing condition moves this to landing, after triage 011 (an operator decision relayed by the orchestrator). A failing check still blocks an approval. | Land triage 011 on `main`, merge `main` at landing as tasks.md § Landing condition says, and rerun `pnpm hygiene`. Alternatively, the operator accepts the gap for this phase in writing. Nothing to change in this phase's files. |
| R2-04 | blocking | PR #92 CI run 50910758005 at `32a11a4` (and 50910191424 at `024295a`); `scripts/check-hygiene.mjs` line 224 on the merge ref | The T036 independent test ("CI on the pull request is green except the triage 011 dependency") is not met. The checks API (read-only) shows `Gate: eslint` failing at both candidates with the annotation `scripts/check-hygiene.mjs:224 'parseYaml' is not defined`. That is the main-API conflict (#55) on the PR's merge ref, not triage 011. `Gate: hygiene` exits 2, and `Gate: proof (hygiene)` fails. I did not run the hygiene proof leg (`node scripts/gate-proof.mjs leg --gate hygiene`); it is moved to the landing condition. All three items are in tasks.md § Landing condition. Every other gate and proof leg that completed passed, including `Gate: supply-chain` (10 s) and `Gate: proof (supply-chain)` (13 s) at `32a11a4`. | At landing, as tasks.md § Landing condition says: merge `main`, fix the `configFindings` call test-first, run the hygiene proof leg, and get `Gate: all` green. Alternatively, the operator accepts these items for phase acceptance in writing. |
| R2-05 | blocking | scripts/supply-chain/check.mjs:328-334 (with :299-311 and :318-325) | Design question, escalated. The online necessity check (`fix available`) runs on the **recorded** `evidence.affected`, while the online patched-version check runs on the **live** record. An entry written by hand with narrowed recorded ranges therefore passes the gate even when the live record shows an old patched release on the same line. Probe (disposable, not committed): the entry `fixme@1.2.5` has recorded range `[0, 1.2.5)`, the live record has `[0, 1.2.0)`, and the registry has `1.2.0` years old. The result is exit 0, with only "differs from the recorded evidence in affected (it still supports the entry: printed, not failed)". Spec § Necessity says "(same rule, same evidence)", and the code follows that wording. But the same section says "an exception is only for a fix that cannot be had any other way". FR-009 also requires the online check to fail when the necessity rule fails, and Q6 passes only differences that "still support the entry". The two readings conflict. Under the live record, this entry is not necessary. | Operator decision. Either (a) `checkFixAvailable` also evaluates the live record's blocks for the package and refuses when either shows a fix available, done test-first with a red test like the probe, or (b) the operator records in writing that online necessity uses only the recorded evidence, and docs/ci.md § Security age exceptions says that a narrowed recorded range shows up only as a printed difference. |
| R2-06 | blocking | docs/ci.md:210, 212-215; specs/003-security-age-exceptions/tasks.md:104 (T037) | The recorded CI times misstate the run. docs/ci.md records `Gate: hygiene` in run 50908245962 as "failure (findings, ran to completion)" and gives 21 s, and T037 says the hygiene job "runs to completion even with the known operator-id findings, so its time is valid". The check run (id 157145940679) says otherwise: the job ended with "Process completed with exit code 2". That is the `parseYaml is not defined` crash on the merge ref, which tasks.md § Landing condition itself says that run showed. A findings failure would be exit 1. So the 21 s is the time of a crashed rule, not a measured hygiene run. Also, docs/ci.md:213 says "eslint errors since fixed", but `Gate: eslint` still fails at `024295a` and `32a11a4` (R2-04). | Correct docs/ci.md and T037. The hygiene row should say exit 2 (the main-API conflict on the merge ref, not the findings), and its time should be marked pending like the `all` wall clock. The eslint sentence should say what remains (the `parseYaml` conflict, fixed at landing). |
| R2-07 | note | scripts/supply-chain/check.mjs:294-296, 286, 313 | Strings from remote answers and from entries are printed raw. The `::warning` listing is escaped, but other lines are not. Probe: a live OSV record with `withdrawn: "2026-12-01\n::error title=x::injected"` printed a separate `::error` workflow-command line. The impact is low: the job has `contents: read` and no secret, a command cannot change the exit code, and the hosts are fixed. A poisoned answer can still forge annotations or send `::stop-commands::`. | Optional: pass every printed line through the same `%`, CR and LF escaping as `escapeData` (or strip CR and LF), with a test. |
| R2-08 | note | scripts/supply-chain/check.mjs:393 | When the index read for a crate could not be verified (probe: HTTP 500), the run exits 2 correctly, but it also prints "cargo: 1 crates at least 14 days old". The unverifiable crate is not counted as failed. | Optional: count could-not-verify crates and say so in the summary line. |
| R2-09 | note | eslint.config.mjs:124-126 (507338e) | Judged as asked: the config change is acceptable. It adds `Response`, `AbortController` and `setImmediate` as readonly globals to the existing Node-scripts block (`**/*.{mjs,cjs}`). That block already lists `fetch`, `AbortSignal`, `setTimeout` and `structuredClone`. All three are real Node 22 globals that the new code and tests use (for example `new Response` in the test fakes, and `AbortController` in `osv.mjs:74`). No rule is disabled or loosened, and no `eslint-disable` is added. `pnpm lint` passes locally at the candidate. The rest of 507338e removes unused parameters, which changes no behaviour. | None. |
| R2-10 | note | reviews/phase-2/red-commits; 8d2ae01, 92ed207 | The post-green defect fix is test-first but not recorded by `red.sh`, which takes only `phase` and `fix-N` labels. I checked it myself. At `8d2ae01` the new test fails ("unexpected error: TypeError ... reading 'package'", exit 2 against expected 1). With the final test and the pre-fix `check.mjs` of `361e742` it still fails. `92ed207` also changed that test after its red commit: it drops `!r.all.includes('undefined')`, which also matched the correct phase 1 message "kind undefined is not advisory or linked", and adds two precise assertions (no `undefined:undefined@undefined` identity, no `publish time mismatch`). The reason is given in the commit. The replacement is narrower on that one substring and stricter on the online path. I accept it. | None. For the tooling: a red label for out-of-band defect fixes would let `tdd-check.sh` verify them. |
| R2-11 | note | scripts/supply-chain/check.mjs:282-287 | R1-09 is resolved. The online check refuses a `published` that differs from the registry's ("publish time mismatch"), the unit tests cover it, and the plant proves it on the real registry (`npm:semver@7.8.5: publish time mismatch`, in my proof leg run and in CI). | None. |

## Contract fidelity

- **Clients and pool (T026, contracts/cli.md § Network).** `osv.mjs` uses only the three hosts with fixed prefixes, so
  a package name cannot change the host. It encodes the OSV id with `encodeURIComponent`, encodes scoped npm names as
  `@scope%2fname`, and computes sparse-index paths per R-05. The pool keeps at most 8 requests in flight, with a 30 s
  timeout per request and one 90 s deadline from creation. At the deadline, active requests are aborted and queued ones
  are rejected, and there is no retry. A 404 is an answer; any other status, a network error, malformed JSON or the
  wrong shape is `Unverifiable` (exit 2). `res.text()` is inside the timeout race.
- **`check.mjs --online` (T027, R-15, Q6).** The order is as in the contract: listing (summary table and one escaped
  `::warning` per entry, before any check), then `validateEntries`, then `0 entries (no advisory lookup)` with no OSV or
  npm call (verified live here: only index.crates.io was contacted). Per advisory entry it checks the live record by
  `evidence.osv_id`, the patched version on live blocks, the advisory id or alias, printed differences, publish time
  and `fix available`. Per linked entry it checks publish time and `not required`. The Cargo age check runs in every
  state. Every check is independent (`guarded`), and an unexpected error is exit 2, which fails closed. Exit codes
  follow data-model § Online check results. The difference between necessity on recorded evidence and the patched
  rule on the live record is R2-05.
- **Cargo age check (T028, R-05, FR-011).** It covers every `registry+` or `sparse+` crate in `Cargo.lock`. A
  non-crates.io registry fails as `not in index`. Exactly 14 days passes, and a future `pubtime` is refused (probe).
  Only offline-valid, unexpired cargo entries except a crate. Git and path crates are not registry crates, so they
  are not checked, as R-05 scopes it.
- **Helpers (T029, R-08, R-14).** `add` resolves aliases through `/v1/query` and refuses withdrawn, `not a fix`,
  already-old and `fix available`. It copies `published` from the registry and derives `expires` and `fixes`, so an
  added entry is always consistent with the online check. `add-linked` refuses `no parent`, `not in closure` and
  `not required`. `prune` uses the effective expiry. The workspace file is written only through `editExclusions`, and
  it is computed before either file is written, so a refusal writes nothing.
- **CI and plants (T030, T031).** The job has `timeout-minutes: 3`, `contents: read`, `persist-credentials: false`, the
  same SHA-pinned checkout as the other jobs, Node only, and no install. The proof-leg entry has `timeout: 8`. The job
  is in `all.needs`. The schema enum gained `supply-chain`. `gates/plants/supply-chain/` holds only `plant.json`, whose
  three literal patterns all matched in my local proof leg (`gate-proof: supply-chain proven (clean 0, planted 1)`).
- **Docs and comments (T032-T035).** `Cargo.toml`, `pnpm-workspace.yaml`, `dependabot.yml`, the node action, the
  `ci.yml` header, docs/ci.md and README.md state the rule. Outside `specs/`, nothing still says "no exclusions"
  unqualified: the only hit is a historical row in `triage/` about #43. Nothing says Cargo relies on "review only": the
  hits are unrelated contract text. Every gate list includes `supply-chain`, and the job count is 24. The one
  inaccuracy is the timing record (R2-06).
- **Scope.** Besides the phase's tasks, the phase changed tasks.md § Landing condition (operator decisions),
  `eslint.config.mjs` (R2-09) and the `gate-proof.test.mjs` active-gate pin, which the new plant directory requires.
  `exceptions.mjs` gained only the exported `lockfileClosure` wrapper.

Lenses:
- **security:** fails closed throughout, uses fixed hosts and no credential, and the job is read-only. R1-09 is
  closed. R2-05 is the one place where the gate accepts an entry the live data says is unnecessary. R2-07 is minor
  hardening.
- **ci-perf:** `Gate: supply-chain` took 10-12 s and its proof leg 12-13 s across three CI runs, against budgets of
  3 and 8 min. Locally, `check.mjs --online` took about 1 s for 63 crates, and the proof leg about 2 s. Test cost: the
  five new test files take about 0.9 s summed when run singly. `test:scripts` went from about 3.5 s at the feature base
  `8c02a1c` to about 5.3 s at the candidate (three runs each), which is +1.8 s for the whole feature against R-10's 3 s
  ceiling. No test opens a socket or waits in real time (fake timers, injected fetch).
- **docs-hygiene:** the new files contain no absolute paths, user names or private references (the hygiene run has no
  finding in them). The CI timing record is inaccurate (R2-06).

## Test quality

- I read every added or changed test: `osv.test.mjs`, `check-online.test.mjs`, `cargo-age.test.mjs`,
  `check-helpers.test.mjs`, `scripts/hygiene/supply-chain-gate.test.mjs`, and the `gate-proof.test.mjs` pin. None uses
  skip, only or todo. None is assertion-free, swallows an error or asserts on mocks; the fakes stand in for the
  network, and the assertions are on exit codes, output and written files. Two `if`s are not conditional assertions:
  `check-online.test.mjs:418` asserts in both branches, and the others are fake-timer plumbing.
- Red for the right reason: against the scaffold, every library test fails on "not implemented" or a missing
  behaviour (R2-01), and at the red commit `33b621c` the runner reports assertion failures in all five files
  (`check-red-phase.log`). The runner skipped the `gate-proof.test.mjs` pin, so I proved it myself. At `33b621c` it
  fails because `'supply-chain'` is missing from the active set, and at `024295a` it passes.
- Weakening after red: `git diff 33b621c..024295a` on test files shows lint-only edits (unused parameters dropped) and
  the post-green test (R2-10). Nothing was removed or loosened otherwise.
- Coverage: US2 scenario 11 (each live-record failure, the publish time), scenarios 12 and 15 and FR-015/FR-016
  (necessity at `added`, same line, other major, pre-release, yanked, direct or not, unsupported requirement), US3
  (Cargo young, excepted, expired, `not in index`, index paths), US1 helpers (add, alias resolution, cargo, sorting,
  `a||b`, add-linked, prune at each instant, unexpected workspace shape), R-15 listing, exit codes 0/1/2, no
  short-circuit, the deadline and the offline form all have tests.

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `tdd-check.sh 2` (rerun by me) | 32a11a4 (code = 024295a) | **fail**: R2-01, R2-02 (cargo lane passed this time) |
| `node --test scripts/supply-chain scripts/gate-proof scripts/hygiene` | 32a11a4 | pass, 398/398, 5.1 s |
| `pnpm test:scripts` | 32a11a4 | pass, 495/495, about 6 s |
| `pnpm lint` (full eslint, `--max-warnings 0`) | 32a11a4 | pass |
| `pnpm hygiene` | 32a11a4 | **fail**, exit 1: the 6 known `private-repo-ref` findings (R2-03) |
| `node scripts/supply-chain/check.mjs --online` (real network) | 32a11a4 | pass, exit 0: "0 entries (no advisory lookup)", "cargo: 63 crates at least 14 days old", summary "0 entries" |
| `node scripts/supply-chain/check.mjs` (offline) | 32a11a4 | pass, exit 0 |
| `node scripts/gate-proof.mjs leg --gate supply-chain` | 32a11a4 | pass: clean 0, planted 1, all three patterns matched, 2 s |
| `node scripts/gate-proof.mjs leg --gate hygiene` | — | **not run**: moved to tasks.md § Landing condition; CI `proof (hygiene)` fails (R2-04) |
| `cargo fmt --all --check`; `cargo clippy --workspace --all-targets -- -D warnings` (Cargo.toml comment changed) | 32a11a4 | pass |
| `cargo test --workspace --no-fail-fast` | 32a11a4 | **fail**, exit 101: the supervisor flake (passes 5/5 alone), plus 7 `kitty-stub` integration tests that fail in this checkout only (they cannot read `mission-status.routes.json`). No Rust source changed since base, and the same tests pass in the TDD runner's clean worktree (`check-head.log`:3170) and in CI `Gate: rust` (success at `024295a` and `32a11a4`). Recorded under R2-02. |
| Disposable probes in a worktree, not committed (R2-05, R2-07, R2-08, offset `published`, future `pubtime`) | 024295a | as described in those rows; an offset `published` is `malformed` offline, consistent with the data model |
| Red of the post-green test (R2-10) and of the `gate-proof.test.mjs` pin | 8d2ae01, 361e742 code, 33b621c | red by assertion, as described |
| `test:scripts` wall time at the feature base vs candidate (3 runs each) | 8c02a1c, 024295a | about 3.5 s vs about 5.3 s |
| CI check runs (read-only checks API) | 92ed207, 90530ab, 024295a, 32a11a4 | supply-chain gate and leg pass in all; eslint, hygiene and proof (hygiene) fail (R2-04, R2-06); at 32a11a4, `proof (eslint)` and `proof (contract)` were still in progress when read |

## Earlier findings

None for this phase: this is round 1. Phase 1's R1-09 (for Phase 2) is resolved (R2-11).
