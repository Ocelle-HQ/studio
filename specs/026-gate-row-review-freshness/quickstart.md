# Quickstart: check the fix

## Automated

```bash
node --test tooling/speckit/test/same-content.test.mjs tooling/speckit/test/architecture-gates.test.mjs \
  tooling/speckit/test/architecture-evidence.test.mjs tooling/speckit/test/sync-check.test.mjs
node tooling/speckit/bin/sync-check.mjs   # the two story copies are identical
```

Expected: all pass. `same-content.test.mjs` runs every case S1 to S7 and T1 to T15 (plan D7) through both
`story_same_code` and `sameArchitectureContent`. `architecture-gates.test.mjs` runs E1 to E3 (including the landing
`tdd-check.json` re-run, with and without the history fold) and the check that every scope-check role refuses
`approvals.md`. `sync-check.test.mjs` checks that every `tooling/speckit/test/*.test.mjs` is in `test:scripts`.

## By hand, on a finished run

1. On a feature branch whose last phase is approved, record the feature gate (the orchestrator, through
   `record-gate.sh feature approve`).
2. Run `.specify/extensions/story/scripts/units.sh --require-all`. Expected: exit 0, with no "code changed after
   review round" problem.
3. Re-run `.specify/extensions/story/scripts/tdd-check.sh N` for the last phase (as landing does), then
   `units.sh --require-all` again. Expected: exit 0.
4. Append any non-gate text to `approvals.md` (the operator, by hand: no delegated role may write the file), commit,
   and run it again. Expected: non-zero exit, with the phase reported stale. Revert the commit afterwards
   (`git revert`, not a reset).
