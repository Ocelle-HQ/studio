//! The launch of the service and the discipline for signalling its process group (FR-017, FR-021, A-05, A-06).
//!
//! # Signal discipline
//!
//! Only the task that owns the [`ChildGuard`] signals, and only while `child.id()` is `Some`, that is, while the
//! leader is neither reaped nor known to be gone. A pid that is still the id of an unreaped leader cannot have been
//! reused, so `kill(-pgid, ..)` reaches our group or nothing.
//!
//! Two exceptions apply after the leader has been reaped, and nothing else may signal after that:
//!
//! 1. **One** `kill(-pgid, SIGKILL)` immediately after the reap, to reach group members that are still alive
//!    (FS-07). POSIX does not reuse a process id while it is still the id of a process group that has members; if
//!    the group is empty the call fails with `ESRCH`. *Residual risk, recorded and not mitigated:* if the group is
//!    empty and the id was reused in the microseconds between the reap and the call, by a new process that is itself
//!    a group leader, that process would be hit. That needs pid wrap-around inside the window.
//! 2. The probe `kill(-pgid, 0)` (FS2-05). Signal 0 delivers nothing; it only reports whether the group still
//!    exists (`ESRCH` when it does not). It is harmless even if the id were reused.
//!
//! A pgid of 0 or 1 is never signalled, so `kill(-1, ..)` (every process we may signal) is impossible.
//!
//! # Windows (Studio #20, FR-016)
//!
//! There are no process groups and no signals. The service is created suspended (`CREATE_SUSPENDED`), assigned to a
//! new Job Object with `JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE`, and only then is its main thread resumed, so no process
//! it starts can escape the job. The job handle is owned by the [`ChildGuard`]: dropping the guard closes it, and the
//! OS ends the whole tree. `stop()` terminates the job, then waits for the leader; `finish()` terminates the job; the
//! "group still exists" probe reads the job's active-process count. A service that cannot be placed in a job is
//! killed before it runs a single instruction, and the launch fails.
//!
//! Which of these actions run when is one pure decision table, [`reap_actions`], tested on every OS.

use std::ffi::OsString;
use std::io;
use std::path::{Path, PathBuf};
use std::process::{ExitStatus, Stdio};
use std::sync::Arc;
use std::time::Duration;

use tokio::io::AsyncReadExt;
use tokio::process::{Child, Command};
use tokio::task::JoinHandle;

use super::output::OutputRing;

/// What a launch needs.
#[derive(Debug, Clone)]
pub struct LaunchSpec {
    pub binary: PathBuf,
    /// Canonical.
    pub root: PathBuf,
    pub port: u16,
    pub env_passthrough: Vec<OsString>,
}

/// Names the child always receives when the parent has them.
const ENV_ALLOWLIST: &[&str] = &[
    "PATH",
    "HOME",
    "LANG",
    "TMPDIR",
    #[cfg(windows)]
    "SystemRoot",
];

fn env_allowed(name: &std::ffi::OsStr, passthrough: &[OsString]) -> bool {
    if passthrough.iter().any(|p| p == name) {
        return true;
    }
    match name.to_str() {
        Some(n) => ENV_ALLOWLIST.contains(&n) || n.starts_with("LC_"),
        None => false,
    }
}

/// The environment the child receives: `env_clear()` plus this.
pub fn child_environment(passthrough: &[OsString]) -> Vec<(OsString, OsString)> {
    std::env::vars_os()
        .filter(|(name, _)| env_allowed(name, passthrough))
        .collect()
}

/// The two launch arguments, exactly (A-06).
pub fn launch_args(root: &Path, port: u16) -> [OsString; 2] {
    let mut root_arg = OsString::from("--mission-status.project-root=");
    root_arg.push(root.as_os_str());
    [
        root_arg,
        OsString::from(format!("--mission-status.port={port}")),
    ]
}

