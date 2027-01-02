# Quickstart: validating the apps suites and legs

Prerequisites: a checkout of this branch with mission 032 merged, dependencies installed (`pnpm install --offline`),
the cargo cache warm. webkit2gtk is not needed: the legs' prerequisites are stubbed in the tests.

1. **Tooling tests** (`test:scripts`, no workspace needed):
   `node --test tooling/speckit/test/story-ts-map.test.mjs tooling/speckit/test/story-suites.test.mjs
   tooling/speckit/test/story-legs.test.mjs tooling/speckit/test/story-test-exit.test.mjs
   tooling/speckit/test/tdd-check-counted-exit.test.mjs tooling/speckit/test/scope-check.test.mjs
   tooling/speckit/test/studio-story-workflow.test.mjs` — all pass. Time `pnpm test:scripts` before and after the
   phase; the mission's additions stay within 20 s on a 4-core runner (plan D12).
2. **Selection by hand**: `node tooling/speckit/bin/story-suites.mjs --from origin/main --to HEAD` on a branch that
   touches `apps/dashboard/fixtures/x.json` gives `suites` with `cargo` and `dashboard-web`; one that touches
   `tooling/speckit/` on `main` gives `shared_only` with `desktop` and `dashboard-web`.
3. **Runner on `main`** (no apps packages): `STORY_TEST_REQUIRED=desktop,dashboard-web,cargo
   STORY_TEST_SHARED_ONLY=$'desktop\ndashboard-web' bash tooling/speckit/bin/story-test.sh` logs both suites as not
   run and exits with cargo's result (SC-003).
4. **Legs without webkit2gtk**: `STORY_TEST_SUITES=studio-desktop bash tooling/speckit/bin/story-test.sh` in a
   worktree where the crate is leg-only exits 2 with `could not start: webkit2gtk-4.1 not found` (or `could not
   start: xvfb-run not found` where `xvfb-run` is missing).
5. **Real tools** (`test:story-flow`): the real-pnpm case runs pnpm 11.18 with the leg's exact `build:minimal`
   arguments against a fixture package (a matching package with the script, no matching package, a package without
   the script) and pins the exits.
6. **Cost on stand-ins** (D12, phase 6): on the fixture stand-in packages with the workspace's real `tsc`,
   `svelte-check` and vitest, time each tool of `desktop` and `dashboard-web` warm; then, in an empty
   `CARGO_TARGET_DIR`, run `cargo test --workspace --locked --offline --no-run` and right after it the integration
   leg's `cargo build --locked --offline --workspace --bins --message-format=json`, recording its wall time and the
   units not fresh. Record everything in `reviews/phase-6/notes.md` against the targets in plan.md; an overrun goes
   to the operator at the phase accept gate.
7. **Real legs**: not run in the designing environment (the Linux cloud session, no webkit2gtk-4.1, probed
   2026-12-31); recorded as not run in `reviews/phase-5/notes.md` and research R7. The real packages and legs are
   first run by 016 T031 / phase 3 and 017 T001 / phase 1 on `main` once this mission has landed.
