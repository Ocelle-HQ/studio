//! FR-012 (Studio #31, User Story 6 scenarios 1 and 6): scratch directories are created fresh, owner-only and under a
//! name nobody can predict, and the port-claim directory is checked before any port is claimed through it.
//!
//! Every case works on paths under its own private scratch directory and never touches the shared claim location:
//! planting a symbolic link there would break every test binary running beside this one, and a real foreign owner
//! needs root, so a foreign owner is simulated by passing an `euid` that is not the directory's owner.
#![cfg(unix)]

mod common;

use std::os::unix::fs::{DirBuilderExt as _, MetadataExt as _, PermissionsExt as _};
use std::panic::{catch_unwind, UnwindSafe};
use std::path::{Path, PathBuf};

use common::claims::{check_claim_dir, create_fresh};
use common::{scratch_name, TempDir};

/// A private scratch directory and the effective uid that owns it.
fn private() -> (TempDir, u32) {
    let dir = TempDir::new("dirs");
    let owner = std::fs::metadata(dir.path())
        .expect("stat the scratch directory")
        .uid();
    (dir, owner)
}

/// A directory at `path` with exactly `mode`, whatever the umask.
fn directory(path: &Path, mode: u32) -> PathBuf {
    std::fs::DirBuilder::new()
        .mode(0o700)
        .create(path)
        .expect("create a directory");
    std::fs::set_permissions(path, std::fs::Permissions::from_mode(mode)).expect("set its mode");
    path.to_path_buf()
}

fn mode_of(path: &Path) -> u32 {
    std::fs::symlink_metadata(path)
        .expect("stat")
        .permissions()
        .mode()
        & 0o7777
}

/// Runs `check` and returns its panic message; fails when `check` accepts.
fn refusal(what: &str, check: impl FnOnce() + UnwindSafe) -> String {
    match catch_unwind(check) {
        Ok(()) => panic!("{what}: accepted, expected a refusal"),
        Err(payload) => payload
            .downcast_ref::<String>()
            .cloned()
            .or_else(|| payload.downcast_ref::<&str>().map(|s| (*s).to_owned()))
            .unwrap_or_default(),
    }
}

fn assert_names(message: &str, path: &Path) {
    let shown = path.display().to_string();
    assert!(
        message.contains(&shown),
        "the refusal names {shown}: {message:?}"
    );
}

// ---- check_claim_dir (User Story 6 scenario 6) ---------------------------------------------------------------------

#[test]
fn check_claim_dir_refuses_a_symbolic_link_by_name() {
    let (dir, me) = private();
    let target = directory(&dir.path().join("real"), 0o700);
    let link = dir.path().join("claims");
    std::os::unix::fs::symlink(&target, &link).expect("plant a symbolic link");
    let message = refusal("a symbolic link", || check_claim_dir(&link, me));
    assert_names(&message, &link);
    assert!(
        std::fs::symlink_metadata(&link)
            .expect("stat the link")
            .file_type()
            .is_symlink(),
        "the link is left as it was"
    );
}

#[test]
fn check_claim_dir_refuses_a_regular_file_by_name() {
    let (dir, me) = private();
    let file = dir.path().join("claims");
    std::fs::write(&file, "not a directory").expect("write a file");
    let message = refusal("a regular file", || check_claim_dir(&file, me));
    assert_names(&message, &file);
    assert!(std::fs::symlink_metadata(&file).expect("stat").is_file());
}

#[test]
fn check_claim_dir_refuses_a_group_writable_directory_by_name() {
    let (dir, me) = private();
    let claims = directory(&dir.path().join("claims"), 0o770);
    let message = refusal("a group-writable directory", || {
        check_claim_dir(&claims, me)
    });
    assert_names(&message, &claims);
    assert_eq!(
        mode_of(&claims),
        0o770,
        "the refused directory is not changed"
    );
}

#[test]
fn check_claim_dir_refuses_an_other_writable_directory_by_name() {
    let (dir, me) = private();
    let claims = directory(&dir.path().join("claims"), 0o703);
    let message = refusal("an other-writable directory", || {
        check_claim_dir(&claims, me)
    });
    assert_names(&message, &claims);
    assert_eq!(
        mode_of(&claims),
        0o703,
        "the refused directory is not changed"
    );
}

#[test]
fn check_claim_dir_refuses_a_directory_with_a_foreign_owner_by_name() {
    let (dir, me) = private();
    let claims = directory(&dir.path().join("claims"), 0o700);
    let foreign = me.wrapping_add(1);
    let message = refusal("a foreign owner", || check_claim_dir(&claims, foreign));
    assert_names(&message, &claims);
}

