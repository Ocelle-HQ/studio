# Phase 2 review round 2: fixes

Tested candidate: `8d6f5ea54d0608b2c89e83dca3e9fb249598923c`. Red commit: `9239be346e9e485ba4daffef44692a114da2d248`
(`red-commits` label `fix-2`, `red-fix-2.log`). The new tests fail on the defect itself: the PATH-without-bash leg
fails with `cannot start bash: spawn bash ENOENT`, the command-line test sees `bash` and not `/bin/bash`, and the
version tests find no `probeBashVersion` export and no probe or refusal in `runLeg`.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| OP-01 | fixed | `traced gate: a traced leg whose PATH holds no bash still runs, with ciCommand seeing that PATH (OP-01)` (the leg's `PATH` is only `sh`, `touch` and `git`); `a traced gate runs ciCommand byte for byte through bash -c, ...` now asserts the runner's argv is `['/bin/bash', '-c', ci]` | `scripts/gate-proof/lib.mjs`: `runTraced` spawns `TRACED_BASH` (`/bin/bash`); the run's environment, `PATH` included, is unchanged. `docs/ci.md` traced runner bullet updated |
| OP-02 | fixed | `traced gate: a /bin/bash of version 3.2 / 4.0 / 2.05 refuses the leg, naming the cause, before any run starts (OP-02)`, `... whose version cannot be read refuses the leg ...`, `... of version 4.1 / 5.2 / 10.0 runs the leg (OP-02)` (probed exactly once), `an untraced gate never probes /bin/bash (OP-02)`, `traced gate: the leg probes the version of /bin/bash itself` | `scripts/gate-proof/lib.mjs`: exported `probeBashVersion()` reads `BASH_VERSINFO` from `/bin/bash` (trace variables removed from its environment); `runLeg` takes `probeBash` (default `probeBashVersion`, the fake-version seam the tests use) and, for a stage-traced gate, refuses with `stage tracing needs bash 4.1 or later at /bin/bash (found X.Y)` (`found none` when unreadable) before the pool, the trace file or any run. No design change: a traced planted run still never records a null stage |

Checks on the candidate: `pnpm test:scripts` 1554/1554, 0 skipped; `pnpm hygiene` exit 0; eslint on
`scripts/gate-proof` clean.

Not changed: `plan.md` D3 still says `bash -c <ciCommand>`; the operator's decision states no design change, so the
plan text is left to the planner. `run()` (`sh -c` by `PATH`, lib.mjs) is out of scope per the round's notes.
