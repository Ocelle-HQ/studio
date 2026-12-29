---
phase: 3
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 446ebe7656618e7b371ea9d85d0346554ea42a72
head: 0846cd70bf04ebca6fc19659c7e9800cc26e1f1b
tdd_check: fail
lenses: [security, contract, ci-perf, docs-hygiene]
---

# Phase 3 review, round 1

Candidate: HEAD 0846cd7. Its code is the same as 70fc365; 0846cd7 adds only the red/green check evidence. The committed
`tdd-check.json` recorded head 70fc365 rather than HEAD, so I ran `tdd-check.sh 3` again on 0846cd7. This round
commits that run's output.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | test-quality | ci-perf | scripts/contract/cli.test.mjs:56-58 | The full test run fails at HEAD (`tdd-check.json` `status: fail`, `head_exit 1`). The cause is the red commit 5448b1c: it changed the spawn helper `run` to pass `env: childEnv(env)`, a helper defined at :56. The repository's spawn guard only accepts `{ ...process.env, ... }` written at the spawn site or `storyEnv(...)`. It rejects this form (`tooling/speckit/test/story-test-exit.test.mjs:219`, "no tracked *.test.mjs starts node with an env that drops the hook", actual `scripts/contract/cli.test.mjs:58: spawnSync of process.execPath with an env that drops NODE_OPTIONS`). The same failure then also fails `tooling/speckit/test/tdd-check.test.mjs:193`, which runs that suite inside a parent flow environment. `check-head.log` lines 10558 and 12131 show both failures. I reproduced the first one on its own at 0846cd7 (`node --test --test-name-pattern="spawn guard" tooling/speckit/test/story-test-exit.test.mjs`: 1 pass, 1 fail). The T030 evidence ran only `pnpm test:contract`, so this was missed. | Write the child environment in a form the guard accepts: spread `process.env` at the spawn site (for example `env: { ...process.env, GIT_ALLOW_PROTOCOL: 'file', CONTRACT_CORE_URL: NO_CORE, ...env }`), or assign it to a local `const env = { ...process.env, ... }` passed as `env`. Keep the same defaults and per-call overrides. Do not weaken the guard. Then the full run must be green: `tdd-check.sh 3` must report `pass`. The spawn-guard test that fails now is the red evidence for this fix. |
| R1-02 | note | boundary-io | contract | scripts/contract/update.mjs:36-42 | `parseUpdateArgs` reads only the first occurrence of each flag, so `--core-sha H --core-sha zz` is accepted with `H` and the second value is silently ignored. `--sha` and `--from-repo` already behave this way, so this phase introduces nothing new, and nothing in the contract requires refusing a repeated flag. | None required. A later change could refuse a repeated flag for every option. |

## Contract fidelity

- **C8 `coreSha`** (`check.mjs:122-124`, FR-009, contracts/pin-record.md): a missing `coreSha`, or one that does not match
  `/^[0-9a-f]{40}$/`, adds the `pin provenance` problem "a pin needs coreSha …" on every provenance, with or without
  `requireMain`. I probed `provenanceProblems` with my own values: a trailing newline, a leading space, a number, an
  array, upper case, null, 39 and 41 characters. All are refused, and a valid value passes. The comment above
  `PRODUCER_LANE_WEIGHTS` names PIN.json `coreSha` as the one record of the comparison commit and keeps 9f41e48 as
  history only (R3).
- **`buildPin`** (`common.mjs:119-128`) writes `coreSha` at the top level on every provenance.
- **update** (`update.mjs:52-61, 66-121`, FR-003/FR-004, data-model "Core-main ancestry outcome"): parse-time refusals of
  an invalid `--core-sha`, of `--core-from-repo` without `--from-repo`, and of `--from-repo` missing either `--core-*`
  option, naming the missing option. I probed them myself with valid and invalid argument sets. The order matches T026.
  The contract checks run first and unchanged; passing `{ url: repoUrl() }` explicitly gives the same default as
  before. Then the core read and a nested `finally { core.cleanup() }` holding, in order: the `--core-sha` equality
  check, `ancestryOnMain` with name `Spec Kitty core` (network path only), and the lane-weight comparison with the
  `<lane> <ours> vs <theirs>` message. All of it runs before the first `rmSync` or write, so every refusal writes
  nothing and exits 2 through the existing handler. A thrown `cannot fetch Spec Kitty core main` propagates
  unchanged. `--from-repo` reads core only through `readCoreFromRepo` (`git cat-file`) and skips the ancestry check
  (Q1 (a)).
