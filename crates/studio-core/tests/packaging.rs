//! FR-013, FR-014, FR-015 (Studio #31, User Story 6 scenarios 2 to 4): the fake service is an example, so a release
//! build never contains it; the tests find the example-built fake next to their own executable and refuse a missing
//! or stale one; the duplicated claim code of operator decision D3 cannot drift; and the fake writes no request log
//! that nobody reads.
#![cfg(target_os = "linux")]

mod common;

use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::time::{Duration, SystemTime};

use common::*;
use studio_core::Core;

const REMEDY: &str = "cargo build -p studio-core --examples";

fn crate_dir() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR"))
}

fn read(path: &Path) -> Vec<u8> {
    std::fs::read(path).unwrap_or_else(|e| panic!("read {}: {e}", path.display()))
}

/// The manifest's sections as (header line, body lines), in order.
fn sections(manifest: &str) -> Vec<(String, Vec<String>)> {
    let mut out: Vec<(String, Vec<String>)> = vec![(String::new(), Vec::new())];
    for line in manifest.lines() {
        let line = line.trim();
        if line.starts_with('[') {
            out.push((line.to_owned(), Vec::new()));
        } else if let Some((_, body)) = out.last_mut() {
            body.push(line.to_owned());
        }
    }
    out
}

/// How many `header` sections declare `name = "<name>"`.
fn declared(sections: &[(String, Vec<String>)], header: &str, name: &str) -> usize {
    let wanted = format!("name=\"{name}\"");
    sections
        .iter()
        .filter(|(h, body)| h == header && body.iter().any(|l| l.replace(' ', "") == wanted))
        .count()
}

// ---- User Story 6 scenario 2: no test-only binary in a release build ---------------------------------------------

#[test]
fn the_manifest_declares_the_fake_service_as_an_example_and_the_claim_copies_match() {
    let manifest = String::from_utf8(read(&crate_dir().join("Cargo.toml"))).expect("UTF-8");
    let sections = sections(&manifest);
    assert_eq!(
        declared(&sections, "[[bin]]", "studio-fake-service"),
        0,
        "no [[bin]] for the fake service: a release build would contain it"
    );
    assert_eq!(
        declared(&sections, "[[example]]", "studio-fake-service"),
        1,
        "one [[example]] for the fake service"
    );
    // Regression beside the new behaviour (D3): the example's copy of the claim code is the harness's, byte for byte.
    let harness = read(&crate_dir().join("tests/common/claims.rs"));
    let example = read(&crate_dir().join("examples/support/claims.rs"));
    assert!(
        harness == example,
        "tests/common/claims.rs and examples/support/claims.rs differ ({} and {} bytes)",
        harness.len(),
        example.len()
    );
}

#[test]
fn the_locator_looks_for_the_example_built_fake_next_to_the_test_executable() {
    let exe = std::env::current_exe().expect("the test executable");
    let profile = exe
        .parent()
        .and_then(Path::parent)
        .expect("<target>/<profile>/deps/<test>");
    let expected = profile.join("examples").join(format!(
        "studio-fake-service{}",
        std::env::consts::EXE_SUFFIX
    ));
    assert_eq!(fake_service(), expected);
}

// ---- User Story 6 scenario 4: no unread logs -----------------------------------------------------------------------

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn a_supervised_run_leaves_requests_log_and_no_per_launch_log() {
    let rig = CoreRig::new(&["ready"], None);
    let (core, subscription) =
        Core::start(rig.config(Arc::new(FixedDiscovery(fake_service())))).expect("the core starts");
    let mut watcher = Watcher::new(subscription);
    within(
        "ready",
        watcher.wait_for_nth("the service is ready", "Ready", 1),
    )
    .await;
    within("stop", core.stop()).await.expect("stop succeeds");
    wait_gone("the service", rig.launch_pid(0), Duration::from_secs(1)).await;

    assert!(
        rig.requests()
            .iter()
            .any(|line| line == "GET /api/v1/openapi.yaml HTTP/1.1"),
        "positive control: the readiness check was logged in requests.log: {:?}",
        rig.requests()
    );
    let names: Vec<String> = std::fs::read_dir(&rig.root)
        .expect("list the fake's working directory")
        .map(|entry| {
            entry
                .expect("an entry")
                .file_name()
                .to_string_lossy()
                .into_owned()
        })
        .collect();
    assert!(names.iter().any(|n| n == "requests.log"), "{names:?}");
    let per_launch: Vec<&String> = names
        .iter()
        .filter(|n| n.starts_with("requests-") && n.ends_with(".log"))
        .collect();
    assert!(
        per_launch.is_empty(),
        "no per-launch request log: {per_launch:?}"
    );
    assert_no_panics();
}

