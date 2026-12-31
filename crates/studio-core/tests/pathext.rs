//! Studio #20, FR-016 (contracts/rust-api.md): the Windows `PATHEXT` resolution, tested on every OS over an injected
//! `PATHEXT` and an in-memory file set. The Windows search calls the same function with the real file check.

use std::collections::BTreeSet;
use std::ffi::OsStr;
use std::path::{Path, PathBuf};

use studio_core::discovery::pathext_resolve;

/// An in-memory file system: regular files and directories, by full path.
struct Files {
    files: BTreeSet<PathBuf>,
    dirs: BTreeSet<PathBuf>,
}

impl Files {
    fn new(files: &[&str], dirs: &[&str]) -> Self {
        Self {
            files: files.iter().map(PathBuf::from).collect(),
            dirs: dirs.iter().map(PathBuf::from).collect(),
        }
    }

    fn is_regular_file(&self, path: &Path) -> bool {
        self.files.contains(path) && !self.dirs.contains(path)
    }
}

fn dirs(list: &[&str]) -> Vec<PathBuf> {
    list.iter().map(PathBuf::from).collect()
}

/// Resolves `name` and also records every candidate the resolver checked, in order.
fn resolve(
    files: &Files,
    search: &[&str],
    name: &str,
    pathext: Option<&str>,
) -> (Option<PathBuf>, Vec<PathBuf>) {
    let checked = std::cell::RefCell::new(Vec::new());
    let check = |p: &Path| {
        checked.borrow_mut().push(p.to_path_buf());
        files.is_regular_file(p)
    };
    let found = pathext_resolve(
        &dirs(search),
        OsStr::new(name),
        pathext.map(OsStr::new),
        &check,
    );
    (found, checked.into_inner())
}

fn path(p: &str) -> PathBuf {
    PathBuf::from(p)
}

#[test]
fn candidates_are_tried_in_pathext_order() {
    let files = Files::new(&["/bin/svc.BAT", "/bin/svc.EXE", "/bin/svc.CMD"], &[]);
    let (found, checked) = resolve(&files, &["/bin"], "svc", Some(".CMD;.EXE;.BAT"));
    assert_eq!(found, Some(path("/bin/svc.CMD")));
    assert_eq!(checked, vec![path("/bin/svc.CMD")]);

    let (found, checked) = resolve(&files, &["/bin"], "svc", Some(".COM;.BAT;.EXE"));
    assert_eq!(found, Some(path("/bin/svc.BAT")));
    assert_eq!(checked, vec![path("/bin/svc.COM"), path("/bin/svc.BAT")]);
}

#[test]
fn a_name_without_an_extension_is_never_tried_bare() {
    // A file named exactly `svc` exists, but on Windows only a PATHEXT candidate is resolved.
    let files = Files::new(&["/bin/svc", "/bin/svc.EXE"], &[]);
    let (found, checked) = resolve(&files, &["/bin"], "svc", Some(".COM;.EXE"));
    assert_eq!(found, Some(path("/bin/svc.EXE")));
    assert_eq!(checked, vec![path("/bin/svc.COM"), path("/bin/svc.EXE")]);

    let only_bare = Files::new(&["/bin/svc"], &[]);
    let (found, checked) = resolve(&only_bare, &["/bin"], "svc", Some(".EXE"));
    assert_eq!(found, None);
    assert_eq!(checked, vec![path("/bin/svc.EXE")]);
}

#[test]
fn a_directory_named_like_a_candidate_is_skipped() {
    let files = Files::new(&["/bin/svc.EXE"], &["/bin/svc.COM"]);
    let (found, checked) = resolve(&files, &["/bin"], "svc", Some(".COM;.EXE"));
    assert_eq!(found, Some(path("/bin/svc.EXE")));
    assert_eq!(checked, vec![path("/bin/svc.COM"), path("/bin/svc.EXE")]);
}

