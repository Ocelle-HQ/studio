---
phase: 1
round: 2
reviewer: reviewer-renata
verdict: approved
base: 988b7edf6ff1b38598cd0e47c27e06bf8a5e5868
head: a42690bb76c0c2e491d2693c033ab98ce1d3d5f7
tdd_check: pass
lenses: [security]
architecture_receipt: architecture-2.json
architecture_digest: sha256:c35c7ac35418b04a31c48a3cae33c8aac93290d52d9847e397d168ba7c1a7eb2
---

# Phase 1 review, round 2

This round reviews the phase at HEAD `a42690bb`. That is the fix of round 1: red `ec1df9b1` (fix-1), code `1cd18f47`,
evidence `0aeda985`, fix note `b227cd50`, the red/green check `2b7269f7` and the architecture receipt `a42690bb`. The
lenses come from `review-plan.mjs phase 1`: `security`. The `ci-perf` and `docs-hygiene` areas are dropped for this
phase, and there is no stack lens.

`architecture-check.sh phase-status 1` exits 0. It prints receipt 2 (`architecture-2.json`, head `2b7269f7`) with
`ready:true`, `blocking:0`, `overruled:[]`, `remediate:[]` and the digest above. The receipt has no findings, so no
`ARCH` row is copied.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R2-01 | note | test-quality | security | tooling/speckit/bin/story-test.sh:1115-1117 | The `MU_MAP` branch for a status with `signal` set (vitest ended by a signal, not timed out, not interrupted) gives the tool 2 with `cause: null` and logs `unusable: vitest was ended by <signal>`. No test covers it, and contracts/exit-mapping.md has no row for it. The fix note lists it as a design choice the plan leaves open. It fails closed: it is never 0 or 1 and the report is not read. My probe confirms that the helper writes `{"timed_out":false,"code":null,"signal":"SIGKILL"}` and exits 137 for such a command. | Optional: add a stub-helper case (as in `stubHelperRunner`) for this status, and a contract row in a later phase. |
| R2-02 | note | test-quality | security | tooling/speckit/bin/story-test.sh:1153-1160, 1178 | The runner traps INT, TERM and HUP while a browser tool runs, but only SIGTERM is tested (`story-test-exit.test.mjs`, ARCH-009 case). The helper side of SIGINT was probed by Architect Andy (receipt 2, enforcement). The three traps share one handler, so the risk is low. | Optional: parameterise the ARCH-009 case over SIGINT and SIGHUP. |
| R1-01 | note | boundary-io | security | tooling/speckit/bin/story-browser.mjs:307-311 | Carried over from round 1 and deferred by the fix note. The top-level `catch` prints `e.message` without the module's `redactor`. Nothing leaks today, because evidence is redacted before it is committed. | Optional, as in round 1. |

## Contract fidelity

I read the implementation, not only the tests.

- **Bound configuration (FR-019, plan D12 "Configuration", contracts/exit-mapping.md row 15)**: `story-test.sh`
  checks `STORY_BROWSER_TOOL_TIMEOUT` against `^[1-9][0-9]{0,3}$` and `<= 3600` before any suite. Unset or empty
  gives 300 with source `default`. The bound is logged once, and only when a browser tool is in the run. I probed the
  check with my own values (not committed): `1` and `3600` are accepted. `3601`, `0300`, `9999`, ` 5`, `5 `, `+5`,
  `1e3` and `10000` are refused. The tests cover `0`, `-1`, `1.5`, `abc` and `3601`. The variable is not cleared, and
  `common.sh` clears only `STORY_TEST_*`, so flow runs pass it through (tested through `story_run_tests_at`).
- **Ending the tree (FR-019, D12 steps 1-4)**: `story-bound.mjs` spawns the tool detached and snapshots the leader
  and its descendants by parent id from `ps -A -o pid=,ppid=,stat=`. It sends SIGTERM to the group and each pid,
  polls until the grace period ends, re-walks the tree from the live snapshot, sends SIGKILL to the group and every
  pid, and counts survivors (zombies count as gone) 1 s later. Status is `{timed_out:true, seconds, survivors}` and
  the exit is 2. The plan's step 3 says SIGKILL goes to "every pid of the snapshot still alive". The code also kills
  live descendants that appeared after the snapshot, which is stricter. My probes, with a disposable status file
  outside the repository: with a TERM-ignoring command under `--seconds 1 --grace-ms 0` the helper exits 2 with
  `survivors:0` and leaves nothing running. With a command that cannot start it gives `{code:127}` and exit 127,
  which the mapping turns into 2 because there is no report. `--seconds 01` and `--status` with no value are
  refused with exit 2.
