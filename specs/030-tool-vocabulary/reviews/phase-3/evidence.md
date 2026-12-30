# Phase 3 evidence: TypeScript vocabulary in mission-ui `contract/settings/`

All paths here are relative to the repository root. Command output is quoted after `tooling/speckit/bin/redact-sandbox-paths.sh`.

- Base: `94f34080` (`base.sha`).
- Contract pin (operator decision, below): `98cd22ff` `test(settings): pin the phase 2 decode choices and canonical
  escaping by fixtures`. It adds eleven fixtures and updates the README and `settings_parity.rs`.
  `studio_core::settings` does not change.
- Scaffold: `30b1d6f4` `chore(030-tool-vocabulary): phase 3 scaffold`, recorded by `scaffold.sh 3`
  (`"tests_touched":false,"recorded":true`). It adds `constants.ts` and `types.ts`, plus the exported signatures of
  `canonical.ts`, `decode.ts`, `rules.ts`, `validate.ts` and `index.ts`. Every function body throws
  `not implemented`. Nothing is wired in.
- Red: `ab764e2e` `test(settings): red TypeScript parity test`, recorded by `red.sh 3 phase` (`tests_only: true`,
  `red: true`, `exit_code: 1`; `red-phase.log`). Contracts changed in the phase, so all four suites run. node,
  contract and cargo exit 0. mission-shell exits 1 on `settings-parity.test.ts` only, and every pre-existing logic
  test passes.
  - 24 of the 26 tests fail. Each one fails with `Error: not implemented (n arguments)` from a scaffold body, so
    the behaviour is missing. None fails on syntax, an import or setup.
  - Two tests pass against the scaffold:
    - the module graph guard of T019 (plan D6 says it is a guard and not part of the red claim);
    - the T019 README table check (the contract table against the FR-022 list in the test). It reads only the
      contract. Its link to the module ("agrees with the module: …") is a separate test and is red.
- Tested candidate: `e014cb90` `feat(030-tool-vocabulary): phase 3 — TypeScript vocabulary in mission-ui
  contract/settings`. The checks below ran on it with a clean working tree.

## Operator decisions applied

- **ARCH-009.** `contracts/studio/settings/README.md` is the authority. Where it differs from `data-model.md`, the
  TypeScript side follows the README and its fixtures.
- **Operator-stated rule U2 (2026-12-30).** `PreferencesSnapshot.project.projectId` must be a non-empty string, else
  `invalid-value`.
  - `decode.ts` `projectAt` enforces it. A missing key gives `invalid-value` at `/project`. A value that is not a
    string, or is empty, gives `invalid-value` at `/project/projectId`.
  - The fixtures `snapshot-project-empty-id` and `snapshot-project-missing-id` pass on both runtimes.
- **ARCH-010 and the phase 3 decision to pin them (relayed 2026-12-30).** The TypeScript decoders make the five
  phase 2 choices. Each choice is now stated in the README and pinned by fixtures that pass on both runtimes:

  | # | Choice | TypeScript | Fixtures |
  |---|---|---|---|
  | 1 | `tools.<any>.customLocation` is device-owned. `<any>` is any non-empty text, dots included. Its tool part is checked in the `unknown-tool` step. `tools..customLocation` is `unknown-field`. | `rules.ts` `locationFieldTool` and `fieldOwner`; `decode.ts` `checkPatch` steps 2 to 4 | `patch-location-tool-with-dots` (`unknown-tool`), `patch-location-tool-with-dots-under-application` (`invalid-scope`), `patch-location-empty-tool` (`unknown-field` at `/reset/0`) |
  | 2 | A `dashboard.widgets` patch value is decoded in the `invalid-value` step by the widget decoder. An unknown widget key there is `unknown-field` at `/set/dashboard.widgets/<i>/<key>`. | `decode.ts` `fieldValue` → `widgetsAt` | `patch-widgets-unknown-key` (unknown key and bad `visible` in one widget: `unknown-field` wins) |
  | 3 | Under the snapshot's `device.tools`, the smallest unknown tool id by code point is `unknown-tool`. The known entries are then decoded in tool table order. | `decode.ts` `deviceAt` (`rejectUnknown(…, TOOL_IDS, …, 'unknown-tool')`, then `for (const id of TOOL_IDS)`) | `snapshot-device-unknown-tools-smallest` (`/device/tools/bzr`), `snapshot-device-tools-table-order` (`/device/tools/spec-kitty/customLocation`) |
  | 4 | Times are checked by shape only: `YYYY-MM-DDTHH:MM:SS[.d+]Z`, upper-case `T` and `Z`, no range check. | `decode.ts` `isUtcTime` (one anchored regex) | `observation-time-shape-only` (valid `2026-13-32T25:61:61.5Z`), `observation-time-lower-case`, `observation-time-empty-fraction` |
  | 5 | `validateResult` answers `malformed-answer` for a `testTool` success when `request` is absent or is not a TestToolRequest. | `validate.ts` `isTestToolRequest` | `result-test-without-request`; and the TS test "a testTool answer whose request is a BrowseRequest is malformed-answer" |

  The fixture format now has an optional `expect.canonicalString`, compared byte for byte. The Rust harness changed
  in three ways:
  - it checks `expect.canonicalString`;
  - it accepts a `testTool` or `browseExecutable` result fixture with no `input.request`, and the validator then
    receives none;
  - `MINIMUM` lists the new names.

  A Rust control (`canonical_string_pin_is_compared_byte_for_byte`) and a TS control show that changing one escape
  in the pinned string fails, naming the file. The README minimum list names every one of the 136 fixtures. This
  was checked by a `grep` of each file stem.