/// Builds the command. It is run by the spawner thread.
pub fn build_command(spec: &LaunchSpec) -> Command {
    let mut command = Command::new(&spec.binary);
    command
        .args(launch_args(&spec.root, spec.port))
        .env_clear()
        .envs(child_environment(&spec.env_passthrough))
        .current_dir(&spec.root)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true);
    // Suspended until the guard has placed it in its Job Object (see the module documentation).
    #[cfg(windows)]
    command.creation_flags(windows_sys::Win32::System::Threading::CREATE_SUSPENDED);
    #[cfg(unix)]
    {
        // SAFETY: the closure runs in the forked child before exec. It makes only the three calls below, which are
        // async-signal-safe (`setpgid`, `prctl`, `getppid`) and it neither allocates nor takes a lock nor calls
        // `_exit`. A failure is returned as an error, so `spawn` fails cleanly (R2-09, R3-04).
        let parent = unsafe { libc::getpid() };
        unsafe {
            command.pre_exec(move || {
                if libc::setpgid(0, 0) != 0 {
                    return Err(io::Error::last_os_error());
                }
                #[cfg(target_os = "linux")]
                if libc::prctl(libc::PR_SET_PDEATHSIG, libc::SIGKILL as libc::c_ulong) != 0 {
                    return Err(io::Error::last_os_error());
                }
                // The parent may have died between the fork and the prctl; PDEATHSIG would never fire then.
                if libc::getppid() != parent {
                    return Err(io::Error::from_raw_os_error(libc::ESRCH));
                }
                Ok(())
            });
        }
    }
    command
}

/// A human-readable cause for an exit.
pub fn describe_exit(status: &ExitStatus) -> String {
    format!("service exited: {status}")
}

#[cfg(unix)]
mod sys {
    use std::io;

    pub const TERM: i32 = libc::SIGTERM;
    pub const KILL: i32 = libc::SIGKILL;

    /// `kill(-pgid, sig)`. Refuses a pgid that could name every process.
    pub fn kill_group(pgid: i32, sig: i32) -> io::Result<()> {
        if pgid <= 1 {
            return Err(io::Error::from_raw_os_error(libc::EINVAL));
        }
        // SAFETY: plain syscall with integer arguments; `-pgid` addresses the group we created.
        if unsafe { libc::kill(-pgid, sig) } == 0 {
            Ok(())
        } else {
            Err(io::Error::last_os_error())
        }
    }

    /// Whether the group still exists. Signal 0 delivers nothing.
    pub fn group_exists(pgid: i32) -> bool {
        match kill_group(pgid, 0) {
            Ok(()) => true,
            Err(e) => e.raw_os_error() != Some(libc::ESRCH),
        }
    }
}

#[cfg(not(unix))]
mod sys {
    use std::io;

    pub const TERM: i32 = 15;
    pub const KILL: i32 = 9;

    pub fn kill_group(_pgid: i32, _sig: i32) -> io::Result<()> {
        Ok(())
    }

    /// Windows probes its Job Object instead.
    #[cfg(not(windows))]
    pub fn group_exists(_pgid: i32) -> bool {
        false
    }
}

/// Whether the group has a member that is not a zombie (Linux), else what `kill(-pgid, 0)` says. Windows reads its
/// Job Object instead ([`ChildGuard::group_alive`]).
#[cfg(not(windows))]
fn group_alive(pgid: i32) -> bool {
    if !sys::group_exists(pgid) {
        return false;
    }
    #[cfg(target_os = "linux")]
    if let Some(members) = procfs::group_members(pgid) {
        // Zombies stay in the group until their parent reaps them; they run nothing.
        return members.iter().any(|(_, state)| *state != 'Z');
    }
    true
}

/// The operating systems whose stop and reap actions differ (Studio #20, FR-016).
#[doc(hidden)]
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum OsKind {
    Linux,
    MacOs,
    Windows,
}

/// What the stop sequence and the reap after the leader's exit do, named after the decision table's actions.
#[doc(hidden)]
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct ReapActions {
    /// Unix: SIGTERM to the process group, the grace period, then SIGKILL to the group if the leader still runs.
    pub signal_group: bool,
    /// Windows: terminate the service's Job Object, which ends every process in it.
    pub terminate_job: bool,
    /// Wait, bounded, for the leader to exit and reap it.
    pub wait_leader: bool,
    /// Unix: the one SIGKILL to the group right after the leader was reaped.
    pub kill_group_after_reap: bool,
    /// Probe until the group is gone, bounded by the grace period.
    pub probe_group: bool,
}

