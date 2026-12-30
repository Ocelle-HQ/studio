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

- Every fixture under `contracts/studio/settings/fixtures/` passes: canonical form, error code and path, derived
  values, and the result validator's outcome for `result:*` fixtures. The harness rejects unknown fixture keys and
  a `name` that differs from the file stem, the enumerated names contain the minimum list, and the valid inventory
  fixtures together hold a row of each availability (FR-004).
- The dashboard check (`dashboard-fixtures-carry-no-paths-or-mutations`, FR-020, SC-004) passes.
- The two control tests pass, which means the rename and value-change controls were detected (D13).
- Every FR-016 row and every `SupervisionState` × `DegradedReason` combination maps as the table says. Totality
  over future variants is a compile-time property: `mission_status_health` names every variant of the three enums
  with no wildcard arm (plan D14).

## 2. TypeScript side

```sh
pnpm --filter @moes-media/mission-shell exec vitest run --project logic settings-parity host-settings late-results settings-boundary settings-surface
pnpm --filter @moes-media/mission-shell test:logic
pnpm --filter @moes-media/mission-shell typecheck
pnpm exec tsc --noEmit --strict --noUncheckedIndexedAccess --exactOptionalPropertyTypes --verbatimModuleSyntax \
  --isolatedModules --skipLibCheck --target ES2023 --module ESNext --moduleResolution Bundler \
  packages/mission-ui/src/contract/settings/*.ts
pnpm lint:no-io
pnpm lint:data-driven
pnpm lint
```

The mission-shell `typecheck` (svelte-check) also checks the mission-ui settings modules it imports. The scoped
`tsc` checks the settings modules on their own, with the options of `tsconfig.base.json`. The package-wide
`pnpm --filter @moes-media/mission-ui typecheck` fails at the base (TS2307 on `@spec-kitty/elements`, dormant gate
`typecheck`, #9 to #14): report it as not run.

The expected result:

- The same fixtures give the same results as in Rust.
- The capability fallback is the empty set for an absent, sync-throwing, rejecting or non-decoding member and for
  each fixture set's expected set; no console method is called and no unhandled rejection is reported.
- The entry-point order of the contract (§ Entry points) holds, including the apply location check (a
  `customLocation` patch without `tools.edit-path` answers `capability-missing` and the host is not called).
- The late-result helper drops every sequence US5 lists.
- The walker finds that `src/testing.ts` reaches the fixtures through `src/client/settings-fixture.ts` (positive
  control), and the public entries do not reach them (guard).
- The mission-ui settings module graph reaches no `elements/`, `lit` or `@spec-kitty/*` module.
- `src/shell.ts` re-exports exactly the pinned settings names, and no `Shell.svelte` or controller code calls a
  settings entry point.
- Every pre-existing logic test still passes (SC-003). SC-003 evidence is "logic tests pass unchanged; browser mount
  tests not run (#69)": no mount path calls the new members in this mission.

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

Attach the redacted output (`tooling/speckit/bin/redact-sandbox-paths.sh`) of steps 2 to 4 and of sections 1 to 3,
tied to the tested commit. Also attach the field ownership table (data-model.md) and the fixture location
(`contracts/studio/settings/fixtures/`). Task T025 runs steps 1 to 4 once both runtimes exist and records the output
in the phase 3 evidence; no change from these steps is committed.

## 5. No tools, no network, no process (SC-005, US1 scenario 4)

The evidence is a static check of the mission's test files plus an offline run:

```sh
grep -nE 'std::process|Command::new|std::net|TcpStream|UdpSocket|home_dir|temp_dir' \
  crates/studio-core/tests/settings_parity.rs crates/studio-core/tests/settings_health.rs
grep -nE "child_process|node:net|node:http|node:https|node:dgram|node:os|fetch\(|WebSocket" \
  packages/mission-shell/test/logic/{settings-parity,host-settings,late-results,settings-boundary,settings-surface}.test.ts
CARGO_NET_OFFLINE=true cargo test -p studio-core --offline --test settings_parity --test settings_health
command -v git spec-kitty mission-status specify
```

The expected result: both `grep` commands print nothing; every file read in those tests resolves under the repository
root (from `CARGO_MANIFEST_DIR` or `import.meta.url`, checked at each read call site); the offline run passes. The
last command only reports which of the four tools the machine happens to have: no test starts them, so their
presence or absence cannot change a result. Each phase records the checks for the test files it adds (phase 2: the
Rust files; phases 3 and 4: the TypeScript files).
