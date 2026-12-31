//! Service discovery (IC-07): where the status service binary lives, behind a replaceable [`Discovery`] interface.
//!
//! The lookup order is the operator's decision, and an explicit choice never falls back:
//!
//! 1. a configured path, which must be absolute;
//! 2. otherwise the `STUDIO_MISSION_STATUS_SERVICE` variable, which must be absolute and non-empty. A service
//!    variable that began `KITTY_` is ignored, with no alias: with only that set, the core goes on to step 3 and
//!    searches `PATH` for `mission-status-api` (the default binary name);
//! 3. otherwise a `PATH` search for the configured binary name over absolute entries only (relative and empty
//!    entries are skipped, since they would resolve against whatever the current directory happens to be);
//! 4. otherwise [`MissingReason::NotFound`].
//!
//! A candidate is *usable* when it is absolute and `std::fs::metadata` (which follows symlinks) reports a regular
//! file; on Unix at least one execute bit must also be set. Symlinks are followed for those checks only: the path
//! that is returned is the one that was given or built, not the link target. A dangling link is not found.
//!
//! The environment is read once, by [`EnvSnapshot::from_process`], and passed around explicitly, so tests never
//! change the process environment.
//!
//! On Windows (Studio #20, FR-016) a configured path, a service variable or a `PATH` name without an extension is
//! resolved through `PATHEXT` ([`pathext_resolve`]): in `PATHEXT` order (default `.COM;.EXE;.BAT;.CMD`), the first
//! existing regular file wins. A name that has an extension is tried as it is first. `PATHEXT` is read once, by
//! [`DefaultDiscovery::from_process`]; [`DefaultDiscovery::new`] uses the default list. Other OSes are unchanged, and
//! on non-Unix platforms being a regular file is enough.
//!
//! Known limits: a GUI app launched by launchd on macOS receives a minimal `PATH`, so the host should prefer the
//! configured path or the service variable there. `CannotExecute` and `Crashing` arise at spawn time (supervisor),
//! not here.

use std::ffi::{OsStr, OsString};
use std::fmt;
use std::path::{Path, PathBuf};

/// The environment variable that names the service binary.
pub const SERVICE_VAR: &str = "STUDIO_MISSION_STATUS_SERVICE";

/// The default binary name searched for on `PATH`.
pub const DEFAULT_BINARY_NAME: &str = "mission-status-api";

/// Why the service could not be located or run.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[non_exhaustive]
pub enum MissingReason {
    NotFound,
    CannotExecute,
    Crashing,
}

/// The service is missing; `detail` is safe to show (it never echoes a variable other than the candidate path).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ServiceMissing {
    pub reason: MissingReason,
    pub detail: String,
}

impl fmt::Display for ServiceMissing {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{:?}: {}", self.reason, self.detail)
    }
}

impl std::error::Error for ServiceMissing {}

/// Finds the service binary. Replaceable so that hosts and tests can supply their own.
pub trait Discovery: Send + Sync {
    fn locate(&self) -> Result<PathBuf, ServiceMissing>;
}

/// The two environment values discovery reads.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct EnvSnapshot {
    pub service_var: Option<OsString>,
    pub path_var: Option<OsString>,
}

impl EnvSnapshot {
    /// The only place that reads the process environment.
    pub fn from_process() -> Self {
        Self {
            service_var: std::env::var_os(SERVICE_VAR),
            path_var: std::env::var_os("PATH"),
        }
    }
}

/// The extensions Windows uses when `PATHEXT` is absent or names none.
const DEFAULT_PATHEXT: [&str; 4] = [".COM", ".EXE", ".BAT", ".CMD"];

/// Resolves `name` through `PATHEXT` over `dirs` (Studio #20, FR-016): for each directory in order, a `name` that
/// already has an extension is tried as it is first, then `name` plus each `PATHEXT` entry in `PATHEXT` order
/// (entries are trimmed; empty ones are skipped; an absent `PATHEXT`, or one that names no entry, means
/// `.COM;.EXE;.BAT;.CMD`). The first candidate `is_regular_file` accepts wins, so a directory named like a candidate
/// is skipped. A `name` without an extension is never tried bare. Pure: the Windows search passes the real file check,
/// and `tests/pathext.rs` an in-memory one, on every OS.
#[doc(hidden)]
pub fn pathext_resolve(
    dirs: &[PathBuf],
    name: &OsStr,
    pathext: Option<&OsStr>,
    is_regular_file: &dyn Fn(&Path) -> bool,
) -> Option<PathBuf> {
    let listed: Vec<String> = pathext
        .map(|value| {
            value
                .to_string_lossy()
                .split(';')
                .map(str::trim)
                .filter(|entry| !entry.is_empty())
                .map(str::to_owned)
                .collect()
        })
        .unwrap_or_default();
    let extensions: Vec<String> = if listed.is_empty() {
        DEFAULT_PATHEXT.iter().map(|e| (*e).to_owned()).collect()
    } else {
        listed
    };
    let has_extension = Path::new(name).extension().is_some();
    for dir in dirs {
        if has_extension {
            let as_is = dir.join(name);
            if is_regular_file(&as_is) {
                return Some(as_is);
            }
        }
        for extension in &extensions {
            let mut file = name.to_os_string();
            file.push(extension);
            let candidate = dir.join(file);
            if is_regular_file(&candidate) {
                return Some(candidate);
            }
        }
    }
    None
}