/// The stop/finish decision table: the actions for `os` given whether the leader has exited and whether its group
/// (Unix: process group; Windows: Job Object) still has a live member. Pure.
///
/// | OS | leader | actions |
/// |---|---|---|
/// | Linux, macOS | running | `signal_group`, `wait_leader` |
/// | Linux, macOS | exited (reaped) | `kill_group_after_reap` |
/// | Windows | running | `terminate_job`, `wait_leader` |
/// | Windows | exited | `terminate_job` |
///
/// and in every row `probe_group` exactly when the group is alive. The once-only rule of the post-reap SIGKILL is the
/// guard's own state, not part of the table.
#[doc(hidden)]
pub fn reap_actions(os: OsKind, leader_exited: bool, group_alive: bool) -> ReapActions {
    let unix = matches!(os, OsKind::Linux | OsKind::MacOs);
    ReapActions {
        signal_group: unix && !leader_exited,
        terminate_job: os == OsKind::Windows,
        wait_leader: !leader_exited,
        kill_group_after_reap: unix && leader_exited,
        probe_group: group_alive,
    }
}

/// The OS this build runs on, for [`reap_actions`]. Other Unix systems follow the Linux row.
const OS: OsKind = if cfg!(windows) {
    OsKind::Windows
} else if cfg!(target_os = "macos") {
    OsKind::MacOs
} else {
    OsKind::Linux
};

/// The Job Object of a Windows service (see the module documentation).
#[cfg(windows)]
mod job {
    use std::io;
    use std::mem::{size_of, zeroed};
    use std::ptr::{null, null_mut};

    use windows_sys::Win32::Foundation::{CloseHandle, HANDLE, INVALID_HANDLE_VALUE};
    use windows_sys::Win32::System::Diagnostics::ToolHelp::{
        CreateToolhelp32Snapshot, Thread32First, Thread32Next, TH32CS_SNAPTHREAD, THREADENTRY32,
    };
    use windows_sys::Win32::System::JobObjects::{
        AssignProcessToJobObject, CreateJobObjectW, JobObjectBasicAccountingInformation,
        JobObjectExtendedLimitInformation, QueryInformationJobObject, SetInformationJobObject,
        TerminateJobObject, JOBOBJECT_BASIC_ACCOUNTING_INFORMATION,
        JOBOBJECT_EXTENDED_LIMIT_INFORMATION, JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE,
    };
    use windows_sys::Win32::System::Threading::{OpenThread, ResumeThread, THREAD_SUSPEND_RESUME};

    /// The exit code every process of a terminated job gets.
    const TERMINATED: u32 = 1;

    /// A handle closed on drop.
    struct Owned(HANDLE);

    impl Drop for Owned {
        fn drop(&mut self) {
            // SAFETY: the handle was returned open by the OS and is closed exactly once, here.
            unsafe { CloseHandle(self.0) };
        }
    }

    /// The service's Job Object. Dropping it closes the handle; `JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE` then ends every
    /// process in the job.
    pub struct Job(Owned);

    // SAFETY: a job handle is a kernel object reference, usable from any thread; `Job` only passes it to thread-safe
    // Win32 calls.
    unsafe impl Send for Job {}
    // SAFETY: as above; every method takes `&self` and makes one self-contained Win32 call.
    unsafe impl Sync for Job {}

    impl Job {
        /// Creates the job, assigns the suspended process `pid` (handle `process`) to it, then resumes the process's
        /// threads. On an error the process has not run, and the caller kills it.
        pub fn contain(process: HANDLE, pid: u32) -> io::Result<Job> {
            // SAFETY: no security attributes and no name: an anonymous job with the default descriptor.
            let handle = unsafe { CreateJobObjectW(null(), null()) };
            if handle.is_null() {
                return Err(io::Error::last_os_error());
            }
            let job = Job(Owned(handle));
            // SAFETY: plain-old-data structure; zero is its documented "no limit" value.
            let mut limits: JOBOBJECT_EXTENDED_LIMIT_INFORMATION = unsafe { zeroed() };
            limits.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
            // SAFETY: the pointer and the length describe `limits`, which outlives the call.
            let set = unsafe {
                SetInformationJobObject(
                    job.0 .0,
                    JobObjectExtendedLimitInformation,
                    (&raw const limits).cast(),
                    size_of::<JOBOBJECT_EXTENDED_LIMIT_INFORMATION>() as u32,
                )
            };
            if set == 0 {
                return Err(io::Error::last_os_error());
            }
            // SAFETY: both handles are open: the job above, the process owned by the caller's `Child`.
            if unsafe { AssignProcessToJobObject(job.0 .0, process) } == 0 {
                return Err(io::Error::last_os_error());
            }
            resume_threads(pid)?;
            Ok(job)
        }

