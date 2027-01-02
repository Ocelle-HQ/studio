---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 988b7edf6ff1b38598cd0e47c27e06bf8a5e5868
head: 366c71978ba1a20baaf773bf70d20c5ed67b2988
tdd_check: pass
lenses: [security]
architecture_receipt: architecture-1.json
architecture_digest: sha256:6467033a1351cfd716e4b4edee54e972ef10c883fd519efe0e3b59f461ec7235
---

# Phase 1 review, round 1

This round is the operator-approved recovery for `architecture-check.sh phase-input 1` exit 3 ("stale partial
architecture round": `architecture-1.json` is stale and no reviewer-renata round binds it). The decision was relayed
by the orchestrator. As in 027 phase 2 round 4, this round reviews the phase at the candidate where
`architecture-1.json` is current, `366c71978ba1a20baaf773bf70d20c5ed67b2988` (the green commit a7804fb0 plus its
red/green evidence; `git diff a7804fb0 366c7197` touches only `reviews/phase-1/`), and binds that receipt. It does
not review the later commits up to HEAD `ba2a3375`. Those are the receipt commit, the operator decision, the
ARCH-001 task, spec and plan remediation (12299476 and later), execution receipts 3 and 4, and the spec, plan and
tasks gates. None of them changes code under `tooling/` or `.specify/`. The next round, at the ARCH-001 fix
candidate, decides the phase.

`architecture-check.sh phase-status 1 --head 366c7197` prints receipt 1 with `ready:false`, `blocking:1`,
`overruled:[]`, `remediate:["ARCH-001"]` and the digest above. It exits 2 because the receipt is blocking. At HEAD it
refuses as stale (exit 2, no JSON), and that is why this round records the receipt's candidate. ARCH-001 is copied
below as Andy wrote it, without re-judging it. The operator chose `remediate` (architecture-1-decision.md), so it
stays blocking.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| ARCH-001 | blocking | contract-fidelity | architecture | tooling/speckit/bin/story-test.sh:1114; specs/032-mission-ui-story-suite/reviews/phase-1/real-tree-run.md | (Andy) A mission-ui vitest run in a vite-cold worktree on the real tree never ends, and the runner bounds no vitest tool run. So every flow run that selects mission-ui hangs instead of giving 0, 1 or 2. That covers red.sh and tdd-check, since each flow worktree starts vite-cold (plan D6), and every hand run on the real tree. This contradicts the runner's exit contract and constitution VIII's fail-closed rule (unusable evidence is 2). It also leaves 031, which depends on this suite, without a usable mission-ui flow. The plan does not provide for it: D6 adds no retry or ceiling, FR-004 forbids an optimizeDeps change in the package config, and D1 bounds only the launch check. | (Andy) Operator decision needed, as a spec or plan amendment: (a) a per-tool wall-clock bound in the runner, past which the tool is 2 with a named cause such as `timeout`, with the bound and its value set in the spec and covered by a red test; (b) a runner-side warm-up of vite's dependency cache before `unit`, without touching the package config (FR-004); or (c) accept the hang as a known limitation until 031 removes the `@spec-kitty/*` imports. After the decision, Implementer Ivan implements it test-first in this phase's fix loop, and the next receipt rechecks it. Operator decision recorded: `remediate`, i.e. move the browser-run timeout task (exit 2 on timeout) into phase 1 and fix it test-first in phase 1 (now tasks.md T017a to T017c at HEAD). |
| R1-01 | note | boundary-io | security | tooling/speckit/bin/story-browser.mjs:308-311 | The top-level `catch` of `main()` prints `e.message` without the module's own `redactor`. For example, a `writeFileSync` failure on `--out` names the runner's temp path. Every other line the module prints goes through `clean()`. The runner's temp directory is under the temp root, which `redact-sandbox-paths.sh` covers before evidence is committed, so nothing leaks today. | Optional: pass the message through `redactor({cache, browserDir})`, or replace the path, so this module's own redaction promise (header lines 26-27) holds for this line too. |
| R1-02 | note | scope | security | specs/032-mission-ui-story-suite/tasks.md (HEAD, "Fix for ARCH-001", T017a-T017c) | At HEAD, phase 1 has three open tasks this candidate predates: the fix-1 red tests, `story-bound.mjs` with the runner bound and the `timeout` mapping, and the real-tree evidence. Every task of `## Phase 1:` as it stood at 366c7197 is ticked and present (see below). | The next round checks T017a-T017c and the `fix-1` red commit at its own candidate. |

## Contract fidelity

I mapped each changed mechanism to its plan decision and contract. I read the implementation, not only the tests.

- **Browser start (plan D1, data-model `browser.{started,pinned,launched,cause}`)**: `story-browser.mjs`
  takes the cache from `STORY_BROWSER_CACHE`, else `PLAYWRIGHT_BROWSERS_PATH` (lines 53-57). It picks the highest
  revision with both `chromium-R` and `chromium_headless_shell-R` marked `INSTALLATION_COMPLETE` (65-78). It walks
  the provider chain through `node_modules` lookups from each realpath, never NODE_PATH or the root (82-117), and
  reads `browsers.json` by path. It links the per-run directory (123-127). The launch check runs in a detached child
  whose environment drops `PLAYWRIGHT_*`, `PW_*`, `PWTEST_*`, `PWDEBUG`, `DEBUG*`, `NODE_OPTIONS` and `NODE_PATH`.
  The whole process group is killed on timeout (172-242). Every failure is `launch-failed` or `no-browser` with exit 2. The result file holds
  build numbers, never paths. A bad `--timeout-ms` (NaN) makes the timer fire at once, which fails closed.
- **Runner (plan D2, D4, D5, D6; contracts/exit-mapping.md)**: `mission-ui` is in `KNOWN`. Hand runs add it when
  `packages/mission-ui/vitest.config.ts` exists. The environment is cleared after the cache is copied
  (story-test.sh `compgen -e` loop). The `STORY_TEST_BROWSER` and `STORY_TEST_BROWSER_SKIPPED` checks all exit 2
  before any suite runs: unknown tool, suite not in the run set, malformed skip line, a required mission-ui with
  one tool, and one named in neither variable. The `STORY_TEST_NODE_FILES` exclusion is extended. The tools run in
  order, `unit` then `perf`, each with its own port, report, record and output. The shared `vitestTool()` keeps
  mission-shell's `logic` rules unchanged (the 014 tests still pass). It adds vite's output wordings for
  `missing-package` and the `disconnected` signal, never reads `success`, and treats a no-browser run (zero tests) as
  2. `MU_MAP` forces 2 when the browser did not start or no tool ran. The one gap against the exit contract is the
  missing wall-clock bound on a tool run, which is ARCH-001.
- **Selection (plan D3 rules 1, 2, 4, 5; contracts/story-suites.md)**: `BROWSER_SUITES` is excluded from the
  shared-input fan-out. `browser["mission-ui"]` is `["unit","perf"]` exactly when a path under
  `packages/mission-ui/test/` changed, and `mission-ui` is then in `suites`. `browser_not_selected` gives
  `source-only` before `shared input only`. `BROWSER_SELECTS_SOURCE = false` is declared. In a disposable worktree I
  probed `select()` with my own cases (not committed). Each matched contract rules 2, 4, 5 and 7:
  - mission-ui source only: mission-shell, `source-only`;
  - `package.json` only: every non-browser suite, `shared input only`;
  - a test helper: mission-ui with both tools;
  - `test/a.spec.ts`: mission-ui selected, the file uncovered;
  - `vendor/ocelle` plus the lockfile: `source-only`;
  - a colocated `src/a.test.ts`: uncovered;
  - `packages/mission-uix/test/...`: not mission-ui.
- **Flow plumbing (plan D5)**: `common.sh` parses the five NUL-separated parts, fails on a NUL or a malformed entry,
  exports `STORY_TEST_BROWSER` and `STORY_TEST_BROWSER_SKIPPED`, and copies `PLAYWRIGHT_BROWSERS_PATH` into
  `STORY_BROWSER_CACHE` for worktree runs. `story-env.mjs` keeps only `STORY_BROWSER_CACHE` among the `STORY_*`
  variables. `sync-check.mjs` reports the installed copies in sync.
- **Security lens**: `package.json` changes only the two test lists, so there is no new dependency, pin or install
  script. No workflow, permission or CSP change. No secret. The cache is only read and symlinked, and the module
  writes nothing into it. The free-port probe binds `127.0.0.1`. Fixtures and evidence pass the hygiene gate (0
  findings). The real-tree and measurement evidence names `$STORY_BROWSER_CACHE`, `<browser-dir>` and `<repo>`, not
  machine paths.
- **Tasks**: at 366c7197, T001-T017 (with T006a) are ticked and their work is present. That covers the files above,
  the `browser-pkg` and `vitest-browser` fixtures, the `test:scripts` and `test:story-flow` additions,
  `real-tree-run.md` (T016) and `measurements.md` (T017; the cold `unit` hang is listed for the gate, which is
  ARCH-001's evidence). Nothing outside the phase's routed paths changed in code.

## Test quality

- Red commit c848cf2d changes only test files and fixtures. In `red-phase.log`, each of the five new or changed test
  files is `exit 1 (assertion failures)`. The four `Cannot find module` hits there are names of pre-existing passing
  tests, not load errors. T006a's guarded dynamic imports kept the red run on assertions.
- From red to green (`git diff c848cf2d a7804fb0 -- tooling/speckit/test`), only two lines changed:
  `let result = null` became `let result` in story-browser.test.mjs, and `setInterval` became
  `globalThis.setInterval` in a provider stub. `lib/story-env.mjs` is T013's implementation. No test was weakened,
  skipped or deleted.
- I found no `skip`, `only` or `todo` in the phase's tests. The two conditional `assert.match` calls in
  story-suites.test.mjs (lines 501, 506) are older helpers, and each follows an unconditional assertion.
  `story-browser-real.test.mjs` fails, never skips, without the cache (header line 9).
- Coverage: US3 (no cache, no complete build, broken chain, launch failures, read-only cache, redaction), US1
  (each classification shape, runner checks, env clearing), US4 (the no-stand-in test and the real-tree evidence),
  US5 (the selection cases), and SC-001 through `red.sh` and `tdd-check` on fixture phases for both `unit` and
  `perf`. The gap is a tool run that never ends, which has no test because the behaviour does not exist (ARCH-001).
- `tdd-check.json` (head a7804fb0, the same code as 366c7197): status `pass`. Red `phase` exit 1, final tests on base
  exit 1, head exit 0, no problems. No `scaffold.sha`.

## Checks run

Every check ran in a disposable detached worktree at `366c71978ba1a20baaf773bf70d20c5ed67b2988`, with the main
checkout's `node_modules` symlinked in and not committed.

| Command | Candidate SHA | Result |
|---------|---------------|--------|
| `npm run -s test:scripts` | 366c7197 | pass: 1662 tests, 0 fail, exit 0 |
| `STORY_BROWSER_CACHE=<cache> npm run -s test:story-flow` (includes story-browser-real.test.mjs: real Chromium, red.sh and tdd-check fixture flows) | 366c7197 | pass: 73 tests, 0 fail, exit 0 |
| `npm run -s hygiene` (sync-check, then check-hygiene.mjs) | 366c7197 | pass: in sync, 0 findings, exit 0 |
| `node tooling/speckit/bin/sync-check.mjs` | 366c7197 | pass, exit 0 |
| `architecture-check.sh phase-status 1 --head 366c7197` | 366c7197 | receipt 1, blocking 1 (ARCH-001, remediate), exit 2 |
| tdd-check (`tdd-check.json` as committed at 366c7197) | a7804fb0 (same code as 366c7197) | pass. I did not re-run it: the round judges this candidate, and `tdd-check.sh` judges HEAD |
| mission-ui suite on the real tree, vite-cold | - | not run by me. The phase's own evidence (real-tree-run.md) records that it does not end, which is ARCH-001 |
| cargo fmt, clippy, cargo test | - | not run: the phase changes no Rust |

## Earlier findings

None. This is the first review round of phase 1.
