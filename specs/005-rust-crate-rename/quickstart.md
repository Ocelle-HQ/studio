# Quickstart: validating the crate rename

Run from a clean checkout of the mission branch. The rust and README sections (2 to 4, 6, 7) may run after
`pnpm install --frozen-lockfile`; the hygiene section (5) runs as CI runs it, with no `node_modules` (see §5). `BASE`
is the commit the branch was cut from (or last merged `main` at).

## 1. Preconditions (before implementation)

```sh
test -d ops/004-supervisor-exit-race && ! git grep -q 'Known flake' docs/ci.md && echo ok   # research R8
```

Mission 014 must be on `main` with the operator-amended scope (plan precondition 4, research R8): plant descriptors
under `gates/plants/**` count as run by the Node suite; an exit 2 on base (cargo build failure or Node
`ERR_MODULE_NOT_FOUND`) counts as red in tdd-check's check 2 when the scaffold check gives an assertion red; and
(amendment 4, analysis Q4 (a)) the uncoded rustc error from `env!("CARGO_BIN_EXE_<bin>")` counts as compile-red in
check 2 when the phase adds that binary, under the same scaffold condition. If any of the three is missing, stop and
return to the operator.

Triage 011 is not a precondition of implementation (research R8). Record the hygiene gate's findings on `BASE`
(rule, file and line, as printed; §5 for how to run it): until triage 011 is on `main` they are the operator-id
findings. On every phase head the gate must report no finding beyond those on the phase's base, and no
`[old-crate-name]` finding; it must be fully green (exit 0) on the branch head before merge, after op 004 and triage
011 are on `main` (SC-006).

## 2. Workspace (US1)

```sh
cargo metadata --no-deps --format-version 1 | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).packages.map(p=>p.name).sort().join(" ")))'
# expect: studio-core studio-dashboard studio-desktop studio-stub
cargo fmt --all --check && cargo clippy --workspace --all-targets --frozen -- -D warnings && cargo test --workspace --frozen
```

## 3. Tests kept (SC-002)

List test names on `BASE` and on the head (`cargo test --workspace --frozen -- --list`, names only), map the old
names to the new ones per [data-model.md](data-model.md), and compare: every base test is present on the head; the
only additions are the old-name tests (research R6). `git grep -nE '#\[ignore' -- crates` shows no new entry. For the
existing Node test file the mission changes (`scripts/hygiene/hygiene.test.mjs`), `node --test` on `BASE` and on the
head (as in §5: locked fetch, no `node_modules`) reports the same number of tests, all passing, none skipped; the
only new Node test file is `scripts/hygiene/crate-names.test.mjs`.

## 4. Owned names (US2)

Covered by the rust gate: `studio-stub/tests/select.rs` (headers, with non-default values and a positive control),
`studio-stub/tests/binary.rs` (default directory), `studio-core/tests/discovery.rs` (variable, through a child process
with a cleared environment), and the core's integration tests starting `studio-fake-service`.

## 5. The old-name check and plants (US3)

Run the hygiene commands as the CI hygiene job does: no `node_modules` (no `pnpm install`), with `yaml` and `ajv`
fetched at the versions the workflow's locked fetch step uses (`.github/workflows/ci.yml`, the `fetch: yaml ajv`
input), so a workspace import in the new check would fail here as it would in CI.

```sh
pnpm hygiene && pnpm test:scripts && pnpm test:terminology     # green apart from the base findings of §1; no [old-crate-name] line
pnpm test:scripts 2>&1 | grep -n 'crate-names'                 # the crate-names tests ran (red in phase 3's red commit, passing in its green)
node scripts/gate-proof.mjs local --only hygiene               # every hygiene leg red under its plant, tree green
node scripts/gate-proof.mjs local --only rust                  # every rust leg red under its plant, tree green
```

`local --only <gate>` runs the legs in a throwaway worktree of `HEAD` (docs/hygiene.md, "Plants"), so it proves the
committed tree and cannot lose uncommitted edits. CI runs the same legs with `gate-proof.mjs leg`; do not run `leg` in
the checkout, since restoring a plant target checks it out from `HEAD`. Expect the new leg to fail with
`[old-crate-name] plant-hygiene-crate-name.txt`.

## 6. History and untouched trees (Edge Cases, SC-004)

```sh
git diff --find-renames --name-status BASE HEAD -- crates | grep -v '^R'     # only new files (A) under crates/studio-*
git diff --quiet BASE HEAD -- kitty-specs .kittify vendor && echo unchanged
```

## 7. README stub commands (US4, SC-005)

Run the README's stub commands as written ("Run the stub" and the stub lines of "Run the stub as the service"),
substituting each placeholder as follows:

- `<port>`: the port of the stub's first stdout line, `listening 127.0.0.1:<port>`;
- `<name>` in `X-Studio-Stub-Example: Project.<name>`: a vendored example of `Project` other than the route default;
- `<project-dir>`: a fresh empty directory created for the run;
- any `<repo>`: the checkout root.

Each read is a bounded `curl` (`--max-time`); the streaming `GET /api/v1/events` read is stopped by its time limit
after the first frame and counts as answered when it received that frame. Each `curl` that is not cut by its time
limit exits 0. A stub started in the foreground is stopped with SIGTERM once its reads are done and must exit 0;
`cargo build` and `cargo run` exit 0. The stub answers `GET /api/v1/project`.

The README's host line (pointing a host at the stub through `STUDIO_MISSION_STATUS_SERVICE`) is prose, not a command,
and is not run: the evidence records it as "not run until #20, no host reads the variable yet". The variable is proved
by the US2-4 test in `crates/studio-core/tests/discovery.rs` (§4).

## 8. Evidence

Record the outputs of 1 (base findings), 3, 5, 6 and 7 under `specs/005-rust-crate-rename/evidence/`. Before
committing, pass every evidence file through `tooling/speckit/bin/redact-sandbox-paths.sh --in-place <file>...`
(constitution VII), then run the hygiene gate: the evidence commit adds no finding.
