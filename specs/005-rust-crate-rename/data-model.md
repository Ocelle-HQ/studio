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
| Temp dir (tests) | `kitty-stub-…` | `studio-stub-…` | `studio-stub/tests/{binary,openapi,select,supervised}.rs` |
| Fake-service scenario file | `<root>/kitty-fake-service.json` | `<root>/studio-fake-service.json` | read by `studio-core/src/bin/studio-fake-service.rs`; written or read by `studio-core/tests/common/mod.rs`, `tests/reads.rs`, `tests/supervision.rs` |
| Fake-service count file | `<root>/kitty-fake-service.count` | `<root>/studio-fake-service.count` | `studio-core/src/bin/studio-fake-service.rs`; read by `studio-core/tests/status_mapping.rs` |
| Fake-service usage and stdout | `usage: kitty-fake-service …`, `kitty-fake-service: mode …` | `usage: studio-fake-service …`, `studio-fake-service: mode …` | `studio-core/src/bin/studio-fake-service.rs` |
| Process-name needle (tests) | `kitty-fake-service` in `/proc/<pid>/cmdline` | `studio-fake-service` | `studio-core/tests/common/mod.rs` (`wait_no_fakes` and the pid scan), `studio-core/tests/supervision.rs` |
| Process argv0 match (tests) | argv0 ending in `kitty-stub` | argv0 ending in `studio-stub` | `studio-stub/tests/supervised.rs` |
| Stub usage text | `usage: kitty-stub …` | `usage: studio-stub …` | `studio-stub/src/main.rs` `USAGE`; asserted by `studio-stub/tests/binary.rs` |
| Stderr prefix | `kitty-stub: …` | `studio-stub: …` | `studio-stub/src/main.rs`, `studio-stub/src/lib.rs` (accept retry) |
| Stderr prefix | `kitty-core: …` | `studio-core: …` | `studio-core/src/routes.rs` (embedded routes parse) |
| Prose | "Kitty core", "Kitty stub" | "Studio core", "Studio stub" | docs and comments |
| Host product name | "Kitty Desktop", "Kitty Dashboard" | "Ocelle Studio (desktop)", "Ocelle Studio (dashboard)" | docs and host doc comments |

State rule: no old name is read, accepted or produced after the change (no alias, no fallback). With only the old
service variable set, discovery ignores it and goes on to the `PATH` search for `mission-status-api` (spec US2-4,
FR-004; operator decision PLAN-SECURITY-1-003 option a); the README note and the `discovery.rs` module doc say so.

Consistency rule: no committed state in which the tests compile has the fake service's binary name and the
process-name needle disagreeing; if they diverged, `wait_no_fakes` would pass without finding any process (FR-007).
Phase 2 keeps it in three steps: the scaffold renames only the `[[bin]]` names (the existing tests, which use
`env!("CARGO_BIN_EXE_…")` with the old binary name, no longer compile, so the needle cannot pass vacuously); the red
commit switches the needle and the scenario and count file names in the tests (binary and needle agree from here on);
the green renames the scenario and count files in the fake service's source. Between red and green the scenario file
names differ, and the fake service exits at once with "no readable scenario file", an assertion failure, not a hang.

## Checked name (FR-012)

- `group`: `A` | `B` | `C`.
- `pattern`: built from parts in `scripts/hygiene/crate-names.mjs` (research R4).
- `exception`: the `spec` + separator prefix (A and C).

## Finding

The shape of `finding(rule, file, line, message)` in `scripts/hygiene/rules.mjs`:

- `rule`: `old-crate-name`.
- `file`: repository-relative path.
- `line`: 1-based line of the match's first character.
- `message`: the fixed text `old crate-owned name (value withheld)`; the matched text is never part of a finding.

Printed by the runner as `FINDING [old-crate-name] <path>:<line>: old crate-owned name (value withheld)`.

## Exclusion and allowed form

- `Exclusion`: `{ path | prefix, scope: whole-file | line-span | anchored-lines | exact-string | group | plant-leg }`,
  closed list of seven entries (research R4, FR-010 items 1–7). Item 4 is `anchored-lines` (the allow-list entry's
  lines in `rules.mjs` and its test lines in `hygiene.test.mjs`, by fixed anchors); item 7 is whole-file for
  `crate-names.mjs` and `crate-names.test.mjs` and `plant-leg` (the one leg object holding the FR-012
  `expectFailPattern`) in `gates/plants/hygiene/plant.json`.
- `AllowedForm`: the two FR-013 forms, masked from the text before matching, each bounded: (a) the record path alone
  or followed by `/` and segments that are not `..`, ending at a non-path character or the end of the text; (b) the
  phrase with no letter or digit before `the` or after `mission`. A line break is `\r?\n` (research R4).

## Gate plant leg (new)

`{ gate: "hygiene", target: "plant-hygiene-crate-name.txt", generated, generator, expectFailPattern:
"[old-crate-name] plant-hygiene-crate-name.txt" }`, appended as the last leg (index 18) (research R7).
