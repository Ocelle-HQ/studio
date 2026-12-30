# Tasks: Align mission-shell's svelte peer pin with the workspace pin

**Op**: [op.md](op.md) | **Plan**: [plan.md](plan.md)

## Phase 1: Align mission-shell's svelte peer pin with the workspace pin

Red test is TypeScript in the Node `logic` project; no Rust, so no `tdd-exempt.md`. Must land on main before mission
031's phase 1.

- [ ] T001 Red: add `packages/mission-shell/test/logic/svelte-pin.test.ts` with the four tests of plan.md ("The
  guard"): peer pin equals the root pin and is exact; the lockfile's `packages/mission-shell` importer specifier
  equals the root pin; `packages` holds exactly one `svelte@<root pin>` key and `snapshots` only `svelte@<root
  pin>(...)` svelte keys; `apps/storybook`'s svelte equals the root pin (guard, passes). Run `pnpm --filter
  @moes-media/mission-shell test:logic` and confirm tests 1 to 3 fail on 5.57.1 vs 5.60.2. Commit alone.
  Prerequisites: none. Adds: `packages/mission-shell/test/logic/svelte-pin.test.ts`.
- [ ] T002 Green: set `peerDependencies.svelte` to `5.60.2` in `packages/mission-shell/package.json` and run
  `pnpm install` with the pinned pnpm and the age gate on; confirm the lockfile diff only moves the mission-shell
  importer to 5.60.2 and removes the `svelte@5.57.1` package and snapshot entries; no exception entry, no
  `minimumReleaseAgeExclude`, no stand-in. `test:logic` and `typecheck` pass. Prerequisites: T001. Modifies:
  `packages/mission-shell/package.json`, `pnpm-lock.yaml`.
- [ ] T003 Evidence: run `pnpm install --frozen-lockfile`, `pnpm --filter @moes-media/mission-shell typecheck`,
  `pnpm --filter @moes-media/mission-shell test:logic` and `pnpm --filter @moes-media/mission-shell exec vitest run
  --project unit`; record that no `Missing "./internal/init-operations"` unhandled error appears and the per-file
  result, listing files that fail only on stale `@spec-kitty/*` imports as out of scope. If Playwright's Chromium
  build is missing, use a per-run `PLAYWRIGHT_BROWSERS_PATH` directory in the scratch area that symlinks the expected
  build directory to the cached one under `/opt/pw-browsers` (lane 032's probe); never commit it. A browser that
  will not start is exit 2 with its cause. Redact with `tooling/speckit/bin/redact-sandbox-paths.sh`.
  Prerequisites: T002. Adds: phase evidence under `ops/018-mission-shell-svelte-align/` as the implement workflow
  names it; no source change.