- **ARCH-011 (string escaping), pinned in this phase by operator decision.**
  - README § Canonical form now states the rule: `\"` and `\\`; `\b \t \n \f \r`; `\u00XX` with lower-case hex for
    the other code points below U+0020; every other character written as itself, including `/`, U+007F, U+2028,
    U+2029, other non-ASCII characters and characters above U+FFFF.
  - `canonical.ts` writes strings and keys with `JSON.stringify`. For a string without a lone surrogate, that gives
    exactly what `serde_json` gives.
  - `capabilities-host-label-escapes` pins this through `expect.canonicalString`. Its expected string was written
    by hand in the generator and checked against `JSON.stringify` there. It passes in Rust (`serde_json`), so the
    two writers agree byte for byte.
  - The TS test also checks the writer against literal expected strings, not just one writer against the other.
    This mirrors `settings_canonical.rs` (review R1-01):
    - no whitespace;
    - code point key order at every level, the astral key against the private use area key included;
    - an integral `schemaVersion`;
    - array order;
    - every code point below U+0020, one by one, plus quote, backslash, `/`, U+007F, U+2028, U+2029, non-ASCII and
      astral characters;
    - the literal canonical strings of `desktop`, `capabilities-schema-version-float`, `inventory-desktop`,
      `snapshot-desktop`, `patch-theme` and the `result-test-ok` value.
  - A string with a lone surrogate is outside the contract: Rust cannot parse it.

## T025: checks on `e014cb90`

