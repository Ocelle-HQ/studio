# Phase 3 review round 1: fixes

Tested candidate: 1999c4b001ce5fe9b7025c90cde8b31137144b69 (`pnpm test:contract` 286/286, `pnpm run test:scripts`
1381/1381, `pnpm lint` clean, all on a clean committed tree).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed | existing `tooling/speckit/test/story-test-exit.test.mjs` "spawn guard: no tracked *.test.mjs starts node with an env that drops the hook" (red at 0846cd7: 1 pass, 1 fail, as the review reproduced; green at 1999c4b); also clears `tooling/speckit/test/tdd-check.test.mjs:193` | `scripts/contract/cli.test.mjs` `run`: the `childEnv` helper is removed and the child environment is a local `const env = { ...process.env, GIT_ALLOW_PROTOCOL: 'file', CONTRACT_CORE_URL: NO_CORE, ...overrides }` passed as `env`, a form the guard accepts. Same defaults and per-call overrides; the guard is unchanged. No separate red commit: the defect is in a test helper and the failing guard test already in the tree is the red evidence (step 3, test-defect path). |
| R1-02 | deferred: note only, no change required by the review; a later change may refuse repeated flags for every option | — | `scripts/contract/update.mjs` |
