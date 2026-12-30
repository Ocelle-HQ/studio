# Quickstart: validating 030 tool-vocabulary

Every command runs from the repository root, needs no network, and needs none of Git, Spec Kitty, Mission Status or
`specify` installed (SC-005). Report each command as run or not run, with its result, against the tested commit.

## Prerequisites

- Rust toolchain from `rust-toolchain.toml`; `pnpm install --frozen-lockfile` done.

## 1. Rust side (focused first)

```sh
cargo test -p studio-core --test settings_parity
cargo test -p studio-core --test settings_health
cargo fmt --all --check
cargo clippy --workspace --all-targets --frozen -- -D warnings
cargo test -p studio-core
```

The expected result:

- Every fixture under `contracts/studio/settings/fixtures/` passes: canonical form, error code and path, and derived
  values.
- The two control tests pass, which means the rename and value-change controls were detected (D13).
- Every FR-016 row and every `SupervisionState` × `DegradedReason` combination maps as the table says.

## 2. TypeScript side

```sh
pnpm --filter @moes-media/mission-shell exec vitest run --project logic settings-parity host-settings late-results settings-boundary
pnpm --filter @moes-media/mission-shell test:logic
pnpm --filter @moes-media/mission-shell typecheck
pnpm --filter @moes-media/mission-ui typecheck
pnpm lint:no-io
pnpm lint
```

The expected result:

- The same fixtures give the same results as in Rust.
- The capability fallback is the empty set for an absent, throwing, rejecting or malformed member.
- The entry-point order of the contract (§ Entry points) holds.
- The late-result helper drops every sequence US5 lists.
- The public entries do not reach the fixtures.
- Every pre-existing logic test still passes (SC-003).

The mission-shell browser project (`unit`) and the mission-ui vitest projects are not run (#69, and not in CI).
Report them as not run.

## 3. Contract and hygiene unchanged

```sh
pnpm contract:check
npm run hygiene
```

Both must still pass with `contracts/studio/` present (D1).

## 4. Manual compatibility control (for the PR)

Show a failing control next to the passing round trips:

1. In `crates/studio-core/src/settings/tools.rs`, rename the decoded key `lastCheckedAt` to `lastCheckAt` (in one
   place only).
2. `cargo test -p studio-core --test settings_parity`: it fails, naming fixtures such as
   `inventory-desktop.json` and the pointer `/tools/0/lastCheckedAt` (`unknown-field`).
3. Revert. Do the same in `packages/mission-ui/src/contract/settings/decode.ts` and run the TypeScript parity test:
   it fails the same way.
4. Change one value in `contracts/studio/settings/fixtures/degraded.json` (for example `"reason": "not-found"` →
   `"cannot-execute"`) without changing `expect`. Both parity suites fail, naming the file and the pointer. Revert.

Attach the redacted output of steps 2 to 4 and of sections 1 to 3, tied to the tested commit. Also attach the field
ownership table (data-model.md) and the fixture location (`contracts/studio/settings/fixtures/`).
