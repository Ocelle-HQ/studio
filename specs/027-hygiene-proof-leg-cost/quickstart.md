# Quickstart: check mission 027

Prerequisites: a clean, committed checkout and Node 22. Fetch the packages the way the hygiene proof job does:
`node .github/scripts/locked-fetch.mjs yaml ajv`. Do not run a workspace install. The steps work as root and as an
ordinary user (plan D3).

0. Before (FR-011, plan D11): before phase 1, record the push-to-main CI run at the feature's base: run id, job id and
   the `hygiene proven` ms. If it has no passing hygiene leg, `docs/ci.md`'s figure stands (336 385 ms, run
   52222116959).
1. Unit tests: `node --test scripts/gate-proof`. Every D9 case passes.
2. The leg one plant at a time: `node scripts/gate-proof.mjs leg --gate hygiene --jobs 1 --out proof-output/frag1`.
   At the phase 1 head, before `--jobs` exists, run it without `--jobs 1` (the default is 1).
   It prints one line per run, 28 in all, then the summary line and "proven". The fragment's `runs` holds 28 entries
   and `jobs` is 1. The refusing stages match `research/measure-dee076e.jsonl`: index 1 for 25 plants, 2 for
   `plant-hygiene-node-test`, and 0 for the sync plant.
3. The leg with the pool: `node scripts/gate-proof.mjs leg --gate hygiene --jobs 4 --out proof-output/frag4` (4, or
   the N step 6 fixes). It
   shows the same 28 runs with the same exits, matches and refusing stages, a lower `durationMs`, and `start` and
   `worker` values showing the clean run on worker 0 beside the first plants. Afterwards `git status --porcelain` is
   empty and `git worktree list` shows only the checkout.
4. Deadline: run step 3 with `--deadline-ms 5000`. It fails with "deadline reached; unfinished: ...", and no
   `node` or `pnpm` process of the leg is left running (`pgrep -f check-hygiene`). Without `--deadline-ms` the leg
   has no deadline. `node scripts/gate-proof.mjs leg --gate rust --jobs 2` is refused (no stage-traced runner).
5. Coverage and assembly: `node scripts/gate-proof.mjs coverage` passes, and `node scripts/gate-proof.mjs local`
   (every gate) assembles a record whose gate entries all carry `runs` and `jobs`. The D10 unit tests show that a
   `defaults.run` or `container:` on a gate job makes coverage fail.
6. Pool mix (start of phase 2): measure the leg with N = 3, 4 and 5, and record the durations and the chosen N in
   research.md § R2.
7. Headroom (FR-011): merge `claude/tooling-story-test-suites` locally into a throwaway branch, record its head SHA,
   repeat step 3, and record the result in research.md § R2; the feature summary quotes it at landing. Over 250 s raises the fork of plan D8.
8. CI at the phase 1 head (FR-011): the hygiene proof leg runs in CI at the phase 1 head (the serial breakdown on
   the new harness, not the Before figure).
9. Final head and after #150 (FR-011, at landing, in this order): if #150 is on main before this feature merges,
   merge main first; that merge is the final head. Otherwise file the non-blocking follow-up (approvals.md,
   SPEC-2-01). Then run the hygiene proof leg in CI twice at the final head and record each run's duration and
   per-run breakdown in `docs/ci.md` and the feature summary. Each leg is proven and takes at most 480 s, below the
   serial post-#150 baseline (SC-001, amended after plan D8's fork; the 300 s goal is #179/#180).
