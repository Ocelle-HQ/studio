# Public Rust API delta: `studio_core` (016)

No `contracts/` (wire) change. Additive; behaviour changes only on Windows.

| Item | Kind | Semver | Requirement |
|---|---|---|---|
| Windows: the spawned service is assigned to a Job Object with `JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE`; `stop()` terminates the job (whole tree), then waits for the leader as today | behaviour (Windows only) | patch | FR-016 |
| Windows: discovery resolves a configured path or `PATH` name without an extension through `PATHEXT` (default `.COM;.EXE;.BAT;.CMD`), in `PATHEXT` order, first existing regular file wins | behaviour (Windows only) | minor | FR-016 |
| `discovery::pathext_candidates(name: &OsStr, pathext: Option<&OsStr>) -> Vec<OsString>` | new, `#[doc(hidden)]`, compiled on every OS | exempt | FR-016 (Linux unit test) |

Unchanged: `Core`, `CoreConfig`, `retry`, `stop`, `connection_state_hint`, `MissingReason`, `ServiceMissing`, the
Linux and macOS spawn and kill paths. New dependency: `windows-sys =0.101.0` under
`[target.'cfg(windows)'.dependencies]` with features `Win32_Foundation`, `Win32_System_JobObjects`,
`Win32_System_Threading`.

Host guidance added to `crates/studio-core/README.md`: on macOS, await `stop()` in the host's exit hook (no
parent-death signal); on Windows the job ends the tree; a GUI host on macOS should prefer the override variable
(minimal `PATH`).
