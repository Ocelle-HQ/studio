//! Studio #20, FR-016 (contracts/rust-api.md): the stop/finish decision table of the child guard, for every OS, tested
//! on every OS. On Windows the Job Object is terminated in `stop()` and in `finish()`, and the "group still exists"
//! probe reads the job's active-process count; on Linux and macOS the actions are the process-group discipline of
//! `supervisor/process.rs`, unchanged.

use studio_core::supervisor::{reap_actions, OsKind, ReapActions};

const NONE: ReapActions = ReapActions {
    signal_group: false,
    terminate_job: false,
    wait_leader: false,
    kill_group_after_reap: false,
    probe_group: false,
};

/// The whole table: `(os, leader_exited, group_alive) -> actions`, every row spelled out.
fn table() -> Vec<(OsKind, bool, bool, ReapActions)> {
    let mut rows = Vec::new();
    for os in [OsKind::Linux, OsKind::MacOs] {
        // The leader still runs: SIGTERM, grace and SIGKILL to the group, then wait for it; no post-reap kill yet.
        for group_alive in [false, true] {
            rows.push((
                os,
                false,
                group_alive,
                ReapActions {
                    signal_group: true,
                    wait_leader: true,
                    probe_group: group_alive,
                    ..NONE
                },
            ));
        }
        // The leader was reaped: the one SIGKILL to the group, then probe while a member is alive.
        for group_alive in [false, true] {
            rows.push((
                os,
                true,
                group_alive,
                ReapActions {
                    kill_group_after_reap: true,
                    probe_group: group_alive,
                    ..NONE
                },
            ));
        }
    }
    // Windows: no signals and no process group; the job is terminated in stop() and in finish().
    for group_alive in [false, true] {
        rows.push((
            OsKind::Windows,
            false,
            group_alive,
            ReapActions {
                terminate_job: true,
                wait_leader: true,
                probe_group: group_alive,
                ..NONE
            },
        ));
        rows.push((
            OsKind::Windows,
            true,
            group_alive,
            ReapActions {
                terminate_job: true,
                probe_group: group_alive,
                ..NONE
            },
        ));
    }
    rows
}

#[test]
fn the_decision_table_covers_every_os_and_state() {
    let rows = table();
    assert_eq!(
        rows.len(),
        3 * 2 * 2,
        "every OsKind x leader_exited x group_alive"
    );
    for (os, leader_exited, group_alive, expected) in rows {
        assert_eq!(
            reap_actions(os, leader_exited, group_alive),
            expected,
            "{os:?}, leader_exited {leader_exited}, group_alive {group_alive}"
        );
    }
}

#[test]
fn unix_never_touches_a_job_and_windows_never_signals() {
    for leader_exited in [false, true] {
        for group_alive in [false, true] {
            for os in [OsKind::Linux, OsKind::MacOs] {
                let actions = reap_actions(os, leader_exited, group_alive);
                assert!(!actions.terminate_job, "{os:?}: {actions:?}");
            }
            let windows = reap_actions(OsKind::Windows, leader_exited, group_alive);
            assert!(windows.terminate_job, "{windows:?}");
            assert!(!windows.signal_group, "{windows:?}");
            assert!(!windows.kill_group_after_reap, "{windows:?}");
        }
    }
}

#[test]
fn linux_and_macos_follow_the_same_table() {
    for leader_exited in [false, true] {
        for group_alive in [false, true] {
            let linux = reap_actions(OsKind::Linux, leader_exited, group_alive);
            // Every state has something to do: the leader to stop, or the post-reap kill.
            assert_ne!(
                linux, NONE,
                "leader_exited {leader_exited}, group_alive {group_alive}"
            );
            assert_eq!(
                linux,
                reap_actions(OsKind::MacOs, leader_exited, group_alive),
                "leader_exited {leader_exited}, group_alive {group_alive}"
            );
        }
    }
}

#[test]
fn the_post_reap_kill_comes_only_after_the_reap() {
    for os in [OsKind::Linux, OsKind::MacOs] {
        for group_alive in [false, true] {
            assert!(!reap_actions(os, false, group_alive).kill_group_after_reap);
            assert!(reap_actions(os, true, group_alive).kill_group_after_reap);
            // Signals to the group before the reap only: after it, the pid may name another group.
            assert!(!reap_actions(os, true, group_alive).signal_group);
        }
    }
}

#[test]
fn the_probe_runs_only_while_the_group_is_alive() {
    for os in [OsKind::Linux, OsKind::MacOs, OsKind::Windows] {
        for leader_exited in [false, true] {
            assert!(reap_actions(os, leader_exited, true).probe_group);
            assert!(!reap_actions(os, leader_exited, false).probe_group);
        }
    }
}
