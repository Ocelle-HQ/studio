# Contract: story-suites.mjs

`node tooling/speckit/bin/story-suites.mjs --from <sha> --to <sha> [--feature <rel-dir>]`, run in the main checkout.
Prints one JSON object; exit 0, or 2 on a git or usage error.

```json
{"suites":["mission-shell"],"uncovered":[],"svelte_only":["packages/mission-shell/test/shell/entry.test.ts"],"shared":[]}
```

| Paths | Effect |
|---|---|
| `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `package.json`, `.npmrc`, `Cargo.toml`, `Cargo.lock`, `rust-toolchain.toml`, `tooling/speckit/**`, `.specify/extensions/story/**` | shared: all suites |
| `**/*.test.mjs`, `scripts/**`, `tooling/speckit/test/**` | `node` |
| `crates/**`, `apps/*/src-tauri/**`, `apps/dashboard/server/**` | `cargo` |
| `packages/mission-shell/**`, workspace deps of mission-shell (`packages/mission-ui/**`, `vendor/ocelle/**`) | `mission-shell` |
| mission-shell `test/**/*.test.ts` outside `test/logic/` | also listed in `svelte_only` |
| `test_pathspec` matches not run by a selected suite (other `*.test.ts`, `*.spec.ts`, `gates/**/*.selftest.ts`, `gates/plants/**`) | `uncovered` |
| `<feature>/**`, `knowledge/speckit-flows/runs/**` | ignored |
| anything else | no suite |

Exported `select(paths, {testPathspec})` is the pure function the CLI wraps.
