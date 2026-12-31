# Quickstart: validating the apps suites and legs

Prerequisites: a checkout of this branch with mission 032 merged, dependencies installed (`pnpm install --offline`),
the cargo cache warm. webkit2gtk is not needed: the legs' prerequisites are stubbed in the tests.

1. **Tooling tests** (`test:scripts`, no workspace needed):
   `node --test tooling/speckit/test/story-ts-map.test.mjs tooling/speckit/test/story-suites.test.mjs
   tooling/speckit/test/story-legs.test.mjs tooling/speckit/test/story-test-exit.test.mjs
   tooling/speckit/test/tdd-check-counted-exit.test.mjs` — all pass.
2. **Selection by hand**: `node tooling/speckit/bin/story-suites.mjs --from origin/main --to HEAD` on a branch that
   touches `apps/dashboard/fixtures/x.json` gives `suites` with `cargo` and `dashboard-web`; one that touches
   `tooling/speckit/` on `main` gives `shared_only` with `desktop` and `dashboard-web`.
3. **Runner on `main`** (no apps packages): `STORY_TEST_REQUIRED=desktop,dashboard-web,cargo
   STORY_TEST_SHARED_ONLY=$'desktop\ndashboard-web' bash tooling/speckit/bin/story-test.sh` logs both suites as not
   run and exits with cargo's result (SC-003).
4. **Legs without webkit2gtk**: `STORY_TEST_SUITES=studio-desktop bash tooling/speckit/bin/story-test.sh` in a
   worktree where the crate is leg-only exits 2 with `could not start: webkit2gtk-4.1 not found`.
5. **Integration leg cost** (D12): time `cargo build --locked --offline -p studio-dashboard -p studio-stub` warm on
   `main`; record it in the phase 4 evidence.
6. **Real packages**: recorded by 016 T031 / phase 3 and 017 T001 / phase 1 when the packages exist (not run here).