        /// Ends every process in the job.
        pub fn terminate(&self) -> io::Result<()> {
            // SAFETY: the job handle is open for as long as `self` lives.
            if unsafe { TerminateJobObject(self.0 .0, TERMINATED) } == 0 {
                Err(io::Error::last_os_error())
            } else {
                Ok(())
            }
        }

        /// The number of processes still running in the job.
        pub fn active_processes(&self) -> io::Result<u32> {
            // SAFETY: plain-old-data structure, filled in by the call below.
            let mut info: JOBOBJECT_BASIC_ACCOUNTING_INFORMATION = unsafe { zeroed() };
            // SAFETY: the pointer and the length describe `info`, which outlives the call; no length is returned.
            let queried = unsafe {
                QueryInformationJobObject(
                    self.0 .0,
                    JobObjectBasicAccountingInformation,
                    (&raw mut info).cast(),
                    size_of::<JOBOBJECT_BASIC_ACCOUNTING_INFORMATION>() as u32,
                    null_mut(),
                )
            };
            if queried == 0 {
                Err(io::Error::last_os_error())
            } else {
                Ok(info.ActiveProcesses)
            }
        }
    }

    /// Resumes every thread of process `pid`, found through a thread snapshot. A process created suspended has one.
    fn resume_threads(pid: u32) -> io::Result<()> {
        // SAFETY: a snapshot of every thread in the system; the process id is ignored for threads.
        let snapshot = unsafe { CreateToolhelp32Snapshot(TH32CS_SNAPTHREAD, 0) };
        if snapshot == INVALID_HANDLE_VALUE || snapshot.is_null() {
            return Err(io::Error::last_os_error());
        }
        let snapshot = Owned(snapshot);
        // SAFETY: plain-old-data structure; `dwSize` is set as the API requires.
        let mut entry: THREADENTRY32 = unsafe { zeroed() };
        entry.dwSize = size_of::<THREADENTRY32>() as u32;
        let mut resumed = 0usize;
        // SAFETY: the snapshot is open and `entry` is a valid, sized THREADENTRY32.
        let mut more = unsafe { Thread32First(snapshot.0, &raw mut entry) } != 0;
        while more {
            if entry.th32OwnerProcessID == pid {
                // SAFETY: opens the thread by id with the one right `ResumeThread` needs.
                let thread = unsafe { OpenThread(THREAD_SUSPEND_RESUME, 0, entry.th32ThreadID) };
                if thread.is_null() {
                    return Err(io::Error::last_os_error());
                }
                let thread = Owned(thread);
                // SAFETY: the thread handle is open and has THREAD_SUSPEND_RESUME.
                if unsafe { ResumeThread(thread.0) } == u32::MAX {
                    return Err(io::Error::last_os_error());
                }
                resumed += 1;
            }
            // SAFETY: as for `Thread32First`.
            more = unsafe { Thread32Next(snapshot.0, &raw mut entry) } != 0;
        }
        if resumed == 0 {
            return Err(io::Error::other(
                "the suspended service has no thread to resume",
            ));
        }
        Ok(())
    }
}

const DRAIN_JOIN: Duration = Duration::from_millis(500);
const KILL_WAIT: Duration = Duration::from_secs(5);
const PROBE_STEP: Duration = Duration::from_millis(5);

/// A running child and the process group it leads. Owned only by the supervisor task.
pub struct ChildGuard {
    child: Child,
    pgid: i32,
    reaped: bool,
    post_reap_kill_sent: bool,
    drains: Vec<JoinHandle<()>>,
    /// Windows: the service's Job Object; dropping the guard closes it and the OS ends the tree.
    #[cfg(windows)]
    job: Option<job::Job>,
}

fn drain(
    mut pipe: impl tokio::io::AsyncRead + Unpin + Send + 'static,
    ring: Arc<OutputRing>,
) -> JoinHandle<()> {
    tokio::spawn(async move {
        let mut buf = [0u8; 4096];
        loop {
            match pipe.read(&mut buf).await {
                Ok(0) | Err(_) => return,
                Ok(n) => ring.push(&buf[..n]),
            }
        }
    })
}

