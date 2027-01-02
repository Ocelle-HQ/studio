# Phase 1 review round 1: fixes

Review: `round-1.md` (changes_requested; receipt `architecture-1.json`, decision `architecture-1-decision.md`:
ARCH-001 `remediate`). Also taken in, as approved by the operator for this fix round: execution receipt
`reviews/execution/architecture-4.json` note ARCH-009 (route `remediate`).

Red commit `ec1df9b1` (tests only), recorded by `red.sh 1 fix-1`: exit 1, assertion failures only
(`red-fix-1.log`, `red-commits`). Fix commits: `1cd18f47` (code, T017b), `0aeda985` (real-tree evidence, T017c).
Tested candidate: `0aeda985` (same code tree as `1cd18f47`).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| ARCH-001 | fixed: each mission-ui tool runs under `story-bound.mjs` with a wall-clock bound (`STORY_BROWSER_TOOL_TIMEOUT`, 1-3600 s, default 300, checked before any suite, logged once). At the bound the tree (group plus descendants by parent id) gets SIGTERM, then SIGKILL after 5 s. The tool is then `{exit: 2, cause: "timeout"}` with its report not read, and `perf` still runs. Interrupted and no-status helpers are 2 with `cause: null`, survivors are logged, and every browser tool record has `cause`. Real tree, vite-cold: the suite ends, `unit` 2 `timeout` at 300 s, 313 s wall time, nothing left running (T017c) | `story-bound.test.mjs` (13 cases: normal exit, timeout of a tree with a SIGTERM-ignoring child and a grandchild in its own group, SIGTERM to the helper, 8 bad-argument cases, `parseArgs`, `descendants`); `story-test-exit.test.mjs`: timeout mapping, default bound, the 5 refused values, flow pass-through, interrupted helper (stub signals its parent), stub helper with no status, stub helper with survivors, `cause: null` on passing records | `tooling/speckit/bin/story-bound.mjs`; `tooling/speckit/bin/story-test.sh` (header, bound check, `bound_signal`, the mission-ui tool loop, `MU_MAP`); `package.json` (`test:scripts`); `reviews/phase-1/real-tree-run.md`, `measurements.md` "Fix round 1" |
| ARCH-009 (receipt 4, note, remediate) | fixed: the runner runs the helper in the background, records its pid, traps INT, TERM and HUP while the tool runs, forwards the signal to the helper, waits for it to end the tree, logs `unusable: interrupted (<signal>)` and exits 2. Plan D12's wording (interrupted runner or flow run, spawnSync timeout) now holds without a plan change | `story-test-exit.test.mjs` "SIGTERM to the runner alone, while a browser tool runs, ends the tool through its bound helper: nothing left, runner exit 2 (ARCH-009)" | `tooling/speckit/bin/story-test.sh` (`bound_signal`, the background start and `wait`) |
| R1-01 | deferred: a note, not blocking, and outside the remediation tasks T017a-T017c. Nothing leaks today (the review says the same) | none | `tooling/speckit/bin/story-browser.mjs:308-311` unchanged |
| R1-02 | fixed: T017a-T017c are done and ticked, and the `fix-1` red commit is recorded for the next round to check | none (scope note) | `tasks.md` T017a-T017c; `red-commits` |

Design choices the plan leaves open, for the next round:

- When the runner gets a signal while a browser tool runs, it exits 2 (the runner's unusable code, so it keeps the
  0/1/2 contract), not 128 plus the signal number.
- A status that says vitest itself was ended by a signal (`signal` set, not timed out) is 2 with `cause: null` and
  the log line `unusable: vitest was ended by <signal>`. Its report is not read, because a run ended by a signal is
  incomplete evidence.
- If the helper cannot start the command, it writes `{timed_out: false, code: 127, signal: null}`. That goes
  through the normal vitest mapping, which gives 2 because there is no report.

Checks run on the fix (code tree of `1cd18f47`, the same at `0aeda985`): `npm run -s test:scripts` 1687 pass, exit 0;
`npm run -s test:story-flow` with the cache 73 pass, exit 0; `npm run -s hygiene` 0 findings; `node
tooling/speckit/bin/sync-check.mjs` in sync (hygiene and sync-check re-run at `0aeda985`). No Rust changed, so no
cargo checks.
