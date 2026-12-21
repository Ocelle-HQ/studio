# Quickstart: validating 014

Prerequisites: warm pnpm store and cargo cache (`pnpm install --frozen-lockfile` and `cargo fetch` once in the main checkout).

1. Tooling tests: `node --test tooling/speckit/test/*.test.mjs` — all pass, none skipped.
2. #63 reproduction: `node --test tooling/speckit/test/story-test-worktree.test.mjs` — hygiene files ran 2 of 2, exit 0.
3. Unchanged base as root: in a fresh worktree of HEAD run the configured `setup_command`, then
   `bash tooling/speckit/bin/story-test.sh` — exit 0 (or a #62 cargo failure naming the supervisor test); no SKIPPED.
4. Selection: `node tooling/speckit/bin/story-suites.mjs --from <base> --to HEAD` for a mission-shell-only range prints
   `"suites":["mission-shell"]`.
5. Timing: record setup, each suite and a mission-shell-only `tdd-check` in `reviews/phase-N/` notes; budget per plan
   (setup ≤ 5 s, focused run < 60 s).
6. `node tooling/speckit/bin/sync-check.mjs` — exit 0.