/// The operator's lookup order over an [`EnvSnapshot`].
#[derive(Debug, Clone)]
pub struct DefaultDiscovery {
    configured: Option<PathBuf>,
    env: EnvSnapshot,
    binary_name: OsString,
    /// Windows: the `PATHEXT` value, `None` for the default list.
    #[cfg(windows)]
    pathext: Option<OsString>,
}

impl DefaultDiscovery {
    pub fn new(configured: Option<PathBuf>, env: EnvSnapshot, binary_name: OsString) -> Self {
        Self {
            configured,
            env,
            binary_name,
            #[cfg(windows)]
            pathext: None,
        }
    }

    /// Reads the process environment once (on Windows also `PATHEXT`).
    pub fn from_process(configured: Option<PathBuf>, binary_name: OsString) -> Self {
        Self {
            #[cfg(windows)]
            pathext: std::env::var_os("PATHEXT"),
            ..Self::new(configured, EnvSnapshot::from_process(), binary_name)
        }
    }

    /// An explicit choice: usable or `NotFound`, never a fallback. On Windows a path without an extension is resolved
    /// through `PATHEXT` in its own directory (FR-016).
    fn explicit(&self, source: &str, path: &Path) -> Result<PathBuf, ServiceMissing> {
        #[cfg(windows)]
        if path.extension().is_none() {
            let found = match (path.is_absolute(), path.parent(), path.file_name()) {
                (true, Some(dir), Some(name)) => {
                    pathext_resolve(&[dir.to_path_buf()], name, self.pathext.as_deref(), &usable)
                }
                _ => None,
            };
            return found.ok_or_else(|| unusable(source, path));
        }
        if usable(path) {
            Ok(path.to_path_buf())
        } else {
            Err(unusable(source, path))
        }
    }

    /// The `PATH` search over absolute entries; on Windows through `PATHEXT` (FR-016).
    fn search(&self, path_var: &OsStr, name: &OsStr) -> Option<PathBuf> {
        // Relative and empty entries are skipped.
        let entries = std::env::split_paths(path_var).filter(|entry| entry.is_absolute());
        #[cfg(windows)]
        {
            let dirs: Vec<PathBuf> = entries.collect();
            pathext_resolve(&dirs, name, self.pathext.as_deref(), &usable)
        }
        #[cfg(not(windows))]
        {
            entries
                .map(|entry| entry.join(name))
                .find(|candidate| usable(candidate))
        }
    }
}

/// Absolute, a regular file after following symlinks, and (Unix) executable.
fn usable(path: &Path) -> bool {
    if !path.is_absolute() {
        return false;
    }
    let Ok(meta) = std::fs::metadata(path) else {
        return false;
    };
    if !meta.is_file() {
        return false;
    }
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        meta.permissions().mode() & 0o111 != 0
    }
    #[cfg(not(unix))]
    {
        true
    }
}

/// A bare file name: not empty, not `.` or `..`, not absolute and with no path separator (SEC-004).
fn is_bare_file_name(name: &OsStr) -> bool {
    let path = Path::new(name);
    !name.is_empty()
        && name != OsStr::new(".")
        && name != OsStr::new("..")
        && !path.is_absolute()
        && path.components().count() == 1
        && path.file_name() == Some(name)
}

fn not_found(detail: String) -> ServiceMissing {
    ServiceMissing {
        reason: MissingReason::NotFound,
        detail,
    }
}

fn unusable(source: &str, path: &Path) -> ServiceMissing {
    not_found(format!(
        "{source} {}: not absolute, missing, not a regular file or not executable",
        path.display()
    ))
}

impl Discovery for DefaultDiscovery {
    fn locate(&self) -> Result<PathBuf, ServiceMissing> {
        if let Some(configured) = &self.configured {
            return self.explicit("configured path", configured);
        }
        if let Some(value) = self.env.service_var.as_deref().filter(|v| !v.is_empty()) {
            return self.explicit(SERVICE_VAR, Path::new(value));
        }
        if let Some(path_var) = &self.env.path_var {
            let name: &OsStr = &self.binary_name;
            if !is_bare_file_name(name) {
                return Err(not_found(
                    "the binary name must be a bare file name".to_owned(),
                ));
            }
            if let Some(found) = self.search(path_var, name) {
                return Ok(found);
            }
        }
        Err(not_found(format!(
            "{} not found on PATH",
            Path::new(&self.binary_name).display()
        )))
    }
}
