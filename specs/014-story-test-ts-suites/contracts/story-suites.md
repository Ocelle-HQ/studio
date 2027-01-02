# Contract: story-suites.mjs

> **Superseded in part by spec 032** (FR-008, FR-012; `specs/032-mission-ui-story-suite/contracts/story-suites.md`).
> The selection now has five suites (`mission-ui` joins), prints `browser`, `browser_not_selected` and `gates`
> beside the fields below, and a shared input selects every non-browser suite while a browser project is selected only
> by its own package's tests (until the transition flag `BROWSER_SELECTS_SOURCE` is flipped). `svelte_only` is gone:
> a mission-shell test file outside `test/logic/` selects the browser `unit` project. Where the two contracts differ,
> 032's applies.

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
- `compileRed(base, scaffold, overlaid, added)`: FR-016's conditions 1 to 3 for the cargo suite over the base and
  scaffold runner result files (`scaffold` null when there is no `scaffold.sha`), the overlaid paths and
  `added = {bins, packages}`: the bin targets (operator scope amendment 4) and the workspace member packages
  (`{name, dir}`, operator scope amendment 5) present at HEAD and not at base, which `tdd-check.sh` reads with
  `cargo metadata --no-deps --offline`. Condition 3 is per test binary: the scaffold's cargo suite exit is 1 and
  every target of a counted build error, and the test binary of every `orphan_tests[]` file (for a file that is no
  target's root, a binary of its package), is in the scaffold's `failed_binaries[]` (PLAN-FRESH-2-004 b). Returns
  `{accepted: boolean, reason}`; `countBase` applies the other-suites condition. The cargo test paths
  (`crates/*/tests/**`, `apps/*/src-tauri/tests/**`, `apps/dashboard/server/tests/**`) are defined here. Rows:
  [exit-mapping.md](exit-mapping.md#rust-compile-red-on-base-fr-016-operator-scope-amendment-2026-12-21).
- `countBase(base, scaffold, verdicts)`: the counted exit of the base run, 1 when every suite that gave 2 is accepted
  by its own rule and every other gave 0 or 1, with every reason (O5 a).
- `moduleRed(base, scaffold, overlaid, existsAt)`: FR-018 over the base and scaffold result files, the overlaid
  paths and an `existsAt(commit, path)` callback, `commit` being the role `base`, `head` or `scaffold`;
  `tdd-check.sh` binds each role to its commit and counts a path as present only when `git cat-file -t
  <sha>:<path>` gives `blob` (false for an absolute path, a `..` segment, an empty path or a sha that is not hex);
  returns `{accepted: boolean, reason}` per suite (Node, `contract`) and per mission-shell tool (vitest `logic` and
  svelte-check TS2307, from the result file's `tools`; `logic` is refused whenever `unhandled` is non-empty). For
  vitest and svelte-check it checks the specifier's candidates (FR-018 condition 2), not one resolved path. Rows:
  [exit-mapping.md](exit-mapping.md#missing-relative-module-on-base-fr-018-operator-scope-amendments-2-and-3-2026-12-21).
