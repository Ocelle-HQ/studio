//! FR-017 (Studio #20, Studio #27): the `studio-core` library compiles warning-free for the desktop host's other two
//! release targets, Windows and Apple silicon. Each test runs the library half of `Gate: rust`'s cross-target checks
//! (`RUSTFLAGS='-D warnings' cargo check -p studio-core --lib --frozen --target <t>`) from the workspace root, with
//! the same flags so that inside the gate it reuses their artifacts. A target that is not installed fails: the targets
//! are part of the pinned toolchain (`rust-toolchain.toml`), and a check that did not run is not a pass.

use std::process::Command;

/// Runs the library check for `target` and fails with cargo's stderr unless it exits 0.
fn check_studio_core_lib(target: &str) {
    let cargo = std::env::var_os("CARGO").unwrap_or_else(|| "cargo".into());
    let out = Command::new(cargo)
        .args([
            "check",
            "-p",
            "studio-core",
            "--lib",
            "--frozen",
            "--target",
            target,
        ])
        .env("RUSTFLAGS", "-D warnings")
        .current_dir(concat!(env!("CARGO_MANIFEST_DIR"), "/../.."))
        .output()
        .expect("cargo check runs");
    let stderr = String::from_utf8_lossy(&out.stderr);
    let missing = stderr.contains("may not be installed")
        || stderr.contains("can't find crate for `core`")
        || stderr.contains("can't find crate for `std`");
    assert!(
        !missing,
        "the target {target} is not installed: it is listed in rust-toolchain.toml; run \
         `rustup target add {target}` (or `rustup toolchain install`)\n{stderr}"
    );
    assert!(
        out.status.success(),
        "studio-core's library does not check for {target} with -D warnings:\n{stderr}"
    );
}

#[test]
fn studio_core_library_checks_for_windows() {
    check_studio_core_lib("x86_64-pc-windows-msvc");
}

#[test]
fn studio_core_library_checks_for_apple_silicon() {
    check_studio_core_lib("aarch64-apple-darwin");
}
