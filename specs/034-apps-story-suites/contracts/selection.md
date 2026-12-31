# Contract: selection additions (`story-suites.mjs`)

Extends `specs/014-story-test-ts-suites/contracts/story-suites.md` as amended by 032.

```text
node story-suites.mjs --from <sha> --to <sha> [--feature <rel-dir>]
→ {"suites":[...], "uncovered":[...], "shared":[...], ...032 keys...,
   "shared_only":[...], "leg_inputs":{"studio-desktop":[...], "e2e-faults":[...]}}
```

Exit 0, or 2 on a git or usage error (nothing on stdout), as today.

## Ownership (plan D1)

| Path | Owners | Runner for a test file |
|---|---|---|
| `apps/desktop/**` (not `src-tauri/**`, `ipc-fixtures/**`) | `desktop` (+ `node` for `*.test.mjs`) | `apps/desktop/test/**/*.test.ts` → `desktop`; `*.test.mjs` → `node` |
| `apps/desktop/ipc-fixtures/**` | `desktop`, `cargo` | — |
| `apps/desktop/src-tauri/**` | `cargo` | `tests/**` → `cargo` |
| `apps/dashboard/web/**` | `dashboard-web` | `test/unit/**/*.test.ts`, `test/integration/**/*.test.ts`, `test/e2e/**/*.spec.ts` → `dashboard-web` |
| `apps/dashboard/fixtures/**` | `dashboard-web`, `cargo` | — |

Each suite id, its ownership rows and its `test_pathspec` entry land in the same phase as its runner (plan D1,
Phasing): `desktop` in phase 3, `dashboard-web` in phase 4.

## Exported functions (new)

- `legOnly(readFile) → boolean` (plan D5). `readFile(path) → string | null`.
- `workspaceMember(readFile, dir) → boolean` (plan D2): `dir` matches a `packages` glob of `pnpm-workspace.yaml` and
  no `!` negation.
- `e2eFaultsInputs(readFile, listFiles, changed, diffLines) → string[]` (plan D8). `diffLines(path)` returns the
  range's added and removed lines of the path.
- `packageRed(base, scaffold, overlaid, existsAt) → {accepted, reason}` (plan D10), used by `countBase`.
- `countBase` treats a `{"not_run": …}` suite and a `{"skipped": …}` tool as neutral (plan D10).
- `moduleRed` and `compileRed` gain the new suites and legs (plan D10).

## Invariants (pinned by tests)

- `LEG_SUITES` never appear in `suites`.
- `shared_only ⊆ suites ∩ PACKAGE_SUITES`; `PACKAGE_SUITES` holds only `desktop` and `dashboard-web`.
- `leg_inputs` is computed whatever the opt-in record says.