- **remote** (`remote.mjs:21-27, 102-170`): `ancestryOnMain` throws `cannot fetch <name> main` with no url, path or git
  output (the git error is the `cause`), and removes its `contract-main-*` directory in `finally`. `isOnUpstreamMain` is
  a wrapper that still returns false on any failure. `readCoreFromRepo` validates the sha before it reaches git
  arguments, and its messages carry no path. `coreRepoUrl()` prints the stderr NOTICE when the override is set
  (PLAN-SECURITY-1-002).
- **lane-weights.mjs**: the two functions moved unchanged in behaviour. `compareLaneWeights` gives the same message
  text as before, and `verify-remote.mjs` re-exports both. check.mjs does not import lane-weights.mjs (no cycle).
- **PIN.json re-pin** (T028): the diff adds `coreSha` and changes `retrievedAt`, nothing else. `contract:check` is ok.
- **Plant** (T027): it uses the same `gate` and `ciCommand` as the other plants, and the `"coreSha": "` anchor exists
  in PIN.json. The evidence records a green gate-proof leg at 6f22bd6 (same code as HEAD). I did not re-run it (see
  Checks).
- **Docs** (T029): README and docs/ci.md describe `coreSha`, `--core-sha`, `--core-from-repo` and the refusals. The
  stable-release sentence, the exit table and the verify-remote sentence are left to later phases as tasked. Hygiene
  is clean.
- **Security lens**: no secrets, no new network target. Tests are kept off the real core by `GIT_ALLOW_PROTOCOL=file`
  and a `CONTRACT_CORE_URL` that does not exist. No output leaks a path.
- **Tasks**: T015-T030 are all ticked and their work is present. The only path outside the implement role is
  `route.json`, which the orchestrator wrote (as the evidence notes).

## Test quality

- The red commit 5448b1c changes only tests. `red-phase.log` has 21 failures, all `testCodeFailure` (assertions and
  missing exports), and no load or syntax errors. Each failure matches missing behaviour: no `coreSha` written, no
  refusal, unknown options, `ancestryOnMain`/`readCoreFromRepo` not functions, C8 accepting a missing or malformed
  value, no core notice. The final tests fail on base (`final_tests_on_base_exit 1`).
- `git diff 5448b1c..70fc365 -- '*.test.mjs'`: one change, removing an unused rest parameter from the `seam` helper (a
  lint fix). No assertion was changed, weakened or skipped.
- The new tests assert observable behaviour: written pin bytes, the tree byte-equal after a refusal, exact messages
  and the absence of `not an ancestor`, `contract-remote-*`/`contract-main-*` leftovers in a private TMPDIR, and that
  `cleanup()` ran. I found no `skip`/`only` and no conditional assertion. Each US2 scenario of this phase (2, 5, 6, 7,
  8, 11) and US4 scenarios 4 to 6 have a test.
- Blocking: the spawn-helper change in cli.test.mjs breaks a repository-wide test invariant (R1-01).

## Checks run

| Command | Candidate SHA | Result |
|---------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 3` (three full test runs) | 0846cd7 | **fail**: `head_exit 1`, red commit red, final tests fail on base; two failing tests at HEAD (R1-01) |
| `node --test --test-name-pattern="spawn guard" tooling/speckit/test/story-test-exit.test.mjs` | 0846cd7 | **fail**: 1 pass, 1 fail (R1-01) |
| `pnpm test:contract` | 0846cd7 | pass (286/286) |
| `pnpm contract:check` | 0846cd7 | pass |
| `pnpm lint` | 0846cd7 | pass |
| `npm run hygiene` | 0846cd7 | pass (0 findings; sync-check in sync) |
| `tooling/speckit/bin/architecture-check.sh required` | 0846cd7 | `{"applicable":false}`: no Architect Andy receipt applies |
| `node scripts/gate-proof.mjs leg --gate contract` | — | not run by me (about 5 minutes; the evidence records a pass at 6f22bd6, which this review does not count) |
| C8 and `parseUpdateArgs` boundary probes (my own cases, scratch script outside the repository) | 0846cd7 | as expected, see Contract fidelity |

## Earlier findings

None: this is round 1.
