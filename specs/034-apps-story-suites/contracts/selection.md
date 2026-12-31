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

## Exported functions (new)

- `legOnly(readFile) → boolean` (plan D5). `readFile(path) → string | null`.
- `featureOnlyFiles(readFile, listFiles, changed) → string[]` (plan D8).
- `packageRed(base, scaffold, overlaid, existsAt) → {accepted, reason}` (plan D10), used by `countBase`.
- `moduleRed` and `compileRed` gain the new suites and legs (plan D10).

## Invariants (pinned by tests)

- `LEG_SUITES` never appear in `suites`.
- `shared_only ⊆ suites`; contains only `desktop` and `dashboard-web`.
- `leg_inputs` is computed whatever the opt-in record says.
