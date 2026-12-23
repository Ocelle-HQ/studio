# Public Rust API delta: `studio_core` (016)

No `contracts/` (wire) change. Additive; process behaviour changes only on Windows.

| Item | Kind | Semver | Requirement |
|---|---|---|---|
| Windows: the service is created suspended (`CREATE_SUSPENDED`), assigned to a new Job Object with `JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE`, then its main thread is resumed, so no process it starts can escape the job | behaviour (Windows only) | patch | FR-016 |
| Windows: the job handle is owned by the child guard; dropping the guard closes it (the OS kills the tree); `stop()` terminates the job, then waits for the leader as today; `finish()` (the reap after the leader exits on its own) terminates the job, and the "group still exists" probe reads the job's active-process count | behaviour (Windows only) | patch | FR-016 |
| Windows: discovery resolves a configured path or `PATH` name without an extension through `PATHEXT` (default `.COM;.EXE;.BAT;.CMD`), in `PATHEXT` order, first existing regular file wins | behaviour (Windows only) | minor | FR-016 |
| `discovery::pathext_resolve(dirs: &[PathBuf], name: &OsStr, pathext: Option<&OsStr>, is_regular_file: &dyn Fn(&Path) -> bool) -> Option<PathBuf>` | new, `#[doc(hidden)]`, compiled on every OS; the Windows search calls it with the real file check | exempt | FR-016 (Linux unit test, `tests/pathext.rs`) |
| `supervisor::process::reap_actions(os: OsKind, leader_exited: bool, group_alive: bool) -> ReapActions` | new, `#[doc(hidden)]`, pure, compiled on every OS; `stop()` and `finish()` follow it | exempt | FR-016 (portable test of the stop/finish decision table) |
| `ChangeStream::is_live(&self) -> bool`: true when the stream was opened with a 200 event-stream head, false for `ChangeStream::ended(_)` | new method | minor | FR-024 ("open ok" in R9 is this) |

Unchanged: `Core`, `CoreConfig` (a test-only fault enters through its existing `discovery` field, R10), `retry`,
`stop`, `connection_state_hint`, `MissingReason`, `ServiceMissing`, the Linux and macOS spawn and kill paths.

New dependency: `windows-sys =0.101.0` under `[target.'cfg(windows)'.dependencies]` with features
`Win32_Foundation`, `Win32_Security` (required by `CreateJobObjectW`), `Win32_System_JobObjects`,
`Win32_System_Threading` and `Win32_System_Diagnostics_ToolHelp` (thread snapshot to resume the suspended main
thread).

Residual risk, recorded in the README limits: the Job Object behaviour, the suspended start and the resume run only on
Windows and are not run in CI (FR-016); the cross-target check proves they compile and the decision table is tested on
Linux.

Host guidance added to `crates/studio-core/README.md`: on macOS, await `stop()` in the host's exit hook (no
parent-death signal); on Windows the job ends the tree; a GUI host on macOS should prefer the override variable
(minimal `PATH`); `ChangeStream::is_live` tells a host whether a reopen succeeded without waiting for a first item.