- **Interrupted helper (FR-019 second paragraph, ARCH-008)**: SIGINT, SIGTERM and SIGHUP handlers are installed
  before the timer. A second signal does not restart the sequence (`ending` guard). Status is
  `{timed_out:false, interrupted, survivors}` and the exit is 128 plus the signal number. The runner maps it to 2
  with `cause: null` without reading the report (contract row 14).
- **Runner mapping (contracts/exit-mapping.md row 13, data-model tool `cause`)**: the runner reads the status file
  and never the helper's exit code (`code=bound`). `timed_out:true` gives `{exit:2, cause:"timeout", unhandled:[],
  files:{}, outside:[]}` plus the timeout line and, when the count is non-zero, the survivors line. A missing or
  unparsable status is 2 with `wrote no status`. Only `timed_out:false` with an integer `code` reaches
  `vitestTool()`. Every other record has `cause: null`, the no-browser record included. Each tool gets its own
  status file in the per-run temp directory, so a stale status cannot be read. The plan text said the runner passes
  the sentinel `timeout`; the code passes `bound` and lets `MU_MAP` read the status. The outcome is the same, and
  Andy also recorded that this argv is internal.
- **Runner interrupted (ARCH-009, plan D12)**: the helper runs in the background with `exec node`, so `$!` is the
  helper's pid. The traps are set only around the `wait` and are reset to the default afterwards. `bound_signal`
  forwards the signal, waits, logs `unusable: interrupted (<signal>)` and exits 2. The EXIT trap that removes
  `$work` is not touched (story-test.sh:284).
- **Security lens**: there is no new dependency, and `package.json` changes only `test:scripts`. The helper runs
  only the command the runner builds, with argv passed as an array and no shell. It signals only pids that descend
  from its own child plus the child's group, so it never signals the runner itself (`process.pid` is excluded). It
  writes only the status file in the runner's temp directory. No workflow, secret or permission change. The new
  evidence (`real-tree-run.md`, `measurements.md` "Fix round 1") names `<repo>` and `$STORY_BROWSER_CACHE`, not
  machine paths. The hygiene gate reports 0 findings, and the check logs and `tdd-check.json` I regenerated contain
  no `/tmp/`, `/home/` or `/root/` path.
- **Tasks**: T001-T017 and T017a-T017c of `## Phase 1:` are ticked, and their work is present. T017a is the red
  commit `ec1df9b1` (tests and stub fixtures only). T017b is `story-bound.mjs`, the `story-test.sh` changes and
  `package.json`. T017c is the cold real-tree run: it ends with exit 2 in 313 s, `unit` is 2 `timeout`, `perf` is
  still recorded, and no process is left. That run is stated not to be usable mission-ui evidence (plan "Interface
  for 031", follow-up #216). Since round 1's candidate `366c7197`, nothing outside the phase's routed paths changed
  in code. The new files `story-bound.mjs` and `story-bound.test.mjs` are the tasks' named paths.

## Test quality

- Red commit `ec1df9b1` changes only `story-bound.test.mjs`, `story-test-exit.test.mjs` and the two stub fixtures
  (`vitest-stub.sh`, `stubs.mjs`). The new failures in `red-fix-1.log` are all assertions:
  - each `story-bound` case fails on `exports no parseArgs()`/`descendants()` (guarded import, T006a);
  - the runner cases fail on exit and log assertions, for example `null !== 2` when the stub hangs under the test's
    own 30 s `spawnSync` timeout;
  - the list guards fail on `story-bound.test.mjs` not being in `test:scripts`;
  - the round-1 passing case fails on the new `cause: null` field;
  - `tdd-check.test.mjs` case 12 fails because it runs `story-test-exit` under a flow environment.

  `node: exit 1 (assertion failures)` for every failing file, and there is no module-not-found error.
- `git diff ec1df9b1..HEAD -- tooling/speckit/test` is empty, so no test was changed after red.
- No `skip`, `only` or `todo`. Every hanging-stub case gives `spawnSync` or `spawn` its own timeout and kills
  leftover stubs by pid (checked against `comm`). The process checks treat a zombie as gone, which is correct for
  "nothing left running".
- Coverage of FR-019 and T017a:
  - normal exit, code and output kept;
  - timeout of a tree with a TERM-ignoring child and a grandchild in its own group, all pids gone, timing within
    bound + grace + margin;
  - SIGTERM to the helper, exit 143;
  - 8 bad-argument cases, `parseArgs` and `descendants`;
  - the runner's timeout mapping with `perf` still run;
  - the default bound logged once;
  - the 5 refused values, before any suite;
  - flow pass-through;
  - an interrupted helper, a helper with no status, and a status with survivors;
  - SIGTERM to the runner alone (ARCH-009).

  The gaps are R2-01 and R2-02 (notes).
- `tdd-check.json` (regenerated by me at HEAD `a42690bb`, because the committed one judged `b227cd50`) has status
  `pass`. Red `phase` and red `fix-1` both exit 1, final tests on base exit 1, head exit 0, and there are no
  problems. There is no `scaffold.sha`.

## Checks run

Each check ran on `a42690bb76c0c2e491d2693c033ab98ce1d3d5f7`. The node suites, hygiene and sync-check ran in a
disposable detached worktree with the main checkout's `node_modules` symlinked in, not committed. The tdd-check ran
from the main checkout.

| Command | Candidate SHA | Result |
|---------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 1` | a42690bb | pass: red phase 1, red fix-1 1, base 1, head 0, no problems, exit 0 (54 min). A first attempt was stopped at my 30 min tool limit while the suites below ran beside it. It wrote no verdict, I removed its leftover worktree, and the full re-run above is the one recorded |
| `npm run -s test:scripts` | a42690bb | pass: 1687 tests, 0 fail, exit 0 |
| `STORY_BROWSER_CACHE=<cache> npm run -s test:story-flow` (real Chromium, red.sh and tdd-check fixture flows) | a42690bb | pass: 73 tests, 0 fail, 0 skipped, exit 0 |
| `npm run -s hygiene` (sync-check, then check-hygiene.mjs) | a42690bb | pass: in sync, 0 findings, exit 0 |
| `node tooling/speckit/bin/sync-check.mjs` | a42690bb | pass, exit 0 |
| `architecture-check.sh phase-status 1` | a42690bb | receipt 2, ready, 0 blocking, exit 0 |
| boundary probes of `story-bound.mjs` and the `STORY_BROWSER_TOOL_TIMEOUT` check (disposable, not committed) | a42690bb | as listed under Contract fidelity; every case matched the contract |
| mission-ui on the real tree, vite-cold, with the default bound | - | not run by me: about 5 min of real browser time per run. The phase's evidence (`real-tree-run.md` "Fix round 1", at `1cd18f47`, which has the same code as HEAD) records that it ends with exit 2 and `unit` `timeout`. The fixture flows above exercise the same runner path with a real Chromium |
| cargo fmt, clippy, cargo test | - | not run: the phase changes no Rust |

## Earlier findings

| Round 1 ID | Status | Evidence |
|------------|--------|----------|
| ARCH-001 (blocking, remediate) | resolved | The bound is in `story-bound.mjs` and `story-test.sh` as above. There is a fix-1 red commit `ec1df9b1`, recorded in `red-commits` with `exit 1` (`red-fix-1.log`). Receipt 2 has no findings, so Andy's recheck holds. The cold real-tree run now ends (T017c). The tests and checks above pass at HEAD |
| R1-01 (note) | not changed, deferred | `story-browser.mjs:307-311` unchanged. It is still a note (R1-01 above) |
| R1-02 (note) | resolved | T017a-T017c are ticked and present, and the `fix-1` red commit is recorded |
