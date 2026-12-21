# Data Model: Rust crate rename to the studio- prefix

Old names below are written in spans that the FR-012 check excludes (this file is under `specs/`, FR-010 item 2).

## Workspace member

| Package (old) | Package (new) | Path (new) | Library | Binaries (new) |
| --- | --- | --- | --- | --- |
| `kitty-core` | `studio-core` | `crates/studio-core` | `studio_core` | `studio-fake-service` (test-only, `test = false`, `doc = false`) |
| `kitty-stub` | `studio-stub` | `crates/studio-stub` | `studio_stub` | `studio-stub` |
| `kitty-desktop` | `studio-desktop` | `apps/desktop/src-tauri` | — | `studio-desktop` (implicit) |
| `kitty-dashboard` | `studio-dashboard` | `apps/dashboard/server` | — | `studio-dashboard` (implicit) |

Validation: `crates/studio-core/tests/workspace.rs` pins exactly these four `(name, manifest path)` pairs.
Relationships: `studio-core` dev-depends on `studio-stub`; `studio-stub` dev-depends on `studio-core` (unchanged
shape).

## Crate-owned name

| Kind | Old | New | Where defined |
| --- | --- | --- | --- |
| Environment variable | `KITTY_MISSION_STATUS_SERVICE` | `STUDIO_MISSION_STATUS_SERVICE` | `studio-core/src/discovery.rs` `SERVICE_VAR` |
| Environment variable (tests) | `KITTY_SUPERVISION_TEST_HOST_ROOT` | `STUDIO_SUPERVISION_TEST_HOST_ROOT` | `studio-core/tests/supervision.rs` `HOST_ROOT_VAR` |
| HTTP header | `X-Kitty-Stub-Example` | `X-Studio-Stub-Example` | `studio-stub/src/lib.rs` `EXAMPLE_HEADER` (lowercase) |
| HTTP header | `X-Kitty-Stub-Fixture` | `X-Studio-Stub-Fixture` | `studio-stub/src/lib.rs` `FIXTURE_HEADER` (lowercase) |
| Default directory | `<root>/.kitty-stub/fixtures` | `<root>/.studio-stub/fixtures` | `studio-stub/src/main.rs` |
| Thread name | `kitty-core-spawner` | `studio-core-spawner` | `studio-core/src/supervisor/spawner.rs` |
| Temp dir (tests) | `kitty-core-test-ports` | `studio-core-test-ports` | `studio-core/tests/common/claims.rs` |
| Temp dir (tests) | `kitty-core-{label}-…` | `studio-core-{label}-…` | `studio-core/tests/common/mod.rs` |
| Temp dir (tests) | `kitty-stub-…` | `studio-stub-…` | `studio-stub/tests/{binary,openapi}.rs` |
| Prose | "Kitty core", "Kitty stub" | "Studio core", "Studio stub" | docs and comments |
| Host product name | "Kitty Desktop", "Kitty Dashboard" | "Ocelle Studio (desktop)", "Ocelle Studio (dashboard)" | docs and host doc comments |

State rule: no old name is read, accepted or produced after the change (no alias, no fallback).

## Checked name (FR-012)

- `group`: `A` | `B` | `C`.
- `pattern`: built from parts in `scripts/hygiene/crate-names.mjs` (research R4).
- `exception`: the `spec` + separator prefix (A and C).

## Finding

- `file`: repository-relative path.
- `line`: 1-based line of the match's first character.
- `rule`: `old-crate-name`.
- `match`: the matched text, line breaks shown as `\n`.

## Exclusion and allowed form

- `Exclusion`: `{ path | prefix, scope: whole-file | line-span | exact-string | group }`, closed list of seven entries
  (research R4, FR-010 items 1–7).
- `AllowedForm`: the two FR-013 forms, masked from the text before matching.

## Gate plant leg (new)

`{ gate: "hygiene", target: "plant-hygiene-crate-name.txt", generated, generator, expectFailPattern:
"[old-crate-name] plant-hygiene-crate-name.txt" }` (research R7).
