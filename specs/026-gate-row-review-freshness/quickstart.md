# Quickstart: check the fix

## Automated

```bash
node --test tooling/speckit/test/same-content.test.mjs \
  tooling/speckit/test/architecture-gates.test.mjs tooling/speckit/test/architecture-evidence.test.mjs
node tooling/speckit/bin/sync-check.mjs   # the two story copies are identical
```

Expected: all pass. `same-content.test.mjs` runs every case S1 to S5 and T1 to T12 (plan D7) through both
`story_same_code` and `sameArchitectureContent`.

## By hand, on a finished run

1. On a feature branch whose last phase is approved, record the feature gate (the orchestrator, through
   `record-gate.sh feature approve`).
2. Run `.specify/extensions/story/scripts/units.sh --require-all`. Expected: exit 0, with no "code changed after
   review round" problem.
3. Append any non-gate text to `approvals.md`, commit, and run it again. Expected: non-zero exit, with the phase
   reported stale. Revert the commit afterwards (`git revert`, not a reset).