impl ChildGuard {
    /// Takes the child's pipes and drains them into `ring` so the child never blocks on a full pipe.
    pub fn new(mut child: Child, ring: Arc<OutputRing>) -> Self {
        let pgid = child
            .id()
            .and_then(|id| i32::try_from(id).ok())
            .unwrap_or(0);
        let mut drains = Vec::new();
        if let Some(out) = child.stdout.take() {
            drains.push(drain(out, ring.clone()));
        }
        if let Some(err) = child.stderr.take() {
            drains.push(drain(err, ring));
        }
        Self {
            child,
            pgid,
            reaped: false,
            post_reap_kill_sent: false,
            drains,
            #[cfg(windows)]
            job: None,
        }
    }

    /// The guard of a freshly launched service. On Windows it first places the suspended service in its Job Object
    /// and resumes it; if that fails, the service is killed (it never ran) and the error is returned. Elsewhere it is
    /// [`ChildGuard::new`].
    pub fn contain(child: Child, ring: Arc<OutputRing>) -> io::Result<Self> {
        #[cfg(windows)]
        {
            let contained = match (child.raw_handle(), child.id()) {
                (Some(process), Some(pid)) => job::Job::contain(process, pid),
                _ => Err(io::Error::other(
                    "the service exited before it was placed in a job",
                )),
            };
            // On an error `child` is dropped here; `kill_on_drop` terminates the suspended process.
            let job = contained.map_err(|e| {
                io::Error::new(
                    e.kind(),
                    format!("cannot place the service in a job object: {e}"),
                )
            })?;
            let mut guard = Self::new(child, ring);
            guard.job = Some(job);
            Ok(guard)
        }
        #[cfg(not(windows))]
        {
            Ok(Self::new(child, ring))
        }
    }

    pub fn pgid(&self) -> i32 {
        self.pgid
    }

    /// Waits for the leader to exit. Cancel-safe.
    pub async fn wait(&mut self) -> io::Result<ExitStatus> {
        let status = self.child.wait().await?;
        self.reaped = true;
        Ok(status)
    }

    /// Whether the leader has exited, reaping it if so.
    pub fn try_wait(&mut self) -> io::Result<Option<ExitStatus>> {
        let status = self.child.try_wait()?;
        if status.is_some() {
            self.reaped = true;
        }
        Ok(status)
    }

    /// A signal to the whole group, only while the leader has not been reaped.
    fn signal_group(&mut self, sig: i32) {
        if self.reaped || self.child.id().is_none() {
            return;
        }
        // Without process groups the only thing to stop is the leader itself, at once (ARCH-005).
        #[cfg(not(unix))]
        {
            let _ = sig;
            let _ = self.child.start_kill();
            return;
        }
        #[cfg(unix)]
        {
            // The group may already be empty; there is nothing to do about ESRCH.
            let _ = sys::kill_group(self.pgid, sig);
        }
    }

    /// Windows: ends every process of the job; without a job, the leader.
    fn terminate_job(&mut self) {
        #[cfg(windows)]
        {
            let ended = self.job.as_ref().is_some_and(|job| job.terminate().is_ok());
            if !ended && !self.reaped {
                let _ = self.child.start_kill();
            }
        }
    }

    /// Whether the group still has a live member: Unix, the process group (see [`group_alive`]); Windows, the job's
    /// active-process count (a count that cannot be read counts as alive, so the probe stays bounded by its deadline).
    fn group_alive(&self) -> bool {
        #[cfg(windows)]
        {
            self.job
                .as_ref()
                .is_some_and(|job| job.active_processes().map_or(true, |n| n > 0))
        }
        #[cfg(not(windows))]
        {
            group_alive(self.pgid)
        }
    }

    async fn wait_bounded(&mut self, limit: Duration) -> bool {
        matches!(tokio::time::timeout(limit, self.wait()).await, Ok(Ok(_)))
    }

    /// The full stop sequence: SIGTERM to the group, `grace`, SIGKILL to the group, then the post-reap SIGKILL and
    /// the probe (see the module documentation). Returns when the group is gone, or after the bounded probe.
    ///
    /// On Windows: terminate the job, then wait for the leader as above. The actions follow [`reap_actions`].
    pub async fn stop(&mut self, grace: Duration) {
        // The group's liveness does not change what stop() does before the reap; finish() probes it.
        let actions = reap_actions(OS, self.reaped, false);
        if actions.terminate_job {
            self.terminate_job();
        }
        if actions.signal_group {
            self.signal_group(sys::TERM);
        }
        if actions.wait_leader && !self.wait_bounded(grace).await {
            if actions.signal_group {
                self.signal_group(sys::KILL);
            }
            if actions.terminate_job {
                self.terminate_job();
            }
            self.wait_bounded(KILL_WAIT).await;
        }
        self.finish(grace).await;
    }

