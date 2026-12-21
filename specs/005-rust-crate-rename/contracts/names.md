# Contract: outward names and the old-name check

## 1. Names developers and hosts use

| Surface | Name after this mission | Old name behaviour |
| --- | --- | --- |
| Cargo package / `-p` | `studio-core`, `studio-stub`, `studio-desktop`, `studio-dashboard` | unknown package |
| Rust library path | `studio_core`, `studio_stub` | does not compile |
| Stub binary | `target/<profile>/studio-stub` | not built |
| Fake service (tests) | `CARGO_BIN_EXE_studio-fake-service` | not set |
| Service override | `STUDIO_MISSION_STATUS_SERVICE=<absolute path>` (same place in the resolution order) | ignored |
| Stub selection headers | `X-Studio-Stub-Example: <Schema>.<name>`, `X-Studio-Stub-Fixture: <name>`; fixture wins when both | no effect (route default) |
| Stub default fixtures | `<project-root>/.studio-stub/fixtures` | not read |

No alias, no deprecation period (`publish = false`; spec Assumptions). The README states the new names and that the
old ones were removed (FR-011).

## 2. The old-name check (FR-012)

- Runs in: `pnpm hygiene` (the hygiene gate), over `git ls-files -co --exclude-standard`.
- Fails (non-zero exit) when any finding remains; each finding prints one line:

  ```text
  [old-crate-name] <path>:<line> <matched text>
  ```

- Checked names, exclusions and allowed forms: research R4 (closed lists; FR-010, FR-012, FR-013).
- Proof: the hygiene plant leg with `expectFailPattern` `[old-crate-name] plant-hygiene-crate-name.txt` (research R7).
