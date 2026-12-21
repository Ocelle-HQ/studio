# Contract: drift exit codes and the workflow mapping

| Exit | `contract-drift.yml` | Run |
|---|---|---|
| 0 | `exit 0` | green |
| 1 | drift message | red |
| 2 | unreachable message | red |
| 3 | generic "check itself failed" message | red |
| 4 | removed or relocated message | red |
| 5 | **new**: stable release newer than the rc pin, re-pin instruction | red until re-pinned |

Every non-zero exit is annotated `::error title=Contract drift (exit N)::<message>` and appended to the step summary.
The same 0–5 table appears in the `drift.mjs` header, `docs/ci.md` ("Contract drift") and the README ("Upstream drift
alert"); a test keeps them equal.