    /// After the leader has been reaped (by `stop()` or because it exited): the one SIGKILL to the group, the probe
    /// until the group is gone (bounded by `grace`) and the end of the output drains.
    ///
    /// On Windows: terminate the job, then probe its active-process count. The actions follow [`reap_actions`].
    pub async fn finish(&mut self, grace: Duration) {
        let actions = reap_actions(OS, self.reaped, false);
        if actions.kill_group_after_reap && !self.post_reap_kill_sent {
            self.post_reap_kill_sent = true;
            let _ = sys::kill_group(self.pgid, sys::KILL);
        }
        if actions.terminate_job {
            self.terminate_job();
        }
        let deadline = tokio::time::Instant::now() + grace;
        while reap_actions(OS, self.reaped, self.group_alive()).probe_group
            && tokio::time::Instant::now() < deadline
        {
            tokio::time::sleep(PROBE_STEP).await;
        }
        for drain in &mut self.drains {
            if tokio::time::timeout(DRAIN_JOIN, &mut *drain).await.is_err() {
                drain.abort();
            }
        }
        self.drains.clear();
    }
}

impl Drop for ChildGuard {
    fn drop(&mut self) {
        // Synchronous, from the owning task's stack (a dropped host handle aborts that task). The same single
        // SIGKILL the stop sequence would send: before the reap while the leader is unreaped, after it once.
        let leader_unreaped = !self.reaped && self.child.id().is_some();
        if (leader_unreaped || self.reaped) && !self.post_reap_kill_sent {
            let _ = sys::kill_group(self.pgid, sys::KILL);
        }
        #[cfg(not(unix))]
        if leader_unreaped {
            let _ = self.child.start_kill();
        }
        for drain in &self.drains {
            drain.abort();
        }
    }
}

/// The Linux socket-ownership check (FS-06): reads `/proc`, `std` only.
#[cfg(target_os = "linux")]
pub mod procfs {
    use std::collections::HashSet;
    use std::fs;

    /// `(state, process group)` from the text of `/proc/<pid>/stat`. The command name is in parentheses and may
    /// contain anything, so the fields are counted from the last `)`.
    pub fn parse_stat(text: &str) -> Option<(char, i32)> {
        let rest = &text[text.rfind(')')? + 1..];
        let mut fields = rest.split_whitespace();
        let state = fields.next()?.chars().next()?;
        let _ppid = fields.next()?;
        let pgrp = fields.next()?.parse().ok()?;
        Some((state, pgrp))
    }

    /// The socket inodes of LISTEN sockets on `port` that serve `127.0.0.1`, from a `/proc/net/tcp` (or `tcp6`)
    /// table. Loopback and wildcard local addresses count.
    pub fn parse_listen_inodes(table: &str, port: u16) -> Vec<u64> {
        const LISTEN: &str = "0A";
        const ADDRESSES: [&str; 4] = [
            "0100007F",
            "00000000",
            "00000000000000000000000000000000",
            "0000000000000000FFFF00000100007F",
        ];
        let mut inodes = Vec::new();
        for line in table.lines().skip(1) {
            let fields: Vec<&str> = line.split_whitespace().collect();
            if fields.len() < 10 || fields[3] != LISTEN {
                continue;
            }
            let Some((address, local_port)) = fields[1].split_once(':') else {
                continue;
            };
            if u16::from_str_radix(local_port, 16) != Ok(port) || !ADDRESSES.contains(&address) {
                continue;
            }
            if let Ok(inode) = fields[9].parse() {
                inodes.push(inode);
            }
        }
        inodes
    }

    /// `(pid, state)` of every process whose process group is `pgid`. `None` when `/proc` cannot be read.
    pub fn group_members(pgid: i32) -> Option<Vec<(i32, char)>> {
        let mut members = Vec::new();
        for entry in fs::read_dir("/proc").ok()? {
            let Ok(entry) = entry else { continue };
            let Some(pid) = entry
                .file_name()
                .to_str()
                .and_then(|n| n.parse::<i32>().ok())
            else {
                continue;
            };
            // A process may exit while we scan.
            let Ok(stat) = fs::read_to_string(format!("/proc/{pid}/stat")) else {
                continue;
            };
            if let Some((state, group)) = parse_stat(&stat) {
                if group == pgid {
                    members.push((pid, state));
                }
            }
        }
        Some(members)
    }