#[test]
fn a_name_that_has_an_extension_is_tried_as_is_first() {
    let files = Files::new(&["/bin/svc.exe", "/bin/svc.exe.COM"], &[]);
    let (found, checked) = resolve(&files, &["/bin"], "svc.exe", Some(".COM;.EXE"));
    assert_eq!(found, Some(path("/bin/svc.exe")));
    assert_eq!(checked, vec![path("/bin/svc.exe")]);

    // Absent as-is, the PATHEXT candidates follow in order.
    let appended = Files::new(&["/bin/svc.exe.EXE"], &[]);
    let (found, checked) = resolve(&appended, &["/bin"], "svc.exe", Some(".COM;.EXE"));
    assert_eq!(found, Some(path("/bin/svc.exe.EXE")));
    assert_eq!(
        checked,
        vec![
            path("/bin/svc.exe"),
            path("/bin/svc.exe.COM"),
            path("/bin/svc.exe.EXE")
        ]
    );
}

#[test]
fn an_absent_pathext_uses_the_default_list() {
    let files = Files::new(&["/bin/svc.CMD"], &[]);
    let (found, checked) = resolve(&files, &["/bin"], "svc", None);
    assert_eq!(found, Some(path("/bin/svc.CMD")));
    assert_eq!(
        checked,
        vec![
            path("/bin/svc.COM"),
            path("/bin/svc.EXE"),
            path("/bin/svc.BAT"),
            path("/bin/svc.CMD")
        ]
    );
}

#[test]
fn an_empty_pathext_uses_the_default_list() {
    let files = Files::new(&["/bin/svc.EXE"], &[]);
    for empty in ["", ";", " ; ;"] {
        let (found, checked) = resolve(&files, &["/bin"], "svc", Some(empty));
        assert_eq!(found, Some(path("/bin/svc.EXE")), "PATHEXT {empty:?}");
        assert_eq!(
            checked,
            vec![path("/bin/svc.COM"), path("/bin/svc.EXE")],
            "PATHEXT {empty:?}"
        );
    }
}

#[test]
fn pathext_entries_are_trimmed_and_empty_entries_skipped() {
    let files = Files::new(&["/bin/svc.EXE"], &[]);
    let (found, checked) = resolve(&files, &["/bin"], "svc", Some(" .BAT ;; .EXE;"));
    assert_eq!(found, Some(path("/bin/svc.EXE")));
    assert_eq!(checked, vec![path("/bin/svc.BAT"), path("/bin/svc.EXE")]);
}

#[test]
fn the_first_existing_regular_file_across_dirs_wins() {
    // The first directory has only a later extension; it still wins over an earlier extension in a later directory.
    let files = Files::new(&["/a/svc.CMD", "/b/svc.COM", "/c/svc.EXE"], &[]);
    let (found, checked) = resolve(&files, &["/a", "/b", "/c"], "svc", Some(".COM;.CMD"));
    assert_eq!(found, Some(path("/a/svc.CMD")));
    assert_eq!(checked, vec![path("/a/svc.COM"), path("/a/svc.CMD")]);

    // Nothing in the first directory: the search moves on to the next one.
    let later = Files::new(&["/c/svc.EXE"], &["/b/svc.EXE"]);
    let (found, checked) = resolve(&later, &["/a", "/b", "/c"], "svc", Some(".EXE"));
    assert_eq!(found, Some(path("/c/svc.EXE")));
    assert_eq!(
        checked,
        vec![path("/a/svc.EXE"), path("/b/svc.EXE"), path("/c/svc.EXE")]
    );
}

#[test]
fn nothing_found_is_none() {
    let files = Files::new(&["/elsewhere/svc.EXE"], &["/bin/svc.EXE"]);
    let (found, checked) = resolve(&files, &["/bin"], "svc", Some(".EXE"));
    assert_eq!(found, None);
    assert_eq!(checked, vec![path("/bin/svc.EXE")]);

    let (found, checked) = resolve(&files, &[], "svc", Some(".EXE"));
    assert_eq!(found, None);
    assert!(
        checked.is_empty(),
        "no directory, no candidate: {checked:?}"
    );
}