| Command | Result |
|---|---|
| `pnpm --filter @moes-media/mission-shell exec vitest run --project logic settings-parity` | 26 passed, exit 0 |
| `pnpm --filter @moes-media/mission-shell test:logic` | 19 files, 447 tests passed, exit 0 |
| `pnpm --filter @moes-media/mission-shell typecheck` (svelte-check) | 0 errors, 0 warnings, exit 0 |
| scoped `tsc` of quickstart § 2 over the seven `contract/settings/*.ts` files | no output, exit 0 |
| `pnpm lint:no-io` | exit 0 |
| `pnpm lint:data-driven` | exit 0 |
| `pnpm lint` | exit 0 |
| `pnpm hygiene` | 0 findings, exit 0 |
| `cargo fmt --all --check` | no output, exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | exit 0 |
| `cargo test -p studio-core` | every target ok, exit 0 (`settings_parity` 8, `settings_canonical` 11, `settings_health` 9) |
| `cargo test --workspace --frozen` | every target ok, exit 0 |
| `pnpm --filter @moes-media/mission-ui typecheck` | **not run** (dormant; #9 to #14) |
| mission-shell browser project `unit`, mission-ui vitest projects | **not run** (#69) |

The package-wide mission-ui typecheck was started only to confirm it is the dormant failure. It exits 2 with two
errors, both TS2307 and neither in `contract/settings`:

```
test/drift-part-selectors.test.ts(6,29): error TS2307: Cannot find module '@spec-kitty/elements/custom-elements.json' or its corresponding type declarations.
test/wp-part-selectors.test.ts(5,29): error TS2307: Cannot find module '@spec-kitty/elements/custom-elements.json' or its corresponding type declarations.
```

Parity and logic runs:

```
 Test Files  1 passed (1)
      Tests  26 passed (26)
exit=0
 Test Files  19 passed (19)
      Tests  447 passed (447)
exit=0
```

Rust settings targets (`cargo test -p studio-core`, the same counts in the offline run below):

```
     Running tests/settings_canonical.rs
test result: ok. 11 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
     Running tests/settings_health.rs
test result: ok. 9 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
     Running tests/settings_parity.rs
test result: ok. 8 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.02s
exit=0
```

Note on the local cargo run, the same as in phase 2: the first `cargo test -p studio-core` on the candidate failed in
`contract_check`, `settings_canonical` and other targets with `No such file or directory` under `<tmp>/crates/…`. The
`red.sh` worktree run had left test binaries in the shared target directory, built from a temporary worktree whose
`CARGO_MANIFEST_DIR` is compiled in. After `cargo clean -p studio-core` (and `-p studio-stub` for the workspace run)
every target passes. The results above are from after the clean.

## T025: manual compatibility control (quickstart § 4)

Each change was made in the working tree, run and reverted. None was committed, and `git status` was clean afterwards.

1. Rust: in `crates/studio-core/src/settings/tools.rs`, `OBSERVATION_KEYS` entry `"lastCheckedAt"` renamed to
   `"lastCheckAt"`. Running `cargo test -p studio-core --test settings_parity` gave:

   ```
   28 of 136 fixtures fail:
   inventory-desktop.json: expected a valid inventory, got unknown-field at "/tools/0/lastCheckedAt"
   test result: FAILED. 3 passed; 5 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.02s
   exit=101
   ```

2. TypeScript: in `packages/mission-ui/src/contract/settings/decode.ts`, `OBSERVATION_KEYS` entry `'lastCheckedAt'`
   renamed to `'lastCheckAt'`. The parity test gave:

   ```
   "inventory-desktop.json: expected a valid inventory, got unknown-field at \"/tools/0/lastCheckedAt\""
         Tests  7 failed | 19 passed (26)
   exit=1
   ```

3. `contracts/studio/settings/fixtures/degraded.json`, `input.tools[2].reason` changed from `"not-found"` to
   `"cannot-execute"`, with `expect` unchanged. Both suites fail and name the file, the pointer and both values:

   ```
   Rust:       degraded.json: the canonical form differs at "/tools/2/reason": got "cannot-execute", expected "not-found"
               test result: FAILED. 6 passed; 2 failed; …   exit=101
   TypeScript: "degraded.json: the canonical form differs at \"/tools/2/reason\": got \"cannot-execute\", expected \"not-found\""
                     Tests  2 failed | 24 passed (26)        exit=1
   ```

The field ownership table is README § PreferencesSnapshot, Field ownership. The fixtures are in
`contracts/studio/settings/fixtures/` (136 files).

## T025: SC-005 (quickstart § 5) for `settings-parity.test.ts`

The TypeScript `grep` prints nothing (grep exit 1 means no match):

```
$ grep -nE "child_process|node:net|node:http|node:https|node:dgram|node:os|fetch\(|WebSocket" \
    packages/mission-shell/test/logic/settings-parity.test.ts
exit=1
```

Every read resolves from `import.meta.url` under the repository. `ROOT` is `new URL('../../../../', import.meta.url)`,
which is the repository root. The test reads only these files:

- `readdirSync` and `readFileSync` on `FIXTURES` (`contracts/studio/settings/fixtures/`);
- `readFileSync(README)` (`contracts/studio/settings/README.md`);
- `readFileSync` on the files the module graph walk reaches, starting from `SETTINGS_SRC`
  (`packages/mission-ui/src/contract/settings/`) and following relative specifiers only.

```
11:import { readFileSync, readdirSync } from 'node:fs';
67:const ROOT = new URL('../../../../', import.meta.url);
68:const FIXTURES = new URL('contracts/studio/settings/fixtures/', ROOT);
69:const README = new URL('contracts/studio/settings/README.md', ROOT);
70:const SETTINGS_SRC = new URL('packages/mission-ui/src/contract/settings/', ROOT);
287:  const files = readdirSync(FIXTURES)
291:    const text = readFileSync(new URL(file, FIXTURES), 'utf8');
1020:    expect(fieldOwnershipTable(readFileSync(README, 'utf8'))).toEqual(FR_022.map((row) => [...row]));
1059:      const text = readFileSync(file, 'utf8');
```

The Rust offline run, which now includes the new fixtures, passes:

```
$ CARGO_NET_OFFLINE=true cargo test -p studio-core --offline --test settings_parity --test settings_health --test settings_canonical
test result: ok. 11 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
test result: ok. 9 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
test result: ok. 8 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.02s
exit=0
```

## Design notes for review

- The decoders return `DecodeResult<T>` (`{ ok: true, value } | { ok: false, error: { code, path } }`). Inside, the
  first error is thrown as a private `Failure` and caught at the public entry. Any other exception propagates as a
  defect.
- Only own members count (`Object.hasOwn`). A JSON key named `toString` or `__proto__` is an ordinary unknown key,
  and a test pins this.
- `CapabilitySet` is `ReadonlySet<Capability>`. It has no label member, and `rules.ts` and `validate.ts` take only
  the set (FR-009).
- The decoded value types have no discriminator. So `canonicalResultValue` and `validateResult` take the entry point
  and narrow the value by it (a cast), the same split as Rust's `ResultValue` match.
- No fixture was changed to make a test pass. The eleven new fixtures come from the operator decision above and
  passed in Rust before the TypeScript implementation existed.
