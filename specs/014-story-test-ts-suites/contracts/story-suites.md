# Contract: story-suites.mjs

`node tooling/speckit/bin/story-suites.mjs --from <sha> --to <sha> [--feature <rel-dir>]`, run in the main checkout.
Prints one JSON object; exit 0, or 2 on a git or usage error.

```json
{"suites":["mission-shell"],"uncovered":[],"svelte_only":["packages/mission-shell/test/shell/entry.test.ts"],"shared":[]}
```

| Paths | Effect |
|---|---|
| `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `package.json`, `.npmrc`, `.nvmrc`, `tsconfig.base.json`, `contracts/**`, `Cargo.toml`, `Cargo.lock`, `rust-toolchain.toml`, `tooling/speckit/**`, `.specify/extensions/story/**` | shared: all suites |
| `scripts/contract/**` | `contract` |
| other `**/*.test.mjs`, other `scripts/**`, `tooling/speckit/test/**`, `gates/plants/**` (operator scope amendment 2 (i), 2026-12-21) | `node` |
| `crates/**`, `apps/*/src-tauri/**`, `apps/dashboard/server/**` | `cargo` |
| `packages/mission-shell/**` (including the `test/**` helpers, a `test_pathspec` entry), directories of the transitive `workspace:` dependencies of mission-shell (`packages/mission-ui/**`, `vendor/ocelle/**`) | `mission-shell` |
| mission-shell `test/**/*.test.ts` outside `test/logic/` | also listed in `svelte_only` |
| `test_pathspec` matches not run by a selected suite (other `*.test.ts`, `*.spec.ts`, `gates/**/*.selftest.ts`) | `uncovered` |
| `<feature>/**`, `knowledge/speckit-flows/runs/**` | ignored |
| anything else | no suite |

A suite is selected only when it owns a changed path. Tests of an unselected suite that read a changed path (for
example `*.test.mjs` files reading `packages/mission-ui`) do not run; CI is the regression gate (operator fork
decision 2026-12-21, squad round 1, PLAN-FRESH-1-004 b).

Exports:

- `select(paths, {testPathspec})`: the pure function the CLI wraps.
- `compileRed(result, overlaid, binsAdded)`: FR-016's conditions 1 and 2 for the cargo suite over a runner result
  file, the overlaid paths and the bin targets added between base and HEAD (operator scope amendment 4); returns
  `{accepted: boolean, reason}`; `countBase` applies the other-suites condition. The cargo test paths
  (`crates/*/tests/**`, `apps/*/src-tauri/tests/**`, `apps/dashboard/server/tests/**`) are defined here. `tdd-check.sh`
  adds the scaffold condition. Rows:
  [exit-mapping.md](exit-mapping.md#rust-compile-red-on-base-fr-016-operator-scope-amendment-2026-12-21).
- `countBase(base, scaffold, verdicts)`: the counted exit of the base run, 1 when every suite that gave 2 is accepted
  by its own rule and every other gave 0 or 1, with every reason (O5 a).
- `moduleRed(base, scaffold, overlaid, existsAt)`: FR-018 over the base and scaffold result files, the overlaid
  paths and an `existsAt(sha, path)` callback that `tdd-check.sh` backs with `git cat-file -e`; returns
  `{accepted: boolean, reason}` per suite (Node, `contract`, and mission-shell's vitest `logic` and svelte-check
  TS2307). Rows:
  [exit-mapping.md](exit-mapping.md#missing-relative-module-on-base-fr-018-operator-scope-amendments-2-and-3-2026-12-21).
