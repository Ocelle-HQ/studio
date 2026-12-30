# Research: 030 tool-vocabulary

Each entry gives the decision, its rationale and the alternatives considered. Facts were checked against the mission
base (`d4d0650`, main) on 2026-12-30.

## R1 Where the contract lives

- **Decision**: `contracts/studio/settings/` holds `README.md` (the contract document) and `fixtures/*.json`.
- **Rationale**: FR-001 needs a Studio-owned location under `contracts/` that is separate from vendored material.
  `contracts/` holds `spec-kitty/` (vendored) and `fixtures/mission-status.*` (derived from the vendored examples by
  `pnpm contract:generate`). `scripts/contract/check.mjs` (gate `contract`, checks C1 to C8) reads only those two
  places, so a sibling `studio/` directory is outside its scope. Phase 1 verifies this by running
  `pnpm contract:check`.
- **Alternatives**:
  - `contracts/fixtures/settings.*`: rejected, because that directory is generated and byte-compared by the contract
    gate.
  - `packages/mission-ui/src/contract/`: rejected, because Rust tests would then read from a TypeScript package, and
    the contract would not be under `contracts/` as constitution III and FR-001 ask.

## R2 Schema and generated types, or hand-written types pinned by fixtures

- **Decision**: hand-written types and decoders on both sides; one shared fixture set; parity tests on both sides.
- **Rationale**: there are 7 small document types. A schema plus generators would bring a toolchain (JSON Schema or
  OpenAPI authoring, a TypeScript generator, possibly a Rust generator), a regeneration gate like `contract:check`,
  and a second representation to keep in step. The fixture-first approach meets FR-003 and FR-006 directly. Keep CI
  lean (operator context).
- **Alternatives**:
  - JSON Schema + `openapi-typescript`: the TypeScript side would be generated but Rust would still be hand-written,
    so a parity test is still needed. More moving parts.
  - `ts-rs` (Rust → TypeScript): a new Rust dependency, and it cannot express the decode-error codes or the
    deterministic check order.
  - `typify` (schema → Rust): a new dependency with the same limits.

## R3 Owning crate

- **Decision**: a module `studio_core::settings` in `crates/studio-core`.
- **Rationale**: `studio-core` already owns the core's health types the mapping reads (`status.rs`, `discovery.rs`)
  and already depends on `serde_json`. The module is pure. Both future hosts (016, 017) already depend on
  `studio-core` by design. No dependency edge is added.
- **Alternative**: a new crate `studio-settings`. It would have to depend on `studio-core` for the FR-016 mapping,
  or the mapping would move to the core and depend on the new crate. Either adds a crate to fmt, clippy and test,
  and a dependency edge, for no boundary benefit. Rejected.

## R4 Where the TypeScript types live and where their tests run

- **Decision**: types and pure functions in `packages/mission-ui/src/contract/settings/`, with an `index.ts` that
  re-exports them. Every Node consumer (the parity test, the shell's settings module, `testing.ts`, the settings
  fixture host) imports only the side-effect-free deep path `@moes-media/mission-ui/src/contract/settings/index`;
  the `@moes-media/mission-ui` root also re-exports them for screens. Parity tests in mission-shell's `logic` vitest
  project.
- **Rationale**: constitution I says screens take data typed from the published contracts, and the existing contract
  types are in `mission-ui/src/contract/`. The mission-ui vitest projects (`unit`, `perf`) run in browser mode and
  are not run by CI (`.github/workflows/ci.yml` runs only `pnpm --filter @moes-media/mission-shell test:logic` for
  TypeScript logic). The mission-shell logic project is Node, so tests placed there run in CI with no new job and do not depend on the
  dormant browser project (#69). It does **not** import runtime values from the `@moes-media/mission-ui` root today:
  every mission-ui import under `test/logic` and `src/core` is `import type`, and a probe that runtime-imports the
  root fails in the logic project with "Cannot find package '@spec-kitty/elements'" (the root registers elements,
  through `src/elements/sk-artifact-screen/sk-artifact-screen.ts`, and `@spec-kitty/*` was removed, see
  `gates/dormant.json`). The same probe importing a deep module passes. So Node code takes the deep path, following
  the C-002 deep-import precedent of `packages/mission-shell/src/client/port.ts`, and a logic test asserts that the
  settings module graph reaches no `elements/`, `lit` or `@spec-kitty/*` module.
- **Alternatives**:
  - a Node project in mission-ui: a new vitest project and a new CI step;
  - types in mission-shell only: screens would import from the shell, which inverts the current direction
    (`mission-shell` → `mission-ui`).

## R5 Decoding and error determinism

- **Decision**: decoders over generic JSON, returning the first `{ code, path }` in a documented order.
- **Rationale**: FR-005 and FR-024 need the same code for the same input on both runtimes. `serde`'s
  `deny_unknown_fields` gives an English message, stops at its own point, and depends on field declaration order;
  the TypeScript side cannot match that. A small hand-written walk is cheap at this size and lets the parity tests
  compare `path` too, which makes failures name the field (SC-002).
- **Alternative**: serde derive plus classifying the error messages. Brittle across serde versions. Rejected.

## R6 Canonical form

- **Decision**: sorted keys (code point order), compact JSON, absent optionals omitted, no `null`. Known keys are
  ASCII, but unknown input keys are arbitrary, and the smallest unknown key is reported (contract § Decode order), so
  TypeScript compares by code point and never with the default `sort()` or `<` (UTF-16 code units); fixtures with
  keys straddling the surrogate range pin it.
- **Rationale**: it is independent of struct field order and of JavaScript object insertion order. The workspace
  `serde_json` has `preserve_order` enabled (`Cargo.toml`), so Rust must sort explicitly. Comparing canonical
  strings is a byte comparison and gives simple diffs.
- **Alternative**: compare by deep equality. That would not catch a field one runtime encodes and the other drops on
  re-encode. Rejected.

## R7 Capabilities answer shape (spec gate)

- **Decision**: the operator chose SPEC-3-01 = A at the spec gate. `capabilities()` answers a bare capability
  document, with no envelope, result or late-result subject; failure falls back to the empty set.
- **Rationale (from the gate)**: it matches FR-010 and US2 and the older-host fallback, and keeps the capability
  fixtures as bare documents for mission 029.

## R8 Late-result identity source

- **Decision**: request identities come from an injectable `nextId` function; the default is a per-helper counter
  (`r1`, `r2`, …).
- **Rationale**: there is no time or randomness in shell logic (C-001 style determinism, as `client/fixture.ts`
  does). Identities only need to be unique per helper instance, because the helper compares them by equality.
- **Alternative**: `crypto.randomUUID()`: non-deterministic in tests. Rejected.

## R9 Hosts 016 and 017

- **Finding**: PR #127 (desktop host design) and PR #128 (dashboard host design) are open design PRs; neither is
  built. Neither defines settings members. The capability list is data; nothing in this vocabulary names Tauri or
  axum types, so either host can implement the members unchanged.

## R10 Synthetic data in fixtures (constitution VII)

- **Decision**: locations `/usr/bin/git`, `/usr/local/bin/spec-kitty`, `C:\Program Files\Git\bin\git.exe`,
  `\\tools.example\share\git.exe`, `/usr/bin/git --version` (the valid single-location case of SPEC-2-03); project ids
  `project-example-1` and `project-example-2`; times `2026-10-01T09:30:00Z` and nearby.
- **Rationale**: no home, user or temporary paths; `example` names; the hygiene gate stays green.