// ---- The locator's staleness check (FR-013), on a private copy of the crate layout ---------------------------------

/// A scratch crate layout and where the fake would be built for it. Every source starts at [`OLD`]. The layout's
/// scratch root holds, beside the crate directory, the inputs the fake compiles from outside the crate.
struct Layout {
    _dir: TempDir,
    root: PathBuf,
    crate_dir: PathBuf,
    fake: PathBuf,
}

const OLD: u64 = 1_000_000_000;
const BUILT: u64 = 1_000_000_100;
const LATER: u64 = 1_000_000_200;

const SOURCES: &[&str] = &[
    "Cargo.toml",
    "src/lib.rs",
    "src/supervisor/mod.rs",
    "examples/leftover_parse.rs",
    "examples/studio-fake-service/main.rs",
    "examples/support/claims.rs",
    "tests/packaging.rs",
    "tests/common/mod.rs",
    "src/notes/README.txt",
];

/// Inputs of the fake outside the crate, relative to the layout's scratch root (one name holds a space).
const OUTSIDE: &[&str] = &[
    "contracts/fixtures/mission-status.openapi.json",
    "contracts/fixtures/mission-status.routes.json",
    "contracts/fixtures/with space.json",
    "studio-stub/src/lib.rs",
];

/// The crate files the dep-info file lists. `Cargo.toml`, `examples/leftover_parse.rs`, `src/notes/README.txt` and
/// the `tests/` files are not inputs of the fake, so it does not list them.
const LISTED: &[&str] = &[
    "src/lib.rs",
    "src/supervisor/mod.rs",
    "examples/studio-fake-service/main.rs",
    "examples/support/claims.rs",
];

/// A path as cargo writes it in a dep-info file: a space inside it is written `\ `.
fn dep_info_path(path: &Path) -> String {
    path.display().to_string().replace(' ', "\\ ")
}

fn set_mtime(path: &Path, secs: u64) {
    std::fs::File::options()
        .write(true)
        .open(path)
        .and_then(|f| f.set_modified(SystemTime::UNIX_EPOCH + Duration::from_secs(secs)))
        .unwrap_or_else(|e| panic!("set the time of {}: {e}", path.display()));
}

fn layout() -> Layout {
    let dir = TempDir::new("layout");
    let crate_dir = dir.path().join("crate");
    for file in SOURCES {
        let path = crate_dir.join(file);
        std::fs::create_dir_all(path.parent().expect("a parent")).expect("create the layout");
        std::fs::write(&path, "// source\n").expect("write a source");
        set_mtime(&path, OLD);
    }
    for file in OUTSIDE {
        let path = dir.path().join(file);
        std::fs::create_dir_all(path.parent().expect("a parent")).expect("create the layout");
        std::fs::write(&path, "{}\n").expect("write an input");
        set_mtime(&path, OLD);
    }
    let fake = dir
        .path()
        .join("target/debug/examples")
        .join("studio-fake-service");
    Layout {
        root: dir.path().to_path_buf(),
        _dir: dir,
        crate_dir,
        fake,
    }
}

impl Layout {
    fn build_fake(&self, secs: u64) {
        std::fs::create_dir_all(self.fake.parent().expect("a parent")).expect("examples dir");
        std::fs::write(&self.fake, "fake").expect("write the fake");
        set_mtime(&self.fake, secs);
        let line = self.rule_line(&self.inputs());
        self.write_dep_info(line.as_bytes());
    }

    /// The dep-info file cargo writes beside the fake.
    fn dep_info(&self) -> PathBuf {
        self.fake.with_extension("d")
    }

    /// The absolute paths of every input the dep-info file lists.
    fn inputs(&self) -> Vec<PathBuf> {
        let crate_files = LISTED.iter().map(|file| self.crate_dir.join(file));
        let outside = OUTSIDE.iter().map(|file| self.root.join(file));
        crate_files.chain(outside).collect()
    }

