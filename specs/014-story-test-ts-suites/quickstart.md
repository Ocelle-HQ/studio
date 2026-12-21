# Quickstart: validating 014

Prerequisites: warm pnpm store and cargo cache (`pnpm install --frozen-lockfile` and `cargo fetch` once in the main
checkout); no uncommitted changes under `tooling/speckit` or `.specify/extensions/story` (the flow reports
`unavailable` otherwise).

1. Tooling tests in the hygiene gate: `pnpm test:scripts` — all pass.
2. Flow-only tooling tests: `pnpm test:story-flow` — all pass, none skipped (needs the warm store and cargo).
3. #63 reproduction: `node --test tooling/speckit/test/story-test-worktree.test.mjs` — hygiene files ran 2 of 2,
   exit 0.
4. Unchanged base as root: in a fresh worktree of HEAD run the configured `setup_command`, then
   `bash tooling/speckit/bin/story-test.sh` — exit 0 (or a #62 cargo failure naming the supervisor test); no SKIPPED.
5. Selection: `node tooling/speckit/bin/story-suites.mjs --from <base> --to HEAD` for a mission-shell-only range
   prints `"suites":["mission-shell"]`.
6. Rust compile-red: the fixture-crate cases of `story-test-fixtures.test.mjs` — the accepted case is counted 1 with
   the raw exit 2 recorded, and so are a crate added in the scaffold (O2) and a `CARGO_BIN_EXE_<name>` error for a
   binary the phase adds (amendment 4); syntax error, type mismatch, error in `src/`, no scaffold and a binary that
   already exists on base stay 2.
7. Missing relative module on base: the Node and vitest `logic` cases of `story-test-fixtures.test.mjs` — the Node
   accepted case is counted 1 with the raw exit 2 recorded; bare package, error from a source file, module missing at
   HEAD, no scaffold and (Node) an error in a child stay 2.
8. Selection of plants: `story-suites.mjs` for a range that changes only a `gates/plants/**` file prints
   `"suites":["node"]` and no `uncovered`.
9. Timing: record setup (in a worktree made by `story_run_tests_at`), each suite and a mission-shell-only
   `tdd-check` in `reviews/phase-N/` notes; budget per plan (setup ≤ 5 s, focused run < 60 s).
10. `node tooling/speckit/bin/sync-check.mjs` — exit 0.