#[test]
fn check_claim_dir_creates_a_missing_directory_with_mode_0700() {
    let (dir, me) = private();
    let claims = dir.path().join("claims");
    assert!(!claims.exists(), "positive control: nothing is there yet");
    check_claim_dir(&claims, me);
    let meta = std::fs::symlink_metadata(&claims).expect("the directory exists");
    assert!(meta.is_dir(), "a real directory");
    assert_eq!(meta.permissions().mode() & 0o777, 0o700, "owner-only");
    assert_eq!(meta.uid(), me, "owned by the caller");
}

#[test]
fn check_claim_dir_reuses_a_conforming_directory_unchanged() {
    let (dir, me) = private();
    // 0755 has no group or other write bit: it conforms, and the check must neither replace nor tighten it.
    let claims = directory(&dir.path().join("claims"), 0o755);
    std::fs::write(claims.join("20000"), "4242").expect("a claim file");
    let before = std::fs::metadata(&claims).expect("stat").ino();
    check_claim_dir(&claims, me);
    check_claim_dir(&claims, me);
    assert_eq!(
        std::fs::metadata(&claims).expect("stat").ino(),
        before,
        "the same directory"
    );
    assert_eq!(mode_of(&claims), 0o755, "its mode is left as it was");
    assert_eq!(
        std::fs::read_to_string(claims.join("20000")).expect("the claim file is still there"),
        "4242"
    );
}

// ---- create_fresh (User Story 6 scenario 1) ------------------------------------------------------------------------

#[test]
fn create_fresh_refuses_an_existing_directory() {
    let (dir, _) = private();
    let existing = directory(&dir.path().join("scratch"), 0o755);
    std::fs::write(existing.join("planted"), "x").expect("plant a file");
    let refused = create_fresh(&existing).expect_err("an existing directory is refused");
    assert_eq!(
        refused.kind(),
        std::io::ErrorKind::AlreadyExists,
        "{refused}"
    );
    assert_eq!(
        mode_of(&existing),
        0o755,
        "the existing directory is not changed"
    );
    assert!(existing.join("planted").exists());
}

#[test]
fn create_fresh_creates_a_new_directory_with_mode_0700() {
    let (dir, me) = private();
    let fresh = dir.path().join("scratch");
    create_fresh(&fresh).expect("a new directory is created");
    let meta = std::fs::symlink_metadata(&fresh).expect("it exists");
    assert!(meta.is_dir());
    assert_eq!(meta.permissions().mode() & 0o777, 0o700, "owner-only");
    assert_eq!(meta.uid(), me);
}

// ---- Unpredictable scratch names (User Story 6 scenario 1, analysis U1) -------------------------------------------

/// The `-`-separated part of `name` that is at least 16 hex digits (64 bits): its random component.
fn random_component(name: &str) -> &str {
    name.split('-')
        .find(|part| part.len() >= 16 && part.chars().all(|c| c.is_ascii_hexdigit()))
        .unwrap_or_else(|| panic!("{name:?} has no random component of at least 16 hex digits"))
}

/// The name carries a random component of at least 64 bits, and the process id appears nowhere else in it. The random
/// component itself is not searched for the pid: 16 random hex digits contain a short decimal pid by chance often
/// enough (about 6% for a two-digit pid) to make that check fail at random, and what it would catch, a name built from
/// the pid, is already refused by the rest of the name and by the random component's length.
fn assert_unpredictable(name: &str) {
    let pid = std::process::id().to_string();
    let random = random_component(name);
    let rest = name.replacen(random, "", 1);
    assert!(
        !rest.contains(&pid),
        "{name:?} contains the process id {pid}"
    );
    assert_ne!(random, pid, "{name:?}: the random component is the pid");
}

#[test]
fn scratch_names_for_one_label_differ_and_carry_64_random_bits_but_no_pid() {
    let first = scratch_name("dirs");
    let second = scratch_name("dirs");
    assert_ne!(first, second, "two names for the same label");
    assert_unpredictable(&first);
    assert_unpredictable(&second);
    assert_ne!(random_component(&first), random_component(&second));
}

#[test]
fn scratch_directories_created_back_to_back_are_unpredictable_and_owner_only() {
    let first = TempDir::new("dirs");
    let second = TempDir::new("dirs");
    let name = |dir: &TempDir| {
        dir.path()
            .file_name()
            .and_then(|n| n.to_str())
            .expect("a UTF-8 name")
            .to_owned()
    };
    let (a, b) = (name(&first), name(&second));
    assert_ne!(a, b, "two scratch directories with the same label");
    assert_unpredictable(&a);
    assert_unpredictable(&b);
    for dir in [&first, &second] {
        let meta = std::fs::symlink_metadata(dir.path()).expect("it exists");
        assert!(meta.is_dir());
        assert_eq!(
            meta.permissions().mode() & 0o777,
            0o700,
            "{} is owner-only",
            dir.path().display()
        );
    }
}
