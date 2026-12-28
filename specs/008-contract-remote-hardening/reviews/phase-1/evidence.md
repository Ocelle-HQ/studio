# Phase 1 evidence: fetchRef leaves nothing behind

Red commit: 8f9443e (tests only; `red.sh 1 phase` reported `tests_only: true`, `red: true`, `recorded: true`, exit 1).
In `red-phase.log`, six of the seven new cases fail because the behaviour is missing: a leftover
`contract-remote-*` directory (fetch unreachable, fetch missing ref, rev-parse on a tree tag) or an injected
`run`/`rm` seam that fetchRef ignored (init, show, removal failure). The positive control (cleanup) passes. No file
is reported unusable and every file reports `# skipped 0`.

## T000 story-test.sh (all contract test files run)

Lane orchestrator's T000 run (added after the implement step): `story-test.sh` through `story_run_tests_at` in a
fresh worktree of the merge commit 11a748c (`git merge` of origin/main 58a9e14, mission 014 landed), redacted by the
story redactor. Runner status 0. All 14 `scripts/contract/*.test.mjs` tracked at 11a748c ran (`remote.test.mjs` is
new in phase 1), `check.test.mjs`, `cli.test.mjs` and `update.test.mjs` among them. Over every node:test report in
the run: tests 2151, pass 2151, fail 0, skipped 0. No hygiene finding was raised, so there are no known findings of
plan.md row VII to list.

Earlier note from the implement step, kept: the orchestrator's T000 output was not handed to that step. The same
runner, `story-test.sh` in a fresh
worktree (run by `red.sh` on the red commit, which descends from the merge 11a748c), ran all 15 tracked
`scripts/contract/*.test.mjs`, `check.test.mjs`, `cli.test.mjs` and `update.test.mjs` among them, none skipped:

```text
scripts/contract/bulk.test.mjs
scripts/contract/bundle.test.mjs
scripts/contract/changes-json.test.mjs
scripts/contract/check.test.mjs
scripts/contract/cli.test.mjs
scripts/contract/drift-bulk.test.mjs
scripts/contract/drift-fixtures.test.mjs
scripts/contract/drift.test.mjs
scripts/contract/fixtures-json.test.mjs
scripts/contract/ops.test.mjs
scripts/contract/overlays.test.mjs
scripts/contract/registry.test.mjs
scripts/contract/remote.test.mjs
scripts/contract/routes-json.test.mjs
scripts/contract/update.test.mjs
```

## node --test scripts/contract/remote.test.mjs

```text
ok 1 - init fails: the injected run error is rethrown unchanged and no directory remains
ok 2 - fetch fails on an unreachable local URL: the git error is rethrown and no directory remains
ok 3 - fetch fails on a missing ref of a reachable repository: the git error is rethrown and no directory remains
ok 4 - rev-parse fails on a tag that names a tree: the git error is rethrown and no directory remains
ok 5 - show fails: the injected run error is rethrown unchanged and no directory remains
ok 6 - a removal failure still rethrows the original git error
ok 7 - a successful fetch keeps its directory until cleanup() and leaves none after it
# tests 7
# pass 7
# fail 0
# skipped 0
```

## pnpm contract:check && pnpm test:contract

Exit 0. Drift still exits 2 on a failed fetch (US1 scenario 5):

```text
contract gate: ok (204 vendored files, 5 anchor files, 157 fixtures, 2 bulk pages, 6 bulk documents, 663 records checked for coherence, 255 files in the hygiene scope, 221 files in the provisional scan, 77 JSON examples, 134 JSON fixtures, 10 routes, 1 bundled document, 5 change items)
ok 152 - drift: an upstream that cannot be fetched (a local path that does not exist) is unreachable, exit 2
ok 166 - exitCodeFor: only a failed git fetch is unreachable; every other error is 3
# tests 263
# pass 263
# fail 0
# skipped 0
```

## node scripts/gate-proof.mjs leg --gate contract (out: a temporary directory outside the repository)

```text
gate-proof: contract proven (clean 0, planted 1, 217755 ms)
```

## node scripts/check-hygiene.mjs

```text
hygiene: 0 finding(s)
```

No findings on the working tree, so no known findings to list.

## pnpm lint

Exit 0 (eslint, `--max-warnings 0`).
