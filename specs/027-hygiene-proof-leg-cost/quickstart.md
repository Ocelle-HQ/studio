# Quickstart: check mission 027

Prerequisites: a clean, committed checkout and Node 22. Fetch the packages the way the hygiene proof job does:
`node .github/scripts/locked-fetch.mjs yaml ajv`. Do not run a workspace install.

1. Unit tests: `node --test scripts/gate-proof`. Every D9 case passes.
2. The leg as before: `node scripts/gate-proof.mjs leg --gate hygiene --jobs 1 --out /tmp/frag1`. It prints one line
   per run, 28 in all, then "proven". The fragment's `runs` holds 28 entries. The refusing stages match
   `research/measure-dee076e.jsonl`: index 1 for 25 plants, 2 for `plant-hygiene-node-test`, and 0 for the sync
   plant.
3. The leg with the pool: `node scripts/gate-proof.mjs leg --gate hygiene --jobs 4 --out /tmp/frag4`. It shows the
   same 28 runs with the same exits, matches and refusing stages, and a lower `durationMs`. Afterwards
   `git status --porcelain` is empty and `git worktree list` shows only the checkout.
4. Deadline: run step 3 with `--deadline-ms 5000`. It fails with "deadline reached; unfinished: ...", and no
   `node` or `pnpm` process of the leg is left running (`pgrep -f check-hygiene`).
5. Coverage and assembly: `node scripts/gate-proof.mjs coverage` passes, and `assemble` accepts the fragments.
6. Headroom (FR-011): merge `claude/tooling-story-test-suites` locally into a throwaway branch, record its head SHA,
   repeat step 3, and record the result in the feature summary.
7. CI (FR-011): the hygiene proof leg runs in CI at the phase 1 head (the "before" breakdown) and at the final head,
   twice. Each final-head leg takes at most 300 s (SC-001).