    /// Whether the LISTEN socket on `127.0.0.1:<port>` belongs to a member of group `pgid`. `None` when the socket
    /// table cannot be read at all (then the check cannot run); a missing listener is `Some(false)`.
    pub fn group_owns_listener(pgid: i32, port: u16) -> Option<bool> {
        let mut inodes: HashSet<u64> = HashSet::new();
        let v4 = fs::read_to_string("/proc/net/tcp").ok()?;
        inodes.extend(parse_listen_inodes(&v4, port));
        if let Ok(v6) = fs::read_to_string("/proc/net/tcp6") {
            inodes.extend(parse_listen_inodes(&v6, port));
        }
        if inodes.is_empty() {
            return Some(false);
        }
        let members = group_members(pgid)?;
        for (pid, _) in members {
            let Ok(fds) = fs::read_dir(format!("/proc/{pid}/fd")) else {
                continue;
            };
            for fd in fds.flatten() {
                let Ok(target) = fs::read_link(fd.path()) else {
                    continue;
                };
                let Some(text) = target.to_str() else {
                    continue;
                };
                let inode = text
                    .strip_prefix("socket:[")
                    .and_then(|t| t.strip_suffix(']'))
                    .and_then(|t| t.parse::<u64>().ok());
                if let Some(inode) = inode {
                    if inodes.contains(&inode) {
                        return Some(true);
                    }
                }
            }
        }
        Some(false)
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        // Captured from a Linux host: a 127.0.0.1 listener on 8080 (inode 41234), a wildcard listener on 9000, an
        // established connection on 8080 and a listener on another address.
        const SAMPLE: &str = "  sl  local_address rem_address   st tx_queue rx_queue tr tm->when retrnsmt   uid  timeout inode\n\
   0: 0100007F:1F90 00000000:0000 0A 00000000:00000000 00:00000000 00000000  1000        0 41234 1 0000000000000000 100 0 0 10 0\n\
   1: 00000000:2328 00000000:0000 0A 00000000:00000000 00:00000000 00000000  1000        0 41999 1 0000000000000000 100 0 0 10 0\n\
   2: 0100007F:1F90 0100007F:D2A4 01 00000000:00000000 00:00000000 00000000  1000        0 42000 1 0000000000000000 20 4 30 10 -1\n\
   3: 0200007F:1F90 00000000:0000 0A 00000000:00000000 00:00000000 00000000  1000        0 43000 1 0000000000000000 100 0 0 10 0\n";

        #[test]
        fn listeners_on_the_port_are_found() {
            assert_eq!(parse_listen_inodes(SAMPLE, 8080), vec![41234]);
            assert_eq!(parse_listen_inodes(SAMPLE, 9000), vec![41999]);
        }

        #[test]
        fn established_sockets_and_other_addresses_and_ports_are_ignored() {
            assert_eq!(parse_listen_inodes(SAMPLE, 8081), Vec::<u64>::new());
            assert!(!parse_listen_inodes(SAMPLE, 8080).contains(&42000));
            assert!(!parse_listen_inodes(SAMPLE, 8080).contains(&43000));
        }

        #[test]
        fn stat_fields_are_counted_from_the_last_parenthesis() {
            assert_eq!(parse_stat("123 (cat) S 1 456 456 0 -1"), Some(('S', 456)));
            assert_eq!(
                parse_stat("77 (we ird) (x) Z 5 99 99 0 -1"),
                Some(('Z', 99))
            );
            assert_eq!(parse_stat("garbage"), None);
        }

        #[test]
        fn this_process_listener_is_not_owned_by_a_foreign_group() {
            let listener = std::net::TcpListener::bind(("127.0.0.1", 0)).expect("bind");
            let port = listener.local_addr().expect("addr").port();
            // SAFETY: getpgrp has no arguments.
            let own_group = unsafe { libc::getpgrp() };
            assert_eq!(group_owns_listener(own_group, port), Some(true));
            assert_eq!(group_owns_listener(i32::MAX, port), Some(false));
        }
    }
}