    /// Cargo's one rule line: `<fake>: ` and the inputs separated by single spaces, spaces in a path escaped.
    fn rule_line(&self, inputs: &[PathBuf]) -> String {
        let listed: Vec<String> = inputs.iter().map(|path| dep_info_path(path)).collect();
        format!("{}: {}\n", dep_info_path(&self.fake), listed.join(" "))
    }

    fn write_dep_info(&self, bytes: &[u8]) {
        std::fs::write(self.dep_info(), bytes).expect("write the dep-info file");
    }

    fn check(&self) -> Result<(), String> {
        check_fake_service(&self.fake)
    }
}

fn assert_refused(outcome: Result<(), String>, names: &Path) -> String {
    let message = outcome.expect_err("the fake is refused");
    assert!(message.contains(REMEDY), "names {REMEDY:?}: {message:?}");
    let shown = names.display().to_string();
    assert!(message.contains(&shown), "names {shown}: {message:?}");
    message
}

#[test]
fn a_missing_fake_is_refused_with_the_build_command() {
    let layout = layout();
    assert!(!layout.fake.exists());
    assert_refused(layout.check(), &layout.fake);
}

#[test]
fn a_fake_older_than_a_file_under_src_or_examples_is_refused() {
    let layout = layout();
    layout.build_fake(BUILT);
    assert_eq!(layout.check(), Ok(()), "positive control: a fresh fake");

    for changed in ["src/supervisor/mod.rs", "examples/support/claims.rs"] {
        let path = layout.crate_dir.join(changed);
        set_mtime(&path, LATER);
        assert_refused(layout.check(), &path);
        set_mtime(&path, OLD);
    }
}

#[test]
fn a_fake_newer_than_src_and_examples_is_accepted_even_when_a_test_file_is_newer() {
    let layout = layout();
    layout.build_fake(BUILT);
    assert_eq!(layout.check(), Ok(()));
    // A test-only change rebuilds the test executable, not the up-to-date example: the fake is still right.
    set_mtime(&layout.crate_dir.join("tests/common/mod.rs"), LATER);
    set_mtime(&layout.crate_dir.join("tests/packaging.rs"), LATER);
    assert_eq!(layout.check(), Ok(()));
}

#[test]
fn a_file_the_dep_info_does_not_list_never_makes_the_fake_stale() {
    let layout = layout();
    layout.build_fake(BUILT);
    assert_eq!(layout.check(), Ok(()), "positive control: a fresh fake");

    // R1-01: cargo does not rebuild the fake for a file it does not compile, so such a file is never compared.
    for unlisted in [
        "examples/leftover_parse.rs",
        "src/notes/README.txt",
        "Cargo.toml",
    ] {
        set_mtime(&layout.crate_dir.join(unlisted), LATER);
        assert_eq!(
            layout.check(),
            Ok(()),
            "{unlisted} at LATER is not compared"
        );
    }
}

#[test]
fn a_fake_older_than_an_input_outside_the_crate_is_refused() {
    let layout = layout();
    layout.build_fake(BUILT);
    assert_eq!(layout.check(), Ok(()), "positive control: a fresh fake");

    // N-02: the contract fixtures and the stub the fake embeds are inputs it lists.
    for changed in OUTSIDE {
        let path = layout.root.join(changed);
        set_mtime(&path, LATER);
        assert_refused(layout.check(), &path);
        set_mtime(&path, OLD);
    }
    assert_eq!(layout.check(), Ok(()), "every input back at OLD");

    // A listed file whose time cannot be read (deleted since the build) counts as newer.
    let gone = layout.root.join("contracts/fixtures/gone.json");
    let mut inputs = layout.inputs();
    inputs.push(gone.clone());
    let line = layout.rule_line(&inputs);
    layout.write_dep_info(line.as_bytes());
    assert_refused(layout.check(), &gone);
}

#[test]
fn a_missing_or_unreadable_dep_info_is_refused_with_the_build_command() {
    let layout = layout();
    layout.build_fake(BUILT);
    assert_eq!(layout.check(), Ok(()), "positive control: a fresh fake");

    let dep_info = layout.dep_info();
    std::fs::remove_file(&dep_info).expect("remove the dep-info file");
    assert_refused(layout.check(), &dep_info);

    let unreadable: [&[u8]; 3] = [b"", b"# a comment line only\n", &[0xff, 0xfe]];
    for bytes in unreadable {
        layout.write_dep_info(bytes);
        assert_refused(layout.check(), &dep_info);
    }
}
