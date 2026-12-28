# Phase 2 evidence: Snapshot owns the degraded rules

Supplementary record (tasks.md T015, T020). The red evidence proper is `red-commits` and `red-phase.log`, written by
`red.sh`. Paths are redacted with `tooling/speckit/bin/redact-sandbox-paths.sh`.

## T015: the gate at the red commit

Red commit `48a5d7e`. `red.sh 2 phase` reports `"tests_only":true`, `"red":true`, `"recorded":true`.

`pnpm --filter @moes-media/mission-shell typecheck` at the red commit: `svelte-check found 0 errors and 0 warnings`.

`pnpm --filter @moes-media/mission-shell test:logic` at the red commit exits 1: 17 files, 403 tests, 9 failed, 394
passed. Every failure is the missing behaviour, an assertion on the snapshot (no syntax, import or setup error):

```text
FAIL banner-latch.test.ts > (unsubscribed) > degraded with nothing loaded, then navigation to a destination with data: the copy is unchanged
FAIL banner-latch.test.ts > (subscribed) > degraded with nothing loaded, then navigation to a destination with data: the copy is unchanged
  - "body": "The Mission Status service could not be found or started.",
  + "body": "The Mission Status service could not be found or started. Data that was already loaded stays visible.",
FAIL banner-latch.test.ts > (unsubscribed) > a switch between the two degraded conditions keeps the without-data choice, even after data was loaded
FAIL banner-latch.test.ts > (subscribed) > a switch between the two degraded conditions keeps the without-data choice, even after data was loaded
  - "body": "The Mission Status service speaks a different contract version than this app.",
  + "body": "The Mission Status service speaks a different contract version than this app. Data that was already loaded stays visible.",
FAIL chrome.test.ts > service-missing, data error [service-missing, project layout]
FAIL chrome.test.ts > service-missing, data error [service-missing, mission layout]
FAIL chrome.test.ts > contract-mismatch, data error [contract-mismatch, project layout]
FAIL chrome.test.ts > contract-mismatch, data error [contract-mismatch, mission layout]
  - "errorMessage": "",   "status": "ready",
  + "errorMessage": "The project could not be loaded.",   "status": "error",
FAIL controller.test.ts > connecting -> degraded: service-missing: ... (line 329, formerly :328)
  expected 'error' to be 'ready'
```

As planned, these pass at the red commit and are regression guards, not red evidence:

- `chrome.test.ts`: every non-degraded row (`connecting`, `reconnecting`, `live-updates-off`, no banner), the degraded
  rows whose data is not `error`, and "no project open".
- `banner-latch.test.ts`: the recovery case (US2 scenario 4), the `setClient` case and the host override case, in both
  read modes. T020's mutations "episode kept open when the condition leaves the degraded set" and "episode kept open in
  `detach()`" are their proof.
