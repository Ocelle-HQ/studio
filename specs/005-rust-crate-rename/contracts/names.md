# Contract: outward names and the old-name check

## 1. Names developers and hosts use

| Surface | Name after this mission | Old name behaviour |
| --- | --- | --- |
| Cargo package / `-p` | `studio-core`, `studio-stub`, `studio-desktop`, `studio-dashboard` | unknown package |
| Rust library path | `studio_core`, `studio_stub` | does not compile |
| Stub binary | `target/<profile>/studio-stub` | not built |
| Fake service (tests) | `CARGO_BIN_EXE_studio-fake-service` | not set |
| Service override | `STUDIO_MISSION_STATUS_SERVICE=<absolute path>` (same place in the resolution order) | ignored: discovery goes on to the `PATH` search for `mission-status-api` |
| Stub selection headers | `X-Studio-Stub-Example: <Schema>.<name>`, `X-Studio-Stub-Fixture: <name>`; fixture wins when both | no effect (route default) |
| Stub default fixtures | `<project-root>/.studio-stub/fixtures` | not read |

No alias, no deprecation period (`publish = false`; spec Assumptions). The README states the new names and that the
old ones were removed (FR-011), with this text (README.md is checked by FR-012, so the old forms are named only by
fragments the check does not match; a crate-names test asserts that this exact text yields no finding):

```text
The service variable is `STUDIO_MISSION_STATUS_SERVICE`, the stub's selection headers are `X-Studio-Stub-Example`
and `X-Studio-Stub-Fixture`, and its default fixtures directory is `<project-root>/.studio-stub/fixtures`. Names
that began `KITTY_`, `X-Kitty-` or `.kitty-` were removed without an alias and are no longer read. A service
variable that began `KITTY_` is ignored: with only that set, the core searches `PATH` for `mission-status-api`.
Rename a local fixtures directory to `.studio-stub/fixtures`.
```

The `discovery.rs` module doc says the same of the old variable (an old `KITTY_`-prefixed service variable alone is
ignored and the `PATH` search applies), worded with the same fragments.

The README's "Run the stub as the service" block keeps the runnable stub lines (build, start with the two launch
options). The line that points a host at the stub is not written as a runnable command until a host reads the
variable (#20): it is prose outside the code block, for example "A host started with `STUDIO_MISSION_STATUS_SERVICE`
set to the absolute path of `target/debug/studio-stub` runs the stub as its service (the hosts read it from #20)"
(spec SC-005; operator decision PLAN-CORRECTNESS-1-006 option b).

## 2. The old-name check (FR-012)

- Runs in: `pnpm hygiene` (the hygiene gate), in `scripts/check-hygiene.mjs`'s default mode only (any run without
  `--scan-dir`), over the `listFiles(root)` set (`git ls-files -co --exclude-standard`). It does not run inside
  `scanFiles`/`scanText`, over the built Storybook (`DEFAULT_STATIC`), for `--storybook-static`, or in `--scan-dir`
  mode, and it is never applied to the `--record` files. A default-mode run that also passes `--record` still runs the
  check over `listFiles(root)`, but not over the record files. The runner tests use gate-proof's form,
  `--scan-dir <dir> --record <file>`, to show the check stays out of that mode (research R5).
- Fails (exit 1) when any finding remains; each finding prints one line through the runner's existing format, and
  never the matched text:

  ```text
  FINDING [old-crate-name] <path>:<line>: old crate-owned name (value withheld)
  ```

- Checked names, exclusions and allowed forms: research R4 (closed lists; FR-010, FR-012, FR-013).
- Proof: the hygiene plant leg with `expectFailPattern` `[old-crate-name] plant-hygiene-crate-name.txt` (research R7).
